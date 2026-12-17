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
type Block = { block: true; reason: string; terminate: true };
type Context = { abort(): void };
type Pi = { on(name: string, handler: (event: Event, ctx?: Context) => Block | void): unknown };

const ENTRY_FIELDS = ["context", "options", "allowMultiple", "allowFreeform"] as const;
const FALLBACK = " Ask one focused question in chat and wait for the user's answer. No approval is inferred; keep all safeguards in place.";

const SINGLE_FIELDS = ["question", ...ENTRY_FIELDS] as const;
const sameValue = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

function isNeutral(field: (typeof ENTRY_FIELDS)[number], value: unknown): boolean {
  if (field === "context") return typeof value === "string" && value.trim() === "";
  if (field === "options") return Array.isArray(value) && value.length === 0;
  return value === (field === "allowFreeform");
}

// Models that fill every schema field satisfy the 2-entry batch minimum by
// repeating one question. Dropping byte-identical repeats loses nothing. When one
// entry remains, send it as the single question it always was. Anything that
// differs, however slightly, is left for the tool to reject with its own message.
function collapseRepeatedEntries(params: Params): void {
  const list = params.questions;
  if (!Array.isArray(list) || list.length === 0 || list.length > 4) return;
  const seen = new Set<string>();
  const unique = list.filter((item) => {
    const key = JSON.stringify(canonical(item));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (unique.length > 1) { params.questions = unique; return; }
  const entry = unique[0] as Params | null;
  if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return;
  if (typeof entry.question !== "string" || entry.question.trim() === "") return;
  if (Object.keys(entry).some((key) => !(SINGLE_FIELDS as readonly string[]).includes(key))) return;
  const heading = params.question;
  if (heading != null && (typeof heading !== "string" || (heading.trim() !== "" && heading.trim() !== entry.question.trim()))) return;
  for (const field of ENTRY_FIELDS) {
    const top = params[field];
    if (top != null && !isNeutral(field, top) && !sameValue(top, entry[field])) return;
  }
  for (const field of SINGLE_FIELDS) if (entry[field] !== undefined) params[field] = entry[field];
  delete params.questions;
}

// A batch-wide value the model put at the top level applies to every entry. Flags
// fill only entries that left them out; a different entry flag is a real conflict
// the tool must reject. Context is text, so it is prepended to an entry's own.
function foldBatchWideFields(params: Params): void {
  const list = params.questions;
  if (!Array.isArray(list) || list.length < 2 || list.length > 4) return;
  if (!list.every((item) => item !== null && typeof item === "object" && !Array.isArray(item))) return;
  const entries = list as Params[];
  const context = typeof params.context === "string" && params.context.trim() !== "" ? params.context : undefined;
  const flags = (["allowMultiple", "allowFreeform"] as const).filter((field) => typeof params[field] === "boolean");
  // All or nothing: one conflicting field leaves the whole call for the tool to reject.
  if (flags.some((field) => entries.some((entry) => entry[field] !== undefined && entry[field] !== params[field]))) return;
  if (context !== undefined && entries.some((entry) => entry.context !== undefined && typeof entry.context !== "string")) return;
  for (const field of flags) {
    for (const entry of entries) entry[field] = params[field];
    delete params[field];
  }
  if (context !== undefined) {
    for (const entry of entries) {
      const own = typeof entry.context === "string" ? entry.context.trim() : "";
      entry.context = own === "" || own === context.trim() ? context : context + "\n\n" + entry.context;
    }
    delete params.context;
  }
}

export function normalizeBatchPadding(params: Params): void {
  collapseRepeatedEntries(params);
  // Other invalid arrays stay invalid. Do not invent a batch or move question data.
  if (!Array.isArray(params.questions) || params.questions.length < 2 || params.questions.length > 4) return;
  if (typeof params.context === "string" && params.context.trim() === "") delete params.context;
  if (Array.isArray(params.options) && params.options.length === 0) delete params.options;
  // These are the tool's documented neutral defaults, not permission choices.
  // Every entry's own flags remain untouched, including non-default flags.
  if (params.allowMultiple === false) delete params.allowMultiple;
  if (params.allowFreeform === true) delete params.allowFreeform;
  foldBatchWideFields(params);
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
  pi.on("tool_call", (event) => {
    if (event.toolName !== "ask_user" || !event.input) return;
    try {
      normalizeBatchPadding(event.input);
    } catch (error) {
      remember(fingerprint(event.input));
      return { block: true, terminate: true, reason: (error as Error).message };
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
    if (event.isError) {
      const key = digest ?? fingerprint(event.args);
      const repeated = failed.has(key);
      remember(key);
      // Schema failures skip tool_call. Stop their second identical failure
      // here so they cannot spin forever outside the normalizing hook.
      if (repeated) ctx?.abort();
    }
    if (event.toolCallId) calls.delete(event.toolCallId);
  });
}
`
