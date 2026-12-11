import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { promises as fs } from "node:fs"
import os from "node:os"
import path from "node:path"

// Seam: the bundled script's command line. Fixtures are synthetic; the rare
// markers below stand in for identifiers and small cells that must never print.
const script = path.join(process.cwd(), "plugins/methodsmith/skills/method-qc-view/scripts/qc_views.py")
let dir = ""
let csv = ""

// The script needs pandas (all views) and matplotlib (figures only). CI and a
// fresh checkout may lack them, so skip instead of failing the whole file.
function hasPython(modules: string[]) {
  const probe = Bun.spawnSync(["python3", "-c", modules.map((m) => `import ${m}`).join(";")], {
    stdout: "ignore",
    stderr: "ignore",
  })
  return probe.exitCode === 0
}
const withPandas = hasPython(["pandas"]) ? test : test.skip
const withFigures = hasPython(["pandas", "matplotlib"]) ? test : test.skip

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
  withPandas("refuses to run without an explicit data-boundary mode", async () => {
    const result = await run(["missingness", csv])
    expect(result.code).not.toBe(0)
    expect(result.stderr).toContain("--mode")
  })

  withPandas("missingness reports nulls per column and suppresses small cells in schema-only mode", async () => {
    const result = await run(["missingness", csv, "--mode", "schema-only"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| creat | 30 | 14.9% |")
    // sex has no nulls and age has none: zero is shown, not suppressed
    expect(result.stdout).toContain("| age | 0 | 0.0% |")
  })

  withPandas("missingness suppresses a null count below the floor", async () => {
    const small = path.join(dir, "small-null.csv")
    await fs.writeFile(small, "a,b\n" + Array.from({ length: 40 }, (_, i) => `${i},${i < 3 ? "" : "x"}`).join("\n") + "\n")
    const schemaOnly = await run(["missingness", small, "--mode", "schema-only"])
    expect(schemaOnly.stdout).toContain("| b | <11 | - |")
    const approved = await run(["missingness", small, "--mode", "approved"])
    expect(approved.stdout).toContain("| b | 3 | 7.5% |")
  })

  withFigures("a figure option writes a PNG and prints its absolute path", async () => {
    const fig = path.join(dir, "missingness.png")
    const result = await run(["missingness", csv, "--mode", "schema-only", "--figure", fig])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain(`figure: ${fig}`)
    const bytes = await fs.readFile(fig)
    expect(bytes.subarray(1, 4).toString()).toBe("PNG")
  })

  withPandas("values groups small categories and never prints them in schema-only mode", async () => {
    const result = await run(["values", csv, "--col", "sex", "--col-class", "categorical", "--mode", "schema-only"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| M | 121 |")
    expect(result.stdout).toContain("other (suppressed)")
    expect(result.stdout).not.toContain("RAREMARKER")
  })

  withPandas("values shows small categories in approved mode", async () => {
    const result = await run(["values", csv, "--col", "sex", "--mode", "approved"])
    expect(result.stdout).toContain("RAREMARKER")
  })

  withPandas("values refuses identifier-like and free-text columns in every mode", async () => {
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

  withPandas("range omits the minimum and maximum in schema-only mode and shows them when approved", async () => {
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

  withPandas("duplicates counts repeated keys without printing the keys", async () => {
    const result = await run(["duplicates", csv, "--key", "pid", "--mode", "schema-only"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| rows | 201 |")
    expect(result.stdout).toContain("| distinct keys | 200 |")
    expect(result.stdout).toContain("| rows in repeated keys | <11 |")
    expect(result.stdout).not.toContain("P0001")
  })

  withPandas("sentinels count common placeholder values only", async () => {
    const result = await run(["sentinels", csv, "--col", "age", "--mode", "approved"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| 999 | 3 |")
    expect(result.stdout).toContain("| -1 | 2 |")
  })

  withPandas("dates counts end-before-start rows and shows monthly volume", async () => {
    const result = await run(["dates", csv, "--start", "adm", "--end", "dis", "--mode", "approved"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| end before start | 4 |")
    expect(result.stdout).toContain("| 2026-01 |")
  })

  withPandas("values in schema-only mode needs an explicit categorical classification", async () => {
    const result = await run(["values", csv, "--col", "sex", "--mode", "schema-only"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("not displayed")
    expect(result.stdout).not.toContain("| M |")
  })

  withPandas("a repeated identifier is hidden even when its cardinality is low", async () => {
    const repeated = path.join(dir, "repeated-ids.csv")
    const rows = ["subject,site"]
    for (let i = 0; i < 24; i++) rows.push(`${i % 2 ? "4417829" : "5520931"},${i % 2 ? "north" : "south"}`)
    await fs.writeFile(repeated, rows.join("\n") + "\n")
    for (const mode of ["schema-only", "approved"]) {
      const result = await run(["values", repeated, "--col", "subject", "--col-class", "categorical", "--mode", mode])
      expect(result.code).toBe(0)
      expect(result.stdout).toContain("not displayed")
      expect(result.stdout).not.toContain("4417829")
      expect(result.stdout).not.toContain("5520931")
    }
    // identifier-like values are caught even under an innocuous column name
    await fs.writeFile(repeated, ["label,site", ...Array.from({ length: 24 }, (_, i) => `${i % 2 ? "4417829" : "5520931"},x`)].join("\n") + "\n")
    const byValue = await run(["values", repeated, "--col", "label", "--col-class", "categorical", "--mode", "approved"])
    expect(byValue.stdout).toContain("not displayed")
    expect(byValue.stdout).not.toContain("4417829")
    const ordinary = await run(["values", repeated, "--col", "site", "--col-class", "categorical", "--mode", "approved"])
    expect(ordinary.stdout).toContain("| x |")
  })

  withPandas("an identifier classification from the data dictionary always hides the column", async () => {
    const result = await run(["values", csv, "--col", "sex", "--col-class", "identifier", "--mode", "approved"])
    expect(result.stdout).toContain("not displayed")
    expect(result.stdout).not.toContain("| M |")
  })

  withPandas("schema-only totals below the floor are suppressed everywhere they print", async () => {
    const tiny = path.join(dir, "tiny.csv")
    await fs.writeFile(tiny, "k,v,d\n1,5,2026-01-01\n1,6,2026-01-02\n1,7,2026-03-01\n1,8,2026-03-02\n1,9,2026-03-03\n")
    const dup = await run(["duplicates", tiny, "--key", "k", "--mode", "schema-only"])
    expect(dup.stdout).toContain("| rows | <11 |")
    expect(dup.stdout).toContain("| distinct keys | <11 |")
    const miss = await run(["missingness", tiny, "--mode", "schema-only"])
    expect(miss.stdout).toContain("(<11 rows)")
    const range = await run(["range", tiny, "--col", "v", "--mode", "schema-only"])
    expect(range.stdout).toContain("(<11 non-missing numeric values)")
    const dates = await run(["dates", tiny, "--start", "d", "--mode", "schema-only"])
    expect(dates.stdout).toContain("Months with no rows between first and last: <11")
    const exact = await run(["duplicates", tiny, "--key", "k", "--mode", "approved"])
    expect(exact.stdout).toContain("| rows | 5 |")
  })

  withPandas("sentinels counts text placeholders that CSV parsing would turn into nulls", async () => {
    const tokens = path.join(dir, "tokens.csv")
    await fs.writeFile(tokens, "lab\nN/A\nNULL\nok\nok\nunknown\n")
    const result = await run(["sentinels", tokens, "--col", "lab", "--mode", "approved"])
    expect(result.code).toBe(0)
    expect(result.stdout).toContain("| n/a | 1 |")
    expect(result.stdout).toContain("| null | 1 |")
    expect(result.stdout).toContain("| unknown | 1 |")
    const mixed = path.join(dir, "mixed.csv")
    await fs.writeFile(mixed, "lab\n999\n999\n4.2\nN/A\n5.1\n")
    const both = await run(["sentinels", mixed, "--col", "lab", "--mode", "approved"])
    expect(both.stdout).toContain("| 999 | 2 |")
    expect(both.stdout).toContain("| n/a | 1 |")
  })

  withPandas("dates handles offset-aware UTC timestamps and plain dates", async () => {
    const aware = path.join(dir, "aware.csv")
    await fs.writeFile(
      aware,
      "adm,dis\n2026-01-01T00:00:00Z,2026-01-02T00:00:00Z\n2026-02-01T08:30:00+00:00,2026-01-30T00:00:00Z\n1850-05-05T00:00:00Z,2026-01-01T00:00:00Z\n",
    )
    const result = await run(["dates", aware, "--start", "adm", "--end", "dis", "--mode", "approved"])
    expect(result.code).toBe(0)
    expect(result.stderr).not.toContain("Traceback")
    expect(result.stdout).toContain("| before 1900 | 1 |")
    expect(result.stdout).toContain("| end before start | 1 |")
    expect(result.stdout).toContain("| 2026-01 |")
  })

  withPandas("an unknown column is a clear error, not a traceback", async () => {
    const result = await run(["values", csv, "--col", "nope", "--mode", "approved"])
    expect(result.code).not.toBe(0)
    expect(result.stderr).toContain("nope")
    expect(result.stderr).not.toContain("Traceback")
  })
})
