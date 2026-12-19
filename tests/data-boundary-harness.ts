// Shared harness for the data-boundary guard tests: synthetic projects, hook runners, verdict helpers.
import { afterAll, expect } from "bun:test"
import { execFileSync, spawn, type ChildProcess } from "child_process"
import { closeSync, constants as fsConstants, mkdirSync, mkdtempSync, openSync, readSync, rmSync, writeFileSync, writeSync } from "fs"
import os from "os"
import path from "path"

export const pluginRoot = path.join(process.cwd(), "plugins", "methodsmith")
export const guard = path.join(pluginRoot, "hooks", "data-boundary-guard.py")
export const helper = path.join(pluginRoot, "scripts", "schema-peek.py")
export const fixture = path.join(process.cwd(), "tests", "fixtures", "data-boundary", "synthetic-cohort.csv")
export const tempRoots: string[] = []

type PersistentWorker = {
  proc: ChildProcess
  wfd: number
  rfd: number
  fifoDir: string
}

let worker: PersistentWorker | null = null
let workerUnavailable = false

function shutdownWorker() {
  if (!worker) return
  const current = worker
  worker = null
  try { closeSync(current.wfd) } catch {}
  try { closeSync(current.rfd) } catch {}
  try { current.proc.kill() } catch {}
  try { rmSync(current.fifoDir, { recursive: true, force: true }) } catch {}
}

// Bun evaluates this module once per run, so an `afterAll` registered here
// would cover only the first test file that imports it, and temp roots made by
// later files would stay in the OS temp directory. Every test file that
// imports this harness calls `registerBoundaryCleanup()` at its top level.
export function registerBoundaryCleanup() {
  afterAll(() => {
    shutdownWorker()
    const failed: string[] = []
    for (const dir of tempRoots.splice(0)) {
      try { rmSync(dir, { recursive: true, force: true }) } catch { failed.push(dir) }
    }
    if (failed.length > 0) throw new Error(`could not remove temp roots: ${failed.join(", ")}`)
  })
}

export const SYNTH_ROWS = "record_id,patient_name,dob\nFAKE0001,Zed Testperson,1970-01-01\nFAKE0002,Yan Testperson,1971-02-02\n"
export const NOTEBOOK_WITH_OUTPUT = JSON.stringify({
  cells: [{ cell_type: "code", source: ["df.head()"], outputs: [{ output_type: "execute_result", data: { "text/plain": ["FAKE0001 Zed Testperson"] } }] }],
  metadata: {}, nbformat: 4, nbformat_minor: 5,
})
export const NOTEBOOK_CLEAN = JSON.stringify({
  cells: [{ cell_type: "code", source: ["df.head()"], outputs: [], execution_count: null }],
  metadata: {}, nbformat: 4, nbformat_minor: 5,
})

export function tempDir(prefix = "method-boundary-") {
  const dir = mkdtempSync(path.join(os.tmpdir(), prefix))
  tempRoots.push(dir)
  return dir
}

// A synthetic methodsmith project: data under ./data, code under ./src.
export function project(config?: string, opts: { ceDir?: boolean; git?: "dir" | "real" } = {}) {
  const root = tempDir()
  if (opts.git === "real") git(root, "init", "-q")
  else mkdirSync(path.join(root, ".git"))
  if (opts.ceDir !== false) mkdirSync(path.join(root, ".methodsmith"))
  if (config !== undefined) writeFileSync(path.join(root, ".methodsmith", "config.local.yaml"), config)
  mkdirSync(path.join(root, "data"))
  mkdirSync(path.join(root, "src"))
  mkdirSync(path.join(root, "notebooks"))
  writeFileSync(path.join(root, "data", "cohort.csv"), SYNTH_ROWS)
  writeFileSync(path.join(root, "data", "extract.dat"), SYNTH_ROWS)
  writeFileSync(path.join(root, "data", "notes.txt"), "FAKE0001 synthetic note\n")
  writeFileSync(path.join(root, "src", "load.py"), "import pandas as pd\ndf = pd.read_csv('data/cohort.csv')\n")
  writeFileSync(path.join(root, "notebooks", "with_out.ipynb"), NOTEBOOK_WITH_OUTPUT)
  writeFileSync(path.join(root, "notebooks", "clean.ipynb"), NOTEBOOK_CLEAN)
  return root
}

