import { readFileSync, existsSync } from "fs"
import path from "path"
import { formatFrontmatter } from "../utils/frontmatter"
import { rewriteClaudePathsPerLine } from "../utils/claude-path-rewrite"
import { type ClaudeAgent, type ClaudeCommand, type ClaudeMcpServer, type ClaudePlugin, filterSkillsByPlatform } from "../types/claude"
import type {
  KiroAgent,
  KiroAgentConfig,
  KiroBundle,
  KiroMcpServer,
  KiroSkill,
  KiroSteeringFile,
} from "../types/kiro"
import { normalizeName as normalizeBaseName, sanitizeDescription, uniqueName, type ConvertOptions } from "./shared"

export type ClaudeToKiroOptions = ConvertOptions

const KIRO_SKILL_NAME_MAX_LENGTH = 64
const KIRO_SKILL_NAME_PATTERN = /^[a-z][a-z0-9-]*$/

const CLAUDE_TO_KIRO_TOOLS: Record<string, string> = {
  Bash: "shell",
  Write: "write",
  Read: "read",
  Edit: "write", // NOTE: Kiro write is full-file, not surgical edit. Lossy mapping.
  Glob: "glob",
  Grep: "grep",
  WebFetch: "web_fetch",
  Task: "use_subagent",
}

export function convertClaudeToKiro(
  plugin: ClaudePlugin,
  _options: ClaudeToKiroOptions,
): KiroBundle {
  const usedSkillNames = new Set<string>()

  // Pass-through skills are processed first — they're the source of truth
  const skillDirs = filterSkillsByPlatform(plugin.skills, "kiro").map((skill) => ({
    name: skill.name,
    sourceDir: skill.sourceDir,
    disableModelInvocation: skill.disableModelInvocation,
  }))
  for (const skill of skillDirs) {
    usedSkillNames.add(normalizeName(skill.name))
  }

  // Convert agents to Kiro custom agents
  const agentNames = plugin.agents.map((a) => normalizeName(a.name))
  const commandNames = plugin.commands.map((c) => normalizeName(c.name))
  const skillNames = [...usedSkillNames, ...commandNames]
  const agents = plugin.agents.map((agent) => convertAgentToKiroAgent(agent, agentNames, skillNames))

  // Convert commands to skills (generated)
  const generatedSkills = plugin.commands.map((command) =>
    convertCommandToSkill(command, usedSkillNames, agentNames, skillNames),
  )

  // Convert MCP servers (stdio and remote)
  const mcpServers = convertMcpServers(plugin.mcpServers)

  // Build steering files from repo instruction files, preferring AGENTS.md.
  const steeringFiles = buildSteeringFiles(plugin, agentNames, skillNames)

  // Warn about hooks
  if (plugin.hooks && Object.keys(plugin.hooks.hooks).length > 0) {
    console.warn(
      "Warning: Kiro CLI hooks use a different format (preToolUse/postToolUse inside agent configs). Hooks were skipped during conversion.",
    )
  }

  return { pluginName: plugin.manifest.name, agents, generatedSkills, skillDirs, steeringFiles, mcpServers }
}

function convertAgentToKiroAgent(
  agent: ClaudeAgent,
  knownAgentNames: string[],
  knownSkillNames: string[] = [],
): KiroAgent {
  const name = normalizeName(agent.name)
  const description = sanitizeDescription(
    agent.description ?? `Use this agent for ${agent.name} tasks`,
  )

  const config: KiroAgentConfig = {
    name,
    description,
    prompt: `file://./prompts/${name}.md`,
    tools: ["*"],
    resources: [
      "file://.kiro/steering/**/*.md",
      "skill://.kiro/skills/**/SKILL.md",
    ],
    includeMcpJson: true,
    welcomeMessage: `Switching to the ${name} agent. ${description}`,
  }

  let body = transformContentForKiro(agent.body.trim(), knownAgentNames, knownSkillNames)
  if (agent.capabilities && agent.capabilities.length > 0) {
    const capabilities = agent.capabilities.map((c) => `- ${c}`).join("\n")
    body = `## Capabilities\n${capabilities}\n\n${body}`.trim()
  }
  if (body.length === 0) {
    body = `Instructions converted from the ${agent.name} agent.`
  }

  return { name, config, promptContent: body }
}

function convertCommandToSkill(
  command: ClaudeCommand,
  usedNames: Set<string>,
  knownAgentNames: string[],
  knownSkillNames: string[] = [],
): KiroSkill {
  const rawName = normalizeName(command.name)
  const name = uniqueName(rawName, usedNames)

  const description = sanitizeDescription(
    command.description ?? `Converted from Claude command ${command.name}`,
  )

  const frontmatter: Record<string, unknown> = { name, description }

  let body = transformContentForKiro(command.body.trim(), knownAgentNames, knownSkillNames)
  if (body.length === 0) {
    body = `Instructions converted from the ${command.name} command.`
  }

  const content = formatFrontmatter(frontmatter, body)
  return { name, content }
}

/**
 * Transform Claude Code content to Kiro-compatible content.
 *
 * 1. Task agent calls: Task agent-name(args) -> Use the use_subagent tool ...
 * 2. Path rewriting: .claude/ -> .kiro/, ~/.claude/ -> ~/.kiro/
 * 3. Slash command refs: /workflows:plan -> use the workflows-plan skill
 * 4. Claude tool names: Bash -> shell, Read -> read, etc.
 * 5. Agent refs: @agent-name -> the agent-name agent (only for known agent names)
 */
const RESERVED_PATH_ROOTS = new Set([
  "dev",
  "tmp",
  "etc",
  "usr",
  "var",
  "bin",
  "home",
  "opt",
  "srv",
  "private",
  "path",
  "papers",
  "api",
  "project",
])

