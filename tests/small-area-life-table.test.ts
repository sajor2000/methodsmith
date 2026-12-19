import { afterAll, describe, expect, test } from "bun:test"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs"
import os from "os"
import path from "path"

// method-small-area ships a standard-library script that builds Chiang abridged
// life tables and an Arriaga decomposition from aggregate counts. All fixtures
// here are synthetic.

const script = path.resolve("plugins/methodsmith/skills/method-small-area/scripts/life_table.py")
const roots: string[] = []
afterAll(() => {
  for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function workspace(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "small-area-"))
  roots.push(dir)
  for (const [name, body] of Object.entries(files)) writeFileSync(path.join(dir, name), body)
  return dir
}

function run(dir: string, args: string[]) {
  const proc = Bun.spawnSync(["python3", script, ...args], { cwd: dir, stdout: "pipe", stderr: "pipe" })
  return { code: proc.exitCode, out: proc.stdout.toString(), err: proc.stderr.toString() }
}

function csv(file: string): Record<string, string>[] {
  const [header, ...rows] = readFileSync(file, "utf8").trim().split(/\r?\n/)
  const names = header.split(",")
  return rows.map((row) => Object.fromEntries(row.split(",").map((cell, i) => [names[i], cell])))
}

const AGES = [0, 1, 5, 15, 25, 35, 45, 55, 65, 75, 85]
const BASE = [0.006, 0.0003, 0.0002, 0.0009, 0.0015, 0.0022, 0.0045, 0.01, 0.022, 0.055, 0.16]
const HIGH = [1.6, 1.3, 1.2, 2.5, 2.8, 2.4, 1.8, 1.5, 1.3, 1.15, 1.05]
const POP = [6000, 24000, 60000, 65000, 70000, 65000, 60000, 50000, 40000, 25000, 10000]

function counts(): string {
  const lines = ["area,age_start,deaths,population"]
  AGES.forEach((age, i) => {
    lines.push(`Low,${age},${Math.round(POP[i] * BASE[i] * HIGH[i])},${POP[i]}`)
    lines.push(`High,${age},${Math.round(POP[i] * BASE[i])},${POP[i]}`)
  })
  return lines.join("\n") + "\n"
}

function causes(): string {
  const lines = ["area,age_start,cause,deaths"]
  AGES.forEach((age, i) => {
    for (const [area, mult] of [["Low", HIGH[i]], ["High", 1]] as const) {
      const deaths = Math.round(POP[i] * BASE[i] * mult)
      lines.push(`${area},${age},injury,${Math.round(deaths * (age >= 15 && age < 65 ? 0.25 : 0.01))}`)
      lines.push(`${area},${age},heart,${Math.round(deaths * (age >= 45 ? 0.3 : 0.02))}`)
    }
  })
  return lines.join("\n") + "\n"
}

