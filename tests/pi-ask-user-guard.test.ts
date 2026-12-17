import { describe, expect, test } from "bun:test"
import { promises as fs } from "node:fs"
import path from "node:path"
import os from "node:os"
import { convertClaudeToPi } from "../src/converters/claude-to-pi"
import type { ClaudePlugin } from "../src/types/claude"

type Params = Record<string, unknown>
type Event = { toolName?: string; toolCallId?: string; input?: Params; args?: unknown; isError?: boolean }
type Block = { block: boolean; reason: string; terminate?: boolean } | undefined
type Handler = (event: Event, ctx?: { abort(): void }) => Block | void

const plugin: ClaudePlugin = {
  root: "/tmp/synthetic-plugin",
  manifest: { name: "methodsmith", version: "1.0.0" },
  agents: [], commands: [], skills: [], hooks: undefined, mcpServers: undefined,
}
const options = { agentMode: "subagent", inferTemperature: false, permissions: "none" } as const
const questions = () => [
  { question: "Synthetic decision A?", context: "Context A", options: [{ title: "A" }], allowMultiple: false, allowFreeform: true },
  { question: "Synthetic decision B?", context: "Context B", options: [{ title: "B" }], allowMultiple: true, allowFreeform: false },
]
const padded = (): Params => ({
  question: "Synthetic batch", questions: questions(), context: "", options: [],
  allowMultiple: false, allowFreeform: true, timeout: 0, displayMode: "inline",
})

// pi-ask-user 0.17 rejects ANY non-null entry-only field at batch top level.
// The actual installed normalizer was also reproduced outside CI; this contract
// needs no external package, model, credentials, or interactive user prompt.
function upstreamBatchCheck(params: Params) {
  for (const field of ["context", "options", "allowMultiple", "allowFreeform"]) {
    if (params[field] != null) throw new Error("Entry-only field at batch top level: " + field)
  }
  return params.questions
}

async function guard() {
  const bundle = convertClaudeToPi(plugin, options)
  const extension = bundle.extensions.find((entry) => entry.name === "methodsmith-ask-user-guard.ts")
  expect(extension).toBeDefined()
  // Load the written TypeScript file as Pi does. Bun 1.3 rejects long data URLs.
  const runtimeRoot = await fs.mkdtemp(path.join(os.tmpdir(), "pi-ask-user-guard-runtime-"))
  const runtimePath = path.join(runtimeRoot, extension!.name)
  await fs.writeFile(runtimePath, extension!.content)
  const module = await import(runtimePath)
  const handlers = new Map<string, Handler>()
  module.default({ on: (name: string, handler: Handler) => handlers.set(name, handler) })
  const call = (input: Params, id = "synthetic-call", toolName = "ask_user") =>
    handlers.get("tool_call")!({ toolName, toolCallId: id, input })
  const aborts = { count: 0 }
  // Pi's real tool_execution_start carries the arguments; tool_execution_end does not.
  const start = (args: Params, id = "synthetic-call") =>
    handlers.get("tool_execution_start")!({ toolName: "ask_user", toolCallId: id, args })
  const end = (_args: Params, isError: boolean, id = "synthetic-call") =>
    handlers.get("tool_execution_end")!({ toolName: "ask_user", toolCallId: id, isError },
      { abort: () => { aborts.count++ } })
  return { call, start, end, handlers, aborts }
}

