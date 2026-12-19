import { afterAll, beforeAll } from "bun:test"
import { mkdirSync, mkdtempSync, rmdirSync, rmSync } from "fs"
import os from "os"
import path from "path"

// Loaded through bunfig.toml before every test file. Many tests create
// directories under os.tmpdir() and not all remove them; a few build trees of
// 100,000 files. Each test file therefore gets its own temp directory, removed
// when the file finishes, so nothing a test leaves behind outlives its file.
//
// Preload hooks wrap every test file, which a module-level hook in a shared
// helper does not: Bun evaluates such a helper once per run.

const base = process.env.METHODSMITH_TEST_TMP_BASE ?? os.tmpdir()
process.env.METHODSMITH_TEST_TMP_BASE = base
const root = path.join(base, `methodsmith-test-${process.pid}`)
const TEMP_VARS = ["TMPDIR", "TMP", "TEMP"] as const
const original = Object.fromEntries(TEMP_VARS.map((name) => [name, process.env[name]]))
let current: string | undefined

beforeAll(() => {
  mkdirSync(root, { recursive: true })
  current = mkdtempSync(path.join(root, "file-"))
  for (const name of TEMP_VARS) process.env[name] = current
})

afterAll(() => {
  for (const name of TEMP_VARS) {
    if (original[name] === undefined) delete process.env[name]
    else process.env[name] = original[name]
  }
  if (current) rmSync(current, { recursive: true, force: true })
  current = undefined
  try {
    rmdirSync(root)
  } catch {
    // Another file's directory is still there, or it is already gone.
  }
})