describe("method-small-area life_table.py", () => {
  test("a two-band table matches the Chiang formulas worked by hand", () => {
    // Band 0-1: 10 deaths in 1000 person-years. Band 1+: 125 deaths in 10000.
    const dir = workspace({ "c.csv": "area,age_start,deaths,population\nX,0,10,1000\nX,1,125,10000\n" })
    const result = run(dir, ["table", "--counts", "c.csv", "--out-dir", "out"])
    expect(result.code).toBe(0)
    const q0 = 0.01 / (1 + 0.9 * 0.01)
    const l1 = 100000 * (1 - q0)
    const e0 = (l1 + 0.1 * 100000 * q0 + l1 / 0.0125) / 100000
    const row = csv(path.join(dir, "out", "life-expectancy.csv"))[0]
    expect(Number(row.e0)).toBeCloseTo(e0, 2)
    // Variance: Chiang term for band 0 plus the Silcocks final-interval term.
    const e1 = 1 / 0.0125
    const variance = (100000 ** 2 * (0.9 + e1) ** 2 * ((q0 ** 2 * (1 - q0)) / 10) + l1 ** 2 / (0.0125 ** 2 * 125)) / 100000 ** 2
    expect(Number(row.se)).toBeCloseTo(Math.sqrt(variance), 3)
    expect(Number(row.ci95_low)).toBeLessThan(Number(row.e0))
  })

  test("areas below 5,000 person-years are flagged and counts are not echoed", () => {
    const dir = workspace({ "c.csv": "area,age_start,deaths,population\nSmall,0,3,400\nSmall,1,41,4000\nBig,0,30,4000\nBig,1,410,40000\n" })
    const result = run(dir, ["table", "--counts", "c.csv", "--out-dir", "out"])
    expect(result.code).toBe(0)
    const rows = csv(path.join(dir, "out", "life-expectancy.csv"))
    expect(rows.find((r) => r.area === "Small")!.flag).toBe("below_5000_person_years")
    expect(rows.find((r) => r.area === "Big")!.flag).toBe("")
    expect(result.out).toContain("flagged below 5000 person-years: 1")
    expect(result.out).not.toMatch(/\b41\b|\b410\b/)
  })

  test("Arriaga age contributions sum to the gap, and causes sum to it too", () => {
    const dir = workspace({ "c.csv": counts(), "k.csv": causes() })
    const result = run(dir, ["decompose", "--counts", "c.csv", "--causes", "k.csv", "--from", "Low", "--to", "High", "--out-dir", "out"])
    expect(result.code).toBe(0)
    const tables = csv(path.join(dir, "out", "decomposition-by-age.csv"))
    const byAge = tables.reduce((sum, r) => sum + Number(r.years), 0)
    const gap = Number(/gap \(to - from\): ([-\d.]+)/.exec(result.out)![1])
    expect(gap).toBeGreaterThan(3)
    expect(byAge).toBeCloseTo(gap, 2)
    const byCause = csv(path.join(dir, "out", "decomposition-by-cause.csv"))
    expect(byCause.map((r) => r.cause)).toContain("(all other causes)")
    expect(byCause.reduce((sum, r) => sum + Number(r.years), 0)).toBeCloseTo(gap, 2)
    // Injury deaths are concentrated at working ages, where the rate ratio is largest.
    expect(Number(byCause.find((r) => r.cause === "injury")!.years)).toBeGreaterThan(0)
  })

  test("swapping the direction flips the sign of the gap", () => {
    const dir = workspace({ "c.csv": counts() })
    const forward = run(dir, ["decompose", "--counts", "c.csv", "--from", "Low", "--to", "High", "--out-dir", "f"])
    const backward = run(dir, ["decompose", "--counts", "c.csv", "--from", "High", "--to", "Low", "--out-dir", "b"])
    const gap = (text: string) => Number(/gap \(to - from\): ([-\d.]+)/.exec(text)![1])
    expect(gap(forward.out)).toBeCloseTo(-gap(backward.out), 2)
  })

  test("identical areas give zero contributions", () => {
    const dir = workspace({ "c.csv": "area,age_start,deaths,population\nA,0,10,1000\nA,1,125,10000\nB,0,10,1000\nB,1,125,10000\n" })
    const result = run(dir, ["decompose", "--counts", "c.csv", "--from", "A", "--to", "B", "--out-dir", "out"])
    expect(result.code).toBe(0)
    for (const row of csv(path.join(dir, "out", "decomposition-by-age.csv"))) expect(Number(row.years)).toBeCloseTo(0, 6)
  })

  test("bad input fails with a clear message and exit code 2", () => {
    const zero = workspace({ "c.csv": "area,age_start,deaths,population\nX,0,10,1000\nX,1,0,10000\n" })
    const noDeaths = run(zero, ["table", "--counts", "c.csv", "--out-dir", "out"])
    expect(noDeaths.code).toBe(2)
    expect(noDeaths.err).toContain("zero deaths in the open-ended final age band")

    const missing = workspace({ "c.csv": "area,age_start,deaths\nX,0,10\n" })
    const noColumn = run(missing, ["table", "--counts", "c.csv", "--out-dir", "out"])
    expect(noColumn.code).toBe(2)
    expect(noColumn.err).toContain("missing column(s): population")

    const start = workspace({ "c.csv": "area,age_start,deaths,population\nX,5,10,1000\nX,15,125,10000\n" })
    expect(run(start, ["table", "--counts", "c.csv", "--out-dir", "out"]).err).toContain("must start at 0")
  })
})