describe("Methodsmith Pi ask_user guard", () => {
  test("ships only for Methodsmith, not unrelated converted plugins", () => {
    expect(convertClaudeToPi(plugin, options).extensions.map((entry) => entry.name))
      .toContain("methodsmith-ask-user-guard.ts")
    expect(convertClaudeToPi({ ...plugin, manifest: { ...plugin.manifest, name: "other-plugin" } }, options).extensions)
      .toEqual([])
  })

  test("reproduces the rejected padding, then preserves and unblocks the batch", async () => {
    const input = padded()
    expect(() => upstreamBatchCheck(input)).toThrow("Entry-only field")
    const before = structuredClone(input.questions)
    const g = await guard()
    expect(g.call(input)).toBeUndefined()
    expect(() => upstreamBatchCheck(input)).not.toThrow()
    expect(input.questions).toEqual(before)
    expect(input.question).toBe("Synthetic batch")
    expect(input.timeout).toBe(0)
    expect(input.displayMode).toBe("inline")
  })

  test("removes whitespace-only context and empty options", async () => {
    const g = await guard()
    const input = { ...padded(), context: " \n\t " }
    expect(g.call(input)).toBeUndefined()
    expect(input).not.toHaveProperty("context")
    expect(input).not.toHaveProperty("options")
  })

  test("never changes per-question flags, options, context, or question text", async () => {
    const g = await guard()
    const input = padded()
    const before = JSON.stringify(input.questions)
    g.call(input)
    expect(JSON.stringify(input.questions)).toBe(before)
  })

  for (const [field, value] of [
    ["context", "Meaningful shared context"],
    ["options", [{ title: "Meaningful choice" }]],
    ["allowMultiple", true],
    ["allowFreeform", false],
    ["context", 1],
    ["options", "invalid"],
  ] as const) {
    test("blocks meaningful/invalid top-level " + field + " rather than discarding it", async () => {
      const g = await guard()
      const input = { ...padded(), [field]: value }
      const result = g.call(input) as Block
      expect(result?.block).toBe(true)
      // The model must get a turn to correct the call, so this block does not terminate.
      expect(result?.terminate).toBeUndefined()
      expect(input[field]).toEqual(value)
      expect(result?.reason).not.toContain("Meaningful shared context")
      expect(result?.reason).not.toContain("Meaningful choice")
    })
  }

  test("does not fill omitted entry flags or copy unsupported batch defaults into entries", async () => {
    const g = await guard()
    const input = { ...padded(), questions: [{ question: "A?" }, { question: "B?" }] }
    expect(g.call(input)).toBeUndefined()
    expect(input.questions).toEqual([{ question: "A?" }, { question: "B?" }])
  })

  test("single-question parameters are untouched", async () => {
    const g = await guard()
    const input = { question: "A?", context: "Context", options: [{ title: "A" }], allowMultiple: true, allowFreeform: false }
    const before = structuredClone(input)
    expect(g.call(input)).toBeUndefined()
    expect(input).toEqual(before)
  })

  test("other tools are untouched", async () => {
    const g = await guard()
    const input = padded()
    const before = structuredClone(input)
    expect(g.call(input, "other", "bash")).toBeUndefined()
    expect(input).toEqual(before)
  })

  test("does not manufacture a batch from invalid question arrays", async () => {
    const g = await guard()
    for (const value of [[], [{ question: "A?" }], "bad", null]) {
      const input = { questions: value, context: "Context" }
      const before = structuredClone(input)
      g.call(input, "invalid")
      expect(input).toEqual(before)
    }
  })

  test("blocks an unchanged failed ask_user retry, even after key order changes", async () => {
    const g = await guard()
    const input = padded()
    expect(g.call(input)).toBeUndefined()
    g.end(input, true)
    const reordered = Object.fromEntries(Object.entries(structuredClone(input)).reverse())
    const result = g.call(reordered, "retry") as Block
    expect(result?.block).toBe(true)
    expect(result?.reason).toContain("Do not repeat")
    expect(result?.reason).toContain("wait")
    expect(result?.terminate).toBe(true)
  })

  test("permits a corrected failed call", async () => {
    const g = await guard()
    const input = padded()
    g.call(input); g.end(input, true)
    expect(g.call({ ...input, question: "Corrected synthetic batch" }, "corrected")).toBeUndefined()
  })

  test("cancellation/non-error results do not suppress later questions", async () => {
    const g = await guard()
    const input = padded()
    g.call(input); g.end(input, false)
    expect(g.call(structuredClone(input), "retry")).toBeUndefined()
  })

  test("fresh user input resets failed-call tracking", async () => {
    const g = await guard()
    const input = padded()
    g.call(input); g.end(input, true)
    g.handlers.get("input")!({})
    expect(g.call(structuredClone(input), "new-user-turn")).toBeUndefined()
  })

  test("session replacement resets failed-call tracking", async () => {
    const g = await guard()
    const input = padded()
    g.call(input); g.end(input, true)
    g.handlers.get("session_start")!({})
    expect(g.call(structuredClone(input), "new-session")).toBeUndefined()
  })

  test("stops repeated schema failures that never reach tool_call", async () => {
    const g = await guard()
    const invalid = { questions: [] }
    g.start(invalid, "schema-failed-1")
    g.end(invalid, true, "schema-failed-1")
    expect(g.aborts.count).toBe(0)
    g.start(structuredClone(invalid), "schema-failed-2")
    g.end(structuredClone(invalid), true, "schema-failed-2")
    expect(g.aborts.count).toBe(1)
  })

  test("distinct schema failures do not abort a corrected attempt", async () => {
    const g = await guard()
    g.start({ questions: [] }, "schema-failed-1")
    g.end({ questions: [] }, true, "schema-failed-1")
    g.start({ questions: [{ question: "A?" }] }, "schema-failed-2")
    g.end({ questions: [{ question: "A?" }] }, true, "schema-failed-2")
    expect(g.aborts.count).toBe(0)
  })

  test("fresh input resets schema-failure repetition", async () => {
    const g = await guard()
    g.start({ questions: [] }, "schema-failed-1")
    g.end({ questions: [] }, true, "schema-failed-1")
    g.handlers.get("input")!({})
    g.start({ questions: [] }, "schema-failed-2")
    g.end({ questions: [] }, true, "schema-failed-2")
    expect(g.aborts.count).toBe(0)
  })

  test("records pre-execution validation failures without a preceding tool_call", async () => {
    const g = await guard()
    const input = { question: "Synthetic single question?" }
    g.start(input, "preflight-failed")
    g.end(input, true, "preflight-failed")
    const result = g.call(input, "retry") as Block
    expect(result?.block).toBe(true)
  })
  test("a failure with no recorded arguments is never treated as a repeat", async () => {
    const g = await guard()
    // The end event carries no arguments, so these two unrelated failures have no digest.
    g.end({}, true, "unknown-1")
    g.end({}, true, "unknown-2")
    expect(g.aborts.count).toBe(0)
    expect(g.call({ question: "Unrelated question?" }, "after-unknown")).toBeUndefined()
  })

  test("the start digest is replaced by the normalized digest once tool_call runs", async () => {
    const g = await guard()
    const raw = padded()
    g.start(structuredClone(raw), "padded-call")
    const input = structuredClone(raw)
    expect(g.call(input, "padded-call")).toBeUndefined()
    g.end(raw, true, "padded-call")
    // Retrying the already-normalized input is a repeat of the failed call.
    const retry = g.call(structuredClone(input), "retry") as Block
    expect(retry?.block).toBe(true)
  })
  test("a first conflicting batch lets the model correct it; only an identical repeat aborts", async () => {
    const g = await guard()
    const conflicting = () => ({ questions: questions(), context: "Meaningful shared context" })
    const attempt = (id: string) => {
      const input = conflicting()
      g.start(structuredClone(input), id)
      const result = g.call(input, id) as Block
      expect(result?.block).toBe(true)
      expect(result?.terminate).toBeUndefined()
      g.end(input, true, id)
    }
    attempt("first")
    expect(g.aborts.count).toBe(0)
    attempt("second")
    expect(g.aborts.count).toBe(1)
  })
})
