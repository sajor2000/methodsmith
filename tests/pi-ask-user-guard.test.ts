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
  const start = (args: unknown, id = "synthetic-call", toolName = "ask_user") =>
    handlers.get("tool_execution_start")!({ toolName, toolCallId: id, args })
  const aborts = { count: 0 }
  const end = (args: Params | undefined, isError: boolean, id = "synthetic-call") =>
    handlers.get("tool_execution_end")!({ toolName: "ask_user", toolCallId: id, args, isError },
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
    for (const value of [[], "bad", null]) {
      const input = { questions: value, context: "Context" }
      const before = structuredClone(input)
      g.call(input, "invalid")
      expect(input).toEqual(before)
    }
    // A lone valid entry with batch-wide context becomes the single question it is.
    const lone = { questions: [{ question: "A?" }], context: "Context" }
    expect(g.call(lone)).toBeUndefined()
    expect(lone).toMatchObject({ question: "A?", context: "Context" })
    expect(lone).not.toHaveProperty("questions")
  })

  test("a first normalization failure blocks without terminating the run", async () => {
    const g = await guard()
    const input = { questions: [{ question: "A?" }, { question: "B?" }], options: [{ title: "X" }] }
    const result = g.call(input) as Block
    expect(result?.block).toBe(true)
    expect(result?.terminate).toBeUndefined()
  })

  test("schema failures without start args do not share one undefined abort key", async () => {
    const g = await guard()
    g.end(undefined, true, "schema-1")
    g.end(undefined, true, "schema-2")
    expect(g.aborts.count).toBe(0)
  })

  test("a repeated schema failure with the same start args aborts", async () => {
    const g = await guard()
    const args = { questions: [{ question: "A?" }], extra: true }
    g.start(args, "schema-same")
    g.end(undefined, true, "schema-same")
    g.start(args, "schema-same-2")
    g.end(undefined, true, "schema-same-2")
    expect(g.aborts.count).toBe(1)
  })

  test("distinct schema failures with different start args do not abort", async () => {
    const g = await guard()
    g.start({ questions: [{ question: "A?" }] }, "schema-a")
    g.end(undefined, true, "schema-a")
    g.start({ questions: [{ question: "B?" }] }, "schema-b")
    g.end(undefined, true, "schema-b")
    expect(g.aborts.count).toBe(0)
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
    g.end(undefined, true, "schema-failed-1")
    expect(g.aborts.count).toBe(0)
    g.start(invalid, "schema-failed-2")
    g.end(undefined, true, "schema-failed-2")
    expect(g.aborts.count).toBe(1)
  })

  test("distinct schema failures do not abort a corrected attempt", async () => {
    const g = await guard()
    g.end({ questions: [] }, true, "schema-failed-1")
    g.end({ questions: [{ question: "A?" }] }, true, "schema-failed-2")
    expect(g.aborts.count).toBe(0)
  })

  test("fresh input resets schema-failure repetition", async () => {
    const g = await guard()
    g.end({ questions: [] }, true, "schema-failed-1")
    g.handlers.get("input")!({})
    g.end({ questions: [] }, true, "schema-failed-2")
    expect(g.aborts.count).toBe(0)
  })

  test("records pre-execution validation failures without a preceding tool_call", async () => {
    const g = await guard()
    const input = { question: "Synthetic single question?" }
    g.start(input, "preflight-failed")
    g.end(undefined, true, "preflight-failed")
    const result = g.call(input, "retry") as Block
    expect(result?.block).toBe(true)
  })

  // Captured failure (GPT-class models, 22 of 22 duplicate-batch calls): the model
  // fills the whole schema and satisfies the batch minimum of two by repeating its
  // single question, mirroring context/options at the top level. pi-ask-user rejects
  // both the top-level fields and the repeated question.
  describe("single question sent as a duplicated batch", () => {
    const entry = () => ({
      question: "Synthetic single decision?", context: "Context", options: [{ title: "A" }],
      allowMultiple: false, allowFreeform: true,
    })
    const mirrored = (): Params => ({
      question: "Synthetic single decision?", context: "Context", options: [{ title: "A" }],
      allowMultiple: false, allowFreeform: true, timeout: 0, displayMode: "inline",
      questions: [entry(), entry()],
    })
    // Same distinct-question rule pi-ask-user 0.17 applies after top-level checks.
    const upstreamAccepts = (params: Params) => {
      if (!Array.isArray(params.questions)) return typeof params.question === "string" && params.question.trim() !== ""
      upstreamBatchCheck(params)
      const seen = new Set<string>()
      for (const item of params.questions as { question: string }[]) {
        if (seen.has(item.question.toLowerCase())) return false
        seen.add(item.question.toLowerCase())
      }
      return params.questions.length >= 2 && params.questions.length <= 4
    }

    test("collapses identical repeats into the single-question form without losing content", async () => {
      const g = await guard()
      const input = mirrored()
      expect(() => upstreamAccepts(structuredClone(input))).toThrow()
      expect(g.call(input)).toBeUndefined()
      expect(input).not.toHaveProperty("questions")
      expect(input).toMatchObject({
        question: "Synthetic single decision?", context: "Context", options: [{ title: "A" }],
        allowFreeform: true, timeout: 0, displayMode: "inline",
      })
      expect(upstreamAccepts(input)).toBe(true)
    })

    test("keeps a non-default entry flag when collapsing", async () => {
      const g = await guard()
      const input = mirrored()
      input.questions = [{ ...entry(), allowMultiple: true, allowFreeform: false }, { ...entry(), allowMultiple: true, allowFreeform: false }]
      input.allowMultiple = true
      input.allowFreeform = false
      expect(g.call(input)).toBeUndefined()
      expect(input).toMatchObject({ allowMultiple: true, allowFreeform: false })
    })

    test("inherits a top-level flag omitted from identical repeats before collapsing", async () => {
      const g = await guard()
      const input: Params = {
        questions: [{ question: "Synthetic single decision?" }, { question: "Synthetic single decision?" }],
        allowFreeform: false,
      }
      expect(g.call(input)).toBeUndefined()
      expect(input).not.toHaveProperty("questions")
      expect(input).toMatchObject({ question: "Synthetic single decision?", allowFreeform: false })
    })

    test("inherits top-level context and allowMultiple onto a lone repeated entry", async () => {
      const g = await guard()
      const input: Params = {
        questions: [{ question: "Synthetic single decision?" }, { question: "Synthetic single decision?" }],
        context: "Batch context",
        allowMultiple: true,
      }
      expect(g.call(input)).toBeUndefined()
      expect(input).not.toHaveProperty("questions")
      expect(input).toMatchObject({
        question: "Synthetic single decision?",
        context: "Batch context",
        allowMultiple: true,
      })
    })

    test("a lone questions entry is also sent as a single question", async () => {
      const g = await guard()
      const input: Params = { question: "Synthetic single decision?", questions: [entry()] }
      expect(g.call(input)).toBeUndefined()
      expect(input).toMatchObject({ question: "Synthetic single decision?", context: "Context" })
      expect(input).not.toHaveProperty("questions")
    })

    test("drops only the exact repeats and keeps a real batch", async () => {
      const g = await guard()
      const other = { ...entry(), question: "Synthetic second decision?", context: "Context 2" }
      const input: Params = { questions: [entry(), other, entry()] }
      expect(g.call(input)).toBeUndefined()
      expect(input.questions).toEqual([entry(), other])
    })

    test("leaves entries that merely share the question text for the tool to reject", async () => {
      const g = await guard()
      const input = mirrored()
      input.questions = [entry(), { ...entry(), context: "Duplicate question placeholder" }]
      const result = g.call(input) as Block
      const kept = input.questions as { question: string; context: string }[]
      expect(result?.block).toBe(true) // the mirrored top-level options still cannot be placed
      expect(kept).toHaveLength(2)
      expect(kept.map((item) => item.question)).toEqual(["Synthetic single decision?", "Synthetic single decision?"])
      expect(kept[1].context).toContain("Duplicate question placeholder")
    })

    test("does not collapse when the top-level question is a different heading", async () => {
      const g = await guard()
      const input = mirrored()
      input.question = "A different batch heading"
      const result = g.call(input) as Block
      expect(result?.block).toBe(true)
      expect(input.questions).toHaveLength(2)
    })

    test("does not collapse when top-level options differ from the repeated entry", async () => {
      const g = await guard()
      const input = mirrored()
      input.options = [{ title: "Different" }]
      const result = g.call(input) as Block
      expect(result?.block).toBe(true)
      expect(input.options).toEqual([{ title: "Different" }])
      expect(input.questions).toHaveLength(2)
    })

    test("inherits a meaningful top-level allowFreeform:false over the neutral entry default", async () => {
      const g = await guard()
      const input = mirrored()
      input.allowFreeform = false
      expect(g.call(input)).toBeUndefined()
      expect(input).not.toHaveProperty("questions")
      expect(input.allowFreeform).toBe(false)
    })

    test("does not collapse entries that carry unknown fields", async () => {
      const g = await guard()
      const input: Params = { questions: [{ ...entry(), extra: "x" }, { ...entry(), extra: "x" }] }
      expect(g.call(input)).toBeUndefined()
      expect(input.questions).toHaveLength(1 + 1)
    })
  })

  // Captured failure (19 of 22 residual calls): distinct questions plus a top-level
  // context or allowFreeform:false meant for the whole batch. The tool rejects the
  // top-level field. Applying it to entries that did not set their own is lossless;
  // a conflicting entry value or any top-level options cannot be reconciled.
  describe("batch-wide fields sent at the top level", () => {
    const batch = (extra: Params, entries: Params[] = [{ question: "First?" }, { question: "Second?" }]): Params =>
      ({ questions: entries, ...extra })

    test("applies a top-level context to entries without their own", async () => {
      const g = await guard()
      const input = batch({ context: "Shared study context" })
      expect(g.call(input)).toBeUndefined()
      expect(input).not.toHaveProperty("context")
      expect(input.questions).toEqual([
        { question: "First?", context: "Shared study context" },
        { question: "Second?", context: "Shared study context" },
      ])
      expect(() => upstreamBatchCheck(input)).not.toThrow()
    })

    test("applies a top-level allowFreeform:false, keeping the restriction on every entry", async () => {
      const g = await guard()
      const input = batch({ allowFreeform: false })
      expect(g.call(input)).toBeUndefined()
      expect(input).not.toHaveProperty("allowFreeform")
      expect(input.questions).toEqual([
        { question: "First?", allowFreeform: false },
        { question: "Second?", allowFreeform: false },
      ])
      expect(() => upstreamBatchCheck(input)).not.toThrow()
    })

    test("applies a top-level allowMultiple:true to entries without their own", async () => {
      const g = await guard()
      const input = batch({ allowMultiple: true })
      expect(g.call(input)).toBeUndefined()
      expect(input.questions).toEqual([
        { question: "First?", allowMultiple: true },
        { question: "Second?", allowMultiple: true },
      ])
    })

    test("keeps matching entry values and fills only the entries that left the field out", async () => {
      const g = await guard()
      const input = batch({ context: "Shared" }, [{ question: "First?", context: "Shared" }, { question: "Second?" }])
      expect(g.call(input)).toBeUndefined()
      expect(input.questions).toEqual([
        { question: "First?", context: "Shared" },
        { question: "Second?", context: "Shared" },
      ])
    })

    test("prepends a top-level context to entry contexts instead of dropping either", async () => {
      const g = await guard()
      const input = batch({ context: "Shared" },
        [{ question: "First?", context: "Own one" }, { question: "Second?", context: "Own two" }, { question: "Third?" }])
      expect(g.call(input)).toBeUndefined()
      expect(input).not.toHaveProperty("context")
      expect(input.questions).toEqual([
        { question: "First?", context: "Shared\n\nOwn one" },
        { question: "Second?", context: "Shared\n\nOwn two" },
        { question: "Third?", context: "Shared" },
      ])
    })

    test("a conflicting entry value changes nothing, even for fields that would fold", async () => {
      const g = await guard()
      const input = batch({ context: "Shared", allowFreeform: false },
        [{ question: "First?", allowFreeform: true }, { question: "Second?" }])
      const before = structuredClone(input)
      const result = g.call(input) as Block
      expect(result?.block).toBe(true)
      expect(input).toEqual(before)
    })

    test("top-level options are never folded; they have no single owner", async () => {
      const g = await guard()
      const input = batch({ options: [{ title: "Shared choice" }] })
      const before = structuredClone(input)
      const result = g.call(input) as Block
      expect(result?.block).toBe(true)
      expect(input).toEqual(before)
    })

    test("invalid top-level values are blocked, not folded", async () => {
      const g = await guard()
      const input = batch({ context: 7, allowFreeform: "no" })
      const result = g.call(input) as Block
      expect(result?.block).toBe(true)
      expect(input.questions).toEqual([{ question: "First?" }, { question: "Second?" }])
    })
  })
})
