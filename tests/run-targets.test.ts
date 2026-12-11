import { describe, expect, test } from "bun:test"
import { promises as fs } from "fs"
import os from "os"
import path from "path"
import {
  parseExtraTargets,
  parsePermissionMode,
  resolveOutputRoot,
  runTargets,
} from "../src/commands/run-targets"
import { loadClaudePlugin } from "../src/parsers/claude"

describe("run-targets helpers", () => {
  test("parsePermissionMode accepts valid modes and rejects unknown ones", () => {
    expect(parsePermissionMode("none")).toBe("none")
    expect(parsePermissionMode("broad")).toBe("broad")
    expect(parsePermissionMode("from-commands")).toBe("from-commands")
    expect(() => parsePermissionMode("invalid")).toThrow("Unknown permissions mode: invalid")
  })

  test("parseExtraTargets trims whitespace and drops empty segments", () => {
    expect(parseExtraTargets(undefined)).toEqual([])
    expect(parseExtraTargets("")).toEqual([])
    expect(parseExtraTargets("codex, , kiro ,pi")).toEqual(["codex", "kiro", "pi"])
  })

  test("resolveOutputRoot resolves explicit paths and defaults to cwd", () => {
    expect(resolveOutputRoot(undefined)).toBe(process.cwd())
    expect(resolveOutputRoot("  ")).toBe(process.cwd())
    expect(resolveOutputRoot("/tmp/methodsmith-test-out")).toBe(path.resolve("/tmp/methodsmith-test-out"))
  })
})

describe("runTargets", () => {
  test("dispatches primary target and --also extra targets through one shared seam", async () => {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "run-targets-"))
    const fixtureRoot = path.join(import.meta.dir, "fixtures", "sample-plugin")
    try {
      const plugin = await loadClaudePlugin(fixtureRoot)
      await runTargets({
        plugin,
        mode: "convert",
        targetName: "opencode",
        output: tempRoot,
        also: "gemini",
        options: {
          agentMode: "subagent",
          inferTemperature: true,
          permissions: "none",
        },
      })

      expect(await fs.exists(path.join(tempRoot, "opencode.json"))).toBe(true)
      expect(await fs.exists(path.join(tempRoot, ".gemini", "skills", "skill-one", "SKILL.md"))).toBe(true)
    } finally {
      await fs.rm(tempRoot, { recursive: true, force: true })
    }
  })

  test("rejects unknown and native-only targets with a clear message", async () => {
    const fixtureRoot = path.join(import.meta.dir, "fixtures", "sample-plugin")
    const plugin = await loadClaudePlugin(fixtureRoot)
    await expect(
      runTargets({
        plugin,
        mode: "install",
        targetName: "cursor",
        options: {
          agentMode: "subagent",
          inferTemperature: true,
          permissions: "none",
        },
      }),
    ).rejects.toThrow("native plugin install target")
  })
})
