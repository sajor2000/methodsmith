import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { promises as fs } from "node:fs"
import os from "node:os"
import path from "node:path"

// Seam: the bundled script's command line. Fixtures are synthetic; the rare
// markers below stand in for identifiers and small cells that must never print.
const script = path.join(process.cwd(), "plugins/methodsmith/skills/method-qc-view/scripts/qc_views.py")
let dir = ""
let csv = ""

async function run(args: string[]) {
  const proc = Bun.spawn(["python3", script, ...args], { stdout: "pipe", stderr: "pipe" })
  const [stdout, stderr] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()])
  return { code: await proc.exited, stdout, stderr }
}

beforeAll(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "qc-views-"))
  csv = path.join(dir, "synthetic.csv")
  const rows = ["pid,sex,age,creat,adm,dis,note"]
  for (let i = 0; i < 200; i++) {
    const sex = i < 120 ? "M" : i < 198 ? "F" : "RAREMARKER"
    const age = i < 3 ? 999 : i < 5 ? -1 : 20 + (i % 60)
    const creat = i < 30 ? "" : (0.6 + (i % 10) / 10).toFixed(2)
    const day = String((i % 27) + 1).padStart(2, "0")
    const adm = `2026-0${(i % 6) + 1}-${day}`
    const dis = i < 4 ? `2025-12-${day}` : adm
    rows.push(`P${String(i).padStart(4, "0")}${i < 190 ? "" : "DUP"},${sex},${age},${creat},${adm},${dis},free text ${i}`)
  }
  rows.push("P0001,M,40,1.0,2026-01-02,2026-01-02,free text dup")
  await fs.writeFile(csv, rows.join("\n") + "\n")
})

afterAll(async () => {
  if (dir) await fs.rm(dir, { recursive: true, force: true })
})

describe("qc_views.py", () => {
  test("refuses to run without an explicit data-boundary mode", async () => {
    const result = await run(["missingness", csv])
    expect(result.code).not.toBe(0)
    expect(result.stderr).toContain("--mode")
  })

  test("missingness reports nulls per column and suppresses small cells in schema-only mode", async () => {
    const result = await run(["missingness", csv, "--mode", "schema-only"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| creat | 30 | 14.9% |")
    // sex has no nulls and age has none: zero is shown, not suppressed
    expect(result.stdout).toContain("| age | 0 | 0.0% |")
  })

  test("missingness suppresses a null count below the floor", async () => {
    const small = path.join(dir, "small-null.csv")
    await fs.writeFile(small, "a,b\n" + Array.from({ length: 40 }, (_, i) => `${i},${i < 3 ? "" : "x"}`).join("\n") + "\n")
    const schemaOnly = await run(["missingness", small, "--mode", "schema-only"])
    expect(schemaOnly.stdout).toContain("| b | <11 | - |")
    const approved = await run(["missingness", small, "--mode", "approved"])
    expect(approved.stdout).toContain("| b | 3 | 7.5% |")
  })

  test("a figure option writes a PNG and prints its absolute path", async () => {
    const fig = path.join(dir, "missingness.png")
    const result = await run(["missingness", csv, "--mode", "schema-only", "--figure", fig])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain(`figure: ${fig}`)
    const bytes = await fs.readFile(fig)
    expect(bytes.subarray(1, 4).toString()).toBe("PNG")
  })

  test("values groups small categories and never prints them in schema-only mode", async () => {
    const result = await run(["values", csv, "--col", "sex", "--mode", "schema-only"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| M | 121 |")
    expect(result.stdout).toContain("other (suppressed)")
    expect(result.stdout).not.toContain("RAREMARKER")
  })

  test("values shows small categories in approved mode", async () => {
    const result = await run(["values", csv, "--col", "sex", "--mode", "approved"])
    expect(result.stdout).toContain("RAREMARKER")
  })

  test("values refuses identifier-like and free-text columns in every mode", async () => {
    for (const mode of ["schema-only", "approved"]) {
      for (const col of ["pid", "note"]) {
        const result = await run(["values", csv, "--col", col, "--mode", mode])
        expect(result.code).toBe(0)
        expect(result.stdout).toContain("not displayed")
        expect(result.stdout).not.toContain("free text 17")
        expect(result.stdout).not.toContain("P0017")
      }
    }
  })

  test("range omits the minimum and maximum in schema-only mode and shows them when approved", async () => {
    const hidden = await run(["range", csv, "--col", "age", "--min", "0", "--max", "120", "--mode", "schema-only"])
    expect(hidden.code).toBe(0)
    expect(hidden.stdout).not.toContain("| min |")
    expect(hidden.stdout).not.toContain("| max |")
    expect(hidden.stdout).toContain("| p50 |")
    expect(hidden.stdout).toContain("| below 0 | <11 |")
    expect(hidden.stdout).toContain("| above 120 | <11 |")
    const shown = await run(["range", csv, "--col", "age", "--min", "0", "--max", "120", "--mode", "approved"])
    expect(shown.stdout).toContain("| max | 999 |")
    expect(shown.stdout).toContain("| below 0 | 2 |")
    expect(shown.stdout).toContain("| above 120 | 3 |")
  })

  test("duplicates counts repeated keys without printing the keys", async () => {
    const result = await run(["duplicates", csv, "--key", "pid", "--mode", "schema-only"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| rows | 201 |")
    expect(result.stdout).toContain("| distinct keys | 200 |")
    expect(result.stdout).toContain("| rows in repeated keys | <11 |")
    expect(result.stdout).not.toContain("P0001")
  })

  test("sentinels count common placeholder values only", async () => {
    const result = await run(["sentinels", csv, "--col", "age", "--mode", "approved"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| 999 | 3 |")
    expect(result.stdout).toContain("| -1 | 2 |")
  })

  test("dates counts end-before-start rows and shows monthly volume", async () => {
    const result = await run(["dates", csv, "--start", "adm", "--end", "dis", "--mode", "approved"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| end before start | 4 |")
    expect(result.stdout).toContain("| 2026-01 |")
  })

  test("an unknown column is a clear error, not a traceback", async () => {
    const result = await run(["values", csv, "--col", "nope", "--mode", "approved"])
    expect(result.code).not.toBe(0)
    expect(result.stderr).toContain("nope")
    expect(result.stderr).not.toContain("Traceback")
  })
})