export function transformContentForKiro(
  body: string,
  knownAgentNames: string[] = [],
  knownSkillNames: string[] = [],
): string {
  let result = body
  const skillTargets = new Set(knownSkillNames.map((name) => normalizeName(name)))

  // 1. Transform Task agent calls (supports namespaced names like methodsmith:research:agent-name)
  const taskPattern = /^(\s*-?\s*)Task\s+([a-z][a-z0-9:-]*)\(([^)]*)\)/gm
  result = result.replace(taskPattern, (_match, prefix: string, agentName: string, args: string) => {
    const finalSegment = agentName.includes(":") ? agentName.split(":").pop()! : agentName
    const agentRef = normalizeName(finalSegment)
    const trimmedArgs = args.trim()
    return trimmedArgs
      ? `${prefix}Use the use_subagent tool to delegate to the ${agentRef} agent: ${trimmedArgs}`
      : `${prefix}Use the use_subagent tool to delegate to the ${agentRef} agent`
  })

  // 2. Rewrite .claude/ paths to .kiro/ (with word-boundary-like lookbehind,
  //    skipping per-platform enumeration lines)
  result = rewriteClaudePathsPerLine(result, (line) =>
    line
      .replace(/(?<=^|\s|["'`])~\/\.claude\//gm, "~/.kiro/")
      .replace(/(?<=^|\s|["'`])\.claude\//gm, ".kiro/"),
  )

  // 3. Slash command refs: /command-name -> skill activation language.
  // Guards prevent mangling filesystem paths and shell commands:
  // - the trailing lookahead rejects any match followed by a path/name character,
  //   so `/var/lib`, `/tmp/x`, and `--output /path/to/x` are never rewritten
  // - reserved filesystem roots are never treated as command names
  // - when known skill names are provided, only names resolving to a real skill
  //   are rewritten; unknown slash tokens are preserved verbatim
  result = result.replace(
    /(?<=^|\s)`?\/([a-zA-Z][a-zA-Z0-9_:-]*)`?(?![a-zA-Z0-9_:/-])/gm,
    (match, cmdName: string) => {
      if (RESERVED_PATH_ROOTS.has(cmdName.toLowerCase())) return match
      const skillName = normalizeName(cmdName)
      if (skillTargets.size > 0 && !skillTargets.has(skillName)) return match
      return `the ${skillName} skill`
    },
  )

  // 4. Claude tool names -> Kiro tool names
  for (const [claudeTool, kiroTool] of Object.entries(CLAUDE_TO_KIRO_TOOLS)) {
    // Match tool name references: "the X tool", "using X", "use X to"
    const toolPattern = new RegExp(`\\b${claudeTool}\\b(?=\\s+tool|\\s+to\\s)`, "g")
    result = result.replace(toolPattern, kiroTool)
  }

  // 5. Transform @agent-name references (only for known agent names)
  if (knownAgentNames.length > 0) {
    const escapedNames = knownAgentNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    const agentRefPattern = new RegExp(`@(${escapedNames.join("|")})\\b`, "g")
    result = result.replace(agentRefPattern, (_match, agentName: string) => {
      return `the ${normalizeName(agentName)} agent`
    })
  }

  return result
}

function convertMcpServers(
  servers?: Record<string, ClaudeMcpServer>,
): Record<string, KiroMcpServer> {
  if (!servers || Object.keys(servers).length === 0) return {}

  const result: Record<string, KiroMcpServer> = {}
  for (const [name, server] of Object.entries(servers)) {
    if (server.command) {
      const entry: KiroMcpServer = { command: server.command }
      if (server.args && server.args.length > 0) entry.args = server.args
      if (server.env && Object.keys(server.env).length > 0) entry.env = server.env
      result[name] = entry
    } else if (server.url) {
      const entry: KiroMcpServer = { url: server.url }
      if (server.headers && Object.keys(server.headers).length > 0) entry.headers = server.headers
      result[name] = entry
    } else {
      console.warn(
        `Warning: MCP server "${name}" has no command or url. Skipping.`,
      )
    }
  }
  return result
}

function buildSteeringFiles(
  plugin: ClaudePlugin,
  knownAgentNames: string[],
  knownSkillNames: string[] = [],
): KiroSteeringFile[] {
  const instructionPath = resolveInstructionPath(plugin.root)
  if (!instructionPath) return []

  let content: string
  try {
    content = readFileSync(instructionPath, "utf8")
  } catch {
    return []
  }

  if (!content || content.trim().length === 0) return []

  const transformed = transformContentForKiro(content, knownAgentNames, knownSkillNames)
  return [{ name: "methodsmith", content: transformed }]
}

function resolveInstructionPath(root: string): string | null {
  const agentsPath = path.join(root, "AGENTS.md")
  if (existsSync(agentsPath)) return agentsPath

  const claudePath = path.join(root, "CLAUDE.md")
  if (existsSync(claudePath)) return claudePath

  return null
}

function normalizeName(value: string): string {
  let normalized = normalizeBaseName(value)

  // Enforce max length (truncate at last hyphen boundary)
  if (normalized.length > KIRO_SKILL_NAME_MAX_LENGTH) {
    normalized = normalized.slice(0, KIRO_SKILL_NAME_MAX_LENGTH)
    const lastHyphen = normalized.lastIndexOf("-")
    if (lastHyphen > 0) {
      normalized = normalized.slice(0, lastHyphen)
    }
    normalized = normalized.replace(/-+$/g, "")
  }

  // Ensure name starts with a letter
  if (normalized.length === 0 || !/^[a-z]/.test(normalized)) {
    return "item"
  }

  return normalized
}
