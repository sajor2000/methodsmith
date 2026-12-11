export type PermissionMode = "none" | "broad" | "from-commands"

export const PERMISSION_MODES: readonly PermissionMode[] = ["none", "broad", "from-commands"]

export type ConvertOptions = {
  agentMode: "primary" | "subagent"
  inferTemperature: boolean
  permissions: PermissionMode
  /**
   * Codex-only option. Ignored by other targets.
   *
   * When false (default), `convertClaudeToCodex` emits only agent conversions
   * so skills install via Codex's native plugin flow without duplicate
   * registration. Set true for standalone / legacy installs without native
   * Codex plugin install.
   */
  codexIncludeSkills?: boolean
}

export function normalizeName(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return "item"
  const normalized = trimmed
    .toLowerCase()
    .replace(/[\\/]+/g, "-")
    .replace(/[:\s]+/g, "-")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
  return normalized || "item"
}

export function uniqueName(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base)
    return base
  }
  let index = 2
  while (used.has(`${base}-${index}`)) {
    index += 1
  }
  const name = `${base}-${index}`
  used.add(name)
  return name
}

export function sanitizeDescription(value: string, maxLength = 1024): string {
  const normalized = value.replace(/\s+/g, " ").trim()
  if (normalized.length <= maxLength) return normalized
  const ellipsis = "..."
  return normalized.slice(0, Math.max(0, maxLength - ellipsis.length)).trimEnd() + ellipsis
}
