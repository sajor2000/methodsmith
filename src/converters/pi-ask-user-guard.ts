import type { PiExtensionFile } from "../types/pi"

/** Standalone runtime adapter: keep the community UI and its approval semantics. */
export function piAskUserGuard(): PiExtensionFile {
  return { name: "methodsmith-ask-user-guard.ts", content: PI_ASK_USER_GUARD }
}

// No host-package imports: this file also loads on older Pi versions. It does
// not inspect credentials, answers, patient files, or settings. Only transient
// hashes of failed ask arguments are retained, never their contents.
const PI_ASK_USER_GUARD = String.raw`import { createHash } from "node:crypto";

type Params = Record<string, unknown>;
type Event = {
  toolName?: string;
  toolCallId?: string;
  input?: Params;
  args?: unknown;
  isError?: boolean;
};
type Block = { block: true; reason: string; terminate?: true };
type Context = { abort(): void };
type Pi = { on(name: string, handler: (event: Event, ctx?: Context) => Block | void): unknown };

const ENTRY_FIELDS = ["context", "options", "allowMultiple", "allowFreeform"] as const;
const FALLBACK = " Ask one focused question in chat and wait for the user's answer. No approval is inferred; keep all safeguards in place.";

export function normalizeBatchPadding(params: Params): void {
  // Invalid arrays stay invalid. Do not invent a batch or move question data.
  if (!Array.isArray(params.questions) || params.questions.length < 2 || params.questions.length > 4) return;
  if (typeof params.context === "string" && params.context.trim() === "") delete params.context;
  if (Array.isArray(params.options) && params.options.length === 0) delete params.options;
  // These are the tool's documented neutral defaults, not permission choices.
  // Every entry's own flags remain untouched, including non-default flags.
  if (params.allowMultiple === false) delete params.allowMultiple;
  if (params.allowFreeform === true) delete params.allowFreeform;
  const conflicts = ENTRY_FIELDS.filter((field) => params[field] != null);
  if (conflicts.length) {
    throw new Error("ask_user batch has meaningful or invalid top-level fields: " + conflicts.join(", ")
      + ". Put these fields on each questions entry; do not discard their meaning." + FALLBACK);
  }
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
      .map(([key, child]) => [key, canonical(child)]));
  }
  return value;
}

function fingerprint(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(canonical(value)) ?? "undefined").digest("hex");
}

export default function(pi: Pi): void {
  const calls = new Map<string, string>();
  const failed = new Set<string>();
  const remember = (digest: string) => {
    failed.add(digest);
    if (failed.size > 32) failed.delete(failed.values().next().value!);
  };
  const reset = () => { calls.clear(); failed.clear(); };
  pi.on("session_start", reset);
  pi.on("input", reset);
  // Pi's tool_execution_end event carries no arguments, and a schema failure
  // never reaches tool_call. Record the argument digest at execution start so
  // the end event can still tell which input failed.
  pi.on("tool_execution_start", (event) => {
    if (event.toolName !== "ask_user" || !event.toolCallId || event.args === undefined) return;
    calls.set(event.toolCallId, fingerprint(event.args));
  });
  pi.on("tool_call", (event) => {
    if (event.toolName !== "ask_user" || !event.input) return;
    try {
      normalizeBatchPadding(event.input);
    } catch (error) {
      // Not terminating: the model must receive this reason to correct the call.
      // Record which input failed for the end event, but do not count the first
      // failure as a repeat; only an identical second failure aborts.
      if (event.toolCallId) calls.set(event.toolCallId, fingerprint(event.input));
      return { block: true, reason: (error as Error).message };
    }
    const digest = fingerprint(event.input);
    if (failed.has(digest)) {
      return { block: true, terminate: true,
        reason: "Do not repeat the same failed ask_user call. Correct its arguments once or use the chat fallback." + FALLBACK };
    }
    if (event.toolCallId) calls.set(event.toolCallId, digest);
  });
  pi.on("tool_execution_end", (event, ctx) => {
    if (event.toolName !== "ask_user") return;
    const digest = event.toolCallId ? calls.get(event.toolCallId) : undefined;
    // Without a recorded digest the failed input is unknown. Never treat that
    // as a repeat of an earlier failure, or unrelated corrections get aborted.
    if (event.isError && digest) {
      const repeated = failed.has(digest);
      remember(digest);
      // Schema failures skip tool_call. Stop their second identical failure
      // here so they cannot spin forever outside the normalizing hook.
      if (repeated) ctx?.abort();
    }
    if (event.toolCallId) calls.delete(event.toolCallId);
  });
}
`
