import os from "os"
import path from "path"
import type { ClaudePlugin } from "../types/claude"
import { PERMISSION_MODES, type ConvertOptions, type PermissionMode } from "../converters/shared"
import { formatUnknownTargetError, targets, validateScope, type TargetHandler, type TargetScope } from "../targets"
import { ensureCodexAgentsFile } from "../utils/codex-agents"
import { detectInstalledTools } from "../utils/detect-tools"
import { expandHome, resolveCodexHome, resolveTargetHome } from "../utils/resolve-home"
import { resolveOpenCodeWriteScope, resolveTargetOutputRoot } from "../utils/resolve-output"

export type TargetDispatchMode = "install" | "convert"

export type RunTargetsInput = {
  plugin: ClaudePlugin
  mode: TargetDispatchMode
  targetName: string
  output?: unknown
  codexHome?: unknown
  piHome?: unknown
  scope?: unknown
  also?: unknown
  options: ConvertOptions
}

type WriteContext = {
  plugin: ClaudePlugin
  outputRoot: string
  hasExplicitOutput: boolean
  codexHome: string
  piHome: string
  options: ConvertOptions
}

export function parsePermissionMode(value: unknown): PermissionMode {
  const permissions = String(value)
  if (!PERMISSION_MODES.includes(permissions as PermissionMode)) {
    throw new Error(`Unknown permissions mode: ${permissions}`)
  }
  return permissions as PermissionMode
}

export function parseExtraTargets(value: unknown): string[] {
  if (!value) return []
  return String(value)
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
}

export function resolveOutputRoot(value: unknown): string {
  if (value && String(value).trim()) {
    const expanded = expandHome(String(value).trim())
    return path.resolve(expanded)
  }
  // Per-target defaults are applied in `resolveTargetOutputRoot` -- e.g.,
  // OpenCode falls back to `OPENCODE_CONFIG_DIR` / `~/.config/opencode`,
  // Codex falls back to `~/.codex`. Falling through to `process.cwd()` keeps
  // workspace-rooted targets (gemini, kiro) using the user's project root
  // when neither `--output` nor a target-specific home flag was supplied.
  return process.cwd()
}

async function writeTargetBundle(
  targetName: string,
  handler: TargetHandler,
  ctx: WriteContext,
  scope: TargetScope | undefined,
): Promise<string | null> {
  const bundle = handler.convert(ctx.plugin, ctx.options)
  if (!bundle) return null
  const root = resolveTargetOutputRoot({
    targetName,
    outputRoot: ctx.outputRoot,
    codexHome: ctx.codexHome,
    piHome: ctx.piHome,
    pluginName: ctx.plugin.manifest.name,
    hasExplicitOutput: ctx.hasExplicitOutput,
    scope,
  })
  const writeScope =
    targetName === "opencode" ? resolveOpenCodeWriteScope(ctx.hasExplicitOutput, scope) : scope
  await handler.write(root, bundle, writeScope)
  return root
}

export async function runTargets(input: RunTargetsInput): Promise<void> {
  const { plugin, mode, targetName, options } = input
  const ctx: WriteContext = {
    plugin,
    outputRoot: resolveOutputRoot(input.output),
    hasExplicitOutput: Boolean(input.output && String(input.output).trim()),
    codexHome: resolveCodexHome(input.codexHome as string | undefined),
    piHome: resolveTargetHome(input.piHome as string | undefined, path.join(os.homedir(), ".pi", "agent")),
    options,
  }
  const verb = mode === "install" ? "Installed" : "Converted"
  const hasMcpServers = Boolean(plugin.mcpServers && Object.keys(plugin.mcpServers).length > 0)

  if (targetName === "all") {
    const detected = await detectInstalledTools()
    const activeTargets = detected.filter((t) => t.detected && targets[t.name]?.implemented)

    if (activeTargets.length === 0) {
      console.log("No installable AI coding tools detected. Use native plugin install for Claude Code, Cursor, Copilot, Droid, and Qwen.")
      return
    }

    console.log(`Detected ${activeTargets.length} installable tool(s):`)
    for (const tool of detected) {
      if (tool.detected && !targets[tool.name]?.implemented) {
        console.log(`  - ${tool.name} — native plugin install; skipped`)
        continue
      }
      console.log(`  ${tool.detected ? "✓" : "✗"} ${tool.name} — ${tool.reason}`)
    }

    for (const tool of activeTargets) {
      const handler = targets[tool.name]
      if (!handler || !handler.implemented) {
        console.warn(`Skipping ${tool.name}: not implemented.`)
        continue
      }
      const root = await writeTargetBundle(tool.name, handler, ctx, undefined)
      if (!root) {
        console.warn(`Skipping ${tool.name}: no output returned.`)
        continue
      }
      console.log(`${verb} ${plugin.manifest.name} to ${tool.name} at ${root}`)
    }

    const wroteCodex = activeTargets.some((t) => t.name === "codex")
    if (wroteCodex) {
      await ensureCodexAgentsFile(ctx.codexHome)
    }
    if (mode === "install" && wroteCodex && !options.codexIncludeSkills && hasMcpServers) {
      console.log(`Note: ${plugin.manifest.name} includes MCP server tools. Run with --include-skills to install them for Codex, or set up MCP manually via .codex/config.toml.`)
    }
    return
  }

  const target = targets[targetName]
  if (!target) {
    throw new Error(formatUnknownTargetError(targetName))
  }
  if (!target.implemented) {
    throw new Error(`Target ${targetName} is registered but not implemented yet.`)
  }

  const resolvedScope = validateScope(targetName, target, input.scope ? String(input.scope) : undefined)
  const primaryOutputRoot = await writeTargetBundle(targetName, target, ctx, resolvedScope)
  if (!primaryOutputRoot) {
    throw new Error(`Target ${targetName} did not return a bundle.`)
  }
  console.log(
    mode === "install"
      ? `Installed ${plugin.manifest.name} to ${primaryOutputRoot}`
      : `Converted ${plugin.manifest.name} to ${targetName} at ${primaryOutputRoot}`,
  )

  if (mode === "install" && targetName === "codex" && !options.codexIncludeSkills && hasMcpServers) {
    console.log(`Note: ${plugin.manifest.name} includes MCP server tools. Run with --include-skills to install them for Codex, or set up MCP manually via .codex/config.toml.`)
  }

  const extraTargets = parseExtraTargets(input.also)
  const allTargets = [targetName, ...extraTargets]
  for (const extra of extraTargets) {
    const handler = targets[extra]
    if (!handler) {
      console.warn(`Skipping unknown target: ${extra}`)
      continue
    }
    if (!handler.implemented) {
      console.warn(`Skipping ${extra}: not implemented yet.`)
      continue
    }
    const extraRoot = await writeTargetBundle(extra, handler, ctx, handler.defaultScope)
    if (!extraRoot) {
      console.warn(`Skipping ${extra}: no output returned.`)
      continue
    }
    console.log(
      mode === "install"
        ? `Installed ${plugin.manifest.name} to ${extraRoot}`
        : `Converted ${plugin.manifest.name} to ${extra} at ${extraRoot}`,
    )
  }

  if (allTargets.includes("codex")) {
    await ensureCodexAgentsFile(ctx.codexHome)
  }
}
