import { afterEach, describe, expect, test } from "bun:test"
import { mkdir, mkdtemp, readFile, writeFile } from "fs/promises"
import os from "os"
import path from "path"

const tempRoots: string[] = []
const scriptPath = path.join(
  process.cwd(),
  "plugins",
  "methodsmith",
  "skills",
  "method-research-state",
  "scripts",
  "validate_research_state.py",
)

afterEach(async () => {
  for (const root of tempRoots.splice(0, tempRoots.length)) {
    await Bun.$`rm -rf ${root}`.quiet()
  }
})

describe("research state validator", () => {
  test("passes a minimal valid state", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "research-state-"))
    tempRoots.push(root)
    await mkdir(path.join(root, "analysis"), { recursive: true })
    await writeFile(
      path.join(root, "analysis", "research-state.yaml"),
      `
config:
  research_question: "Why does hypothermia change metabolism?"
  max_iterations: 5
iteration: 1
hypotheses: []
findings: []
literature: []
analysis_log: []
`.trimStart(),
    )

    const proc = Bun.spawn([
      "python3",
      scriptPath,
      "--project-root",
      root,
    ], { stdout: "pipe", stderr: "pipe" })

    expect(await proc.exited).toBe(0)
    const report = await readFile(path.join(root, "analysis", "research-state-validation-report.md"), "utf8")
    expect(report).toContain("Result: READY")
  })

  test("blocks snippet mismatch against cached abstract", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "research-state-bad-"))
    tempRoots.push(root)
    await mkdir(path.join(root, "analysis"), { recursive: true })
    await writeFile(
      path.join(root, "analysis", "research-state.yaml"),
      `
config:
  research_question: "Test question"
  max_iterations: 3
iteration: 2
literature:
  - id: L001
    pmid: "12345678"
    title: "Example paper"
    abstract: "Hypothermia reduces metabolic rate in vitro."
findings:
  - id: F001
    title: "Metabolic effect"
    evidence: "p=0.01"
    iteration_discovered: 2
    citations:
      - pmid: "12345678"
        snippet: "This quote does not appear."
        explanation: "Supports finding"
hypotheses: []
analysis_log: []
`.trimStart(),
    )

    const proc = Bun.spawn([
      "python3",
      scriptPath,
      "--project-root",
      root,
    ], { stdout: "pipe", stderr: "pipe" })

    expect(await proc.exited).toBe(1)
    const report = await readFile(path.join(root, "analysis", "research-state-validation-report.md"), "utf8")
    expect(report).toContain("Result: BLOCKED")
    expect(report).toContain("snippet not found")
  })

  test("accepts normalized snippet match", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "research-state-norm-"))
    tempRoots.push(root)
    await mkdir(path.join(root, "analysis"), { recursive: true })
    await writeFile(
      path.join(root, "analysis", "research-state.yaml"),
      `
config:
  research_question: "Test question"
  max_iterations: 3
iteration: 1
literature:
  - id: L001
    pmid: "99999999"
    title: "Example"
    abstract: "Hypothermia reduces metabolic rate."
findings:
  - id: F001
    title: "Ok"
    evidence: "d=0.5"
    iteration_discovered: 1
    citations:
      - pmid: "99999999"
        snippet: "  hypothermia   reduces metabolic rate. "
        explanation: "match"
hypotheses: []
analysis_log: []
`.trimStart(),
    )

    const proc = Bun.spawn([
      "python3",
      scriptPath,
      "--project-root",
      root,
    ], { stdout: "pipe", stderr: "pipe" })

    expect(await proc.exited).toBe(0)
    const report = await readFile(path.join(root, "analysis", "research-state-validation-report.md"), "utf8")
    expect(report).toContain("Result: READY")
  })

  test("treats empty literature abstract as unchecked warning not blocker", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "research-state-empty-abs-"))
    tempRoots.push(root)
    await mkdir(path.join(root, "analysis"), { recursive: true })
    await writeFile(
      path.join(root, "analysis", "research-state.yaml"),
      `
config:
  research_question: "Test question"
  max_iterations: 3
iteration: 1
literature:
  - id: L001
    pmid: "12345678"
    title: "Example"
    abstract: ""
findings:
  - id: F001
    title: "Ok"
    evidence: "d=0.5"
    iteration_discovered: 1
    citations:
      - pmid: "12345678"
        snippet: "Hypothermia reduces metabolic rate."
        explanation: "needs abstract"
hypotheses: []
analysis_log: []
`.trimStart(),
    )

    const proc = Bun.spawn([
      "python3",
      scriptPath,
      "--project-root",
      root,
    ], { stdout: "pipe", stderr: "pipe" })

    expect(await proc.exited).toBe(0)
    const report = await readFile(path.join(root, "analysis", "research-state-validation-report.md"), "utf8")
    expect(report).toContain("Result: READY-WITH-REVIEW")
    expect(report).not.toContain("snippet not found")
  })
})