export function git(cwd: string, ...args: string[]) {
  const proc = Bun.spawnSync(["git", "-c", "user.email=t@example.invalid", "-c", "user.name=t", ...args], { cwd })
  if (proc.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${proc.stderr.toString()}`)
  return proc.stdout.toString().trim()
}

// End-to-end: run the hook as Claude Code does, one payload on stdin.
export function runGuard(cwd: string, tool: string, toolInput: unknown) {
  const proc = Bun.spawnSync(["python3", guard], {
    stdin: Buffer.from(JSON.stringify({ cwd, tool_name: tool, tool_input: toolInput })),
  })
  const stdout = proc.stdout.toString()
  const parsed = stdout ? JSON.parse(stdout).hookSpecificOutput : undefined
  return {
    exitCode: proc.exitCode,
    stdout,
    stderr: proc.stderr.toString(),
    decision: parsed?.permissionDecision ?? "allow",
    reason: (parsed?.permissionDecisionReason ?? "") as string,
  }
}

const DISPATCH_HELPER = `
import importlib.util, json, sys, traceback
spec = importlib.util.spec_from_file_location("guard", sys.argv[1])
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)
def run_cases(cases):
    out = []
    for case in cases:
        mode = g.resolve_mode(case["call"])
        if case["fn"] == "resolve":
            out.append({"mode": mode["mode"], "why": mode.get("why")})
        else:
            out.append(g.classify(case["call"], mode))
    return out
`

// In-process unit tests of resolve_mode(context) and classify(call, mode), batched in one interpreter.
export const DRIVER = `${DISPATCH_HELPER}
print(json.dumps(run_cases(json.load(sys.stdin))))
`

const WORKER_DRIVER = `${DISPATCH_HELPER}
with open(sys.argv[2], "r", encoding="utf-8") as fin, open(sys.argv[3], "w", encoding="utf-8", buffering=1) as fout:
    for line in fin:
        try:
            fout.write(json.dumps({"ok": True, "out": run_cases(json.loads(line))}) + "\\n")
        except Exception:
            fout.write(json.dumps({"ok": False, "err": traceback.format_exc()}) + "\\n")
`

function openWriteFifoBounded(fifoPath: string, proc: ChildProcess, timeoutMs = 5000): number {
  const deadline = Date.now() + timeoutMs
  const flags = fsConstants.O_WRONLY | fsConstants.O_NONBLOCK
  while (Date.now() < deadline) {
    if (proc.exitCode !== null || proc.signalCode !== null) {
      throw new Error(`data-boundary worker exited during startup (code=${proc.exitCode})`)
    }
    try {
      return openSync(fifoPath, flags)
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code
      if (code !== "ENXIO" && code !== "EINTR") throw err
      Bun.sleepSync(10)
    }
  }
  throw new Error("timed out waiting for data-boundary worker to open request FIFO")
}

function getWorker(): PersistentWorker | null {
  if (worker) return worker
  if (workerUnavailable || process.platform === "win32") return null
  const fifoDir = mkdtempSync(path.join(os.tmpdir(), "method-boundary-worker-"))
  const reqFifo = path.join(fifoDir, "req")
  const resFifo = path.join(fifoDir, "res")
  let proc: ChildProcess | null = null
  let wfd: number | null = null
  let rfd: number | null = null
  try {
    execFileSync("mkfifo", [reqFifo, resFifo])
    proc = spawn("python3", ["-I", "-S", "-c", WORKER_DRIVER, guard, reqFifo, resFifo], {
      stdio: ["ignore", "ignore", "inherit"],
    })
    wfd = openWriteFifoBounded(reqFifo, proc)
    rfd = openSync(resFifo, "r")
    worker = { proc, wfd, rfd, fifoDir }
    return worker
  } catch {
    workerUnavailable = true
    if (wfd !== null) try { closeSync(wfd) } catch {}
    if (rfd !== null) try { closeSync(rfd) } catch {}
    if (proc !== null) try { proc.kill() } catch {}
    rmSync(fifoDir, { recursive: true, force: true })
    return null
  }
}

function readJsonLine(fd: number): string {
  const chunks: Buffer[] = []
  const buf = Buffer.allocUnsafe(8192)
  while (true) {
    const n = readSync(fd, buf, 0, buf.length, null)
    if (n === 0) throw new Error("data-boundary worker exited unexpectedly")
    const slice = Buffer.from(buf.subarray(0, n))
    chunks.push(slice)
    if (slice[n - 1] === 10) break
  }
  return Buffer.concat(chunks).toString("utf8")
}

export type Call = { cwd: string; tool_name: string; tool_input: Record<string, unknown> }
export function py(cases: Array<{ fn: "resolve" | "classify"; call: Call }>) {
  const w = getWorker()
  if (w) {
    let reply: { ok: boolean; out?: Array<any>; err?: string }
    try {
      writeSync(w.wfd, JSON.stringify(cases) + "\n")
      reply = JSON.parse(readJsonLine(w.rfd)) as { ok: boolean; out?: Array<any>; err?: string }
    } catch (err) {
      shutdownWorker()
      throw err
    }
    if (!reply.ok) throw new Error(reply.err ?? "data-boundary worker error")
    return reply.out!
  }
  const proc = Bun.spawnSync(["python3", "-c", DRIVER, guard], { stdin: Buffer.from(JSON.stringify(cases)) })
  if (proc.exitCode !== 0) throw new Error(proc.stderr.toString())
  return JSON.parse(proc.stdout.toString()) as Array<any>
}
export const call = (cwd: string, tool: string, input: Record<string, unknown>): Call => ({ cwd, tool_name: tool, tool_input: input })
export const resolve = (cwd: string, tool = "Bash", input: Record<string, unknown> = { command: "true" }) =>
  py([{ fn: "resolve", call: call(cwd, tool, input) }])[0]
export function verdicts(cwd: string, calls: Array<[string, Record<string, unknown>]>) {
  const results = py(calls.map(([tool, input]) => ({ fn: "classify" as const, call: call(cwd, tool, input) })))
  return calls.map(([tool, input], i) => ({ tool, input, decision: results[i] ? "deny" : "allow", kind: results[i]?.kind }))
}
export function expectAll(cwd: string, decision: "allow" | "deny", calls: Array<[string, Record<string, unknown>]>) {
  for (const v of verdicts(cwd, calls)) expect({ ...v, kind: undefined }).toEqual({ tool: v.tool, input: v.input, decision, kind: undefined })
}

export const SCHEMA_ONLY = "phi_environment:\n  mode: schema-only\n  confirmed_on: 2026-10-15\nstack_profile:\n  data_root: ./data/\n"
export const APPROVED = "phi_environment:\n  mode: approved\n  confirmed_on: 2026-10-15\nstack_profile:\n  data_root: data\n"
export const bash = (command: string) => ({ command })
