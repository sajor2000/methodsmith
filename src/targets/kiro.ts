import path from "path"
import { backupFile, copySkillDir, directWriter, ensureDir, injectManualInvocationGuard, readExistingJsonForMerge, sanitizePathName, writeJsonSecure } from "../utils/files"
import { warnServersWithPotentialSecrets } from "../utils/secrets"
import { transformContentForKiro } from "../converters/claude-to-kiro"
import type { KiroBundle } from "../types/kiro"
import { cleanupStaleSkillDirs, cleanupStaleAgents } from "../utils/legacy-cleanup"
import { getLegacyKiroArtifacts } from "../data/plugin-legacy-artifacts"
import {
  archiveLegacyInstallManifestIfOwned,
  claimManagedUnit,
  cleanupRemovedManagedEntries,
  moveLegacyArtifactToBackup,
  readManagedInstallManifestWithLegacyFallback,
  resolveManagedSegment,
  sanitizeManagedPluginName,
  writeManagedInstallManifest,
} from "./managed-artifacts"
import { InstallOwnership } from "./install-ownership"
import { rewriteMcpServerPaths } from "./mcp-paths"

export async function writeKiroBundle(outputRoot: string, bundle: KiroBundle): Promise<void> {
  const pluginName = bundle.pluginName ? sanitizeManagedPluginName(bundle.pluginName) : undefined
  const paths = resolveKiroPaths(outputRoot, pluginName)
  const manifest = pluginName
    ? await readManagedInstallManifestWithLegacyFallback(paths.managedDir, pluginName)
    : null
  const currentSkills = [
    ...bundle.generatedSkills.map((skill) => sanitizePathName(skill.name)),
    ...bundle.skillDirs.map((skill) => sanitizePathName(skill.name)),
  ]
  const currentAgents = bundle.agents.map((agent) => `${sanitizePathName(agent.name)}.json`)
  const currentAgentPrompts = bundle.agents.map((agent) => `${sanitizePathName(agent.name)}.md`)
  const currentSteeringFiles = bundle.steeringFiles.map((file) => `${sanitizePathName(file.name)}.md`)
  await ensureDir(paths.kiroDir)
  const ownership = pluginName ? await InstallOwnership.open(paths.kiroDir, paths.managedDir, pluginName) : null
  const writer = ownership ?? directWriter

  // TODO(cleanup): Remove after v3 transition (circa Q3 2026)
  await cleanupStaleSkillDirs(paths.skillsDir, pluginName ? paths.managedDir : undefined)
  await cleanupStaleAgents(path.join(paths.agentsDir, "prompts"), ".md", "", pluginName ? paths.managedDir : undefined)
  await cleanupStaleAgents(paths.agentsDir, ".json", "", pluginName ? paths.managedDir : undefined)

  // Write agents
  if (bundle.agents.length > 0) {
    for (const agent of bundle.agents) {
      // Validate name doesn't escape agents directory
      validatePathSafe(agent.name, "agent")

      const agentName = sanitizePathName(agent.name)
      const configPath = path.join(paths.agentsDir, `${agentName}.json`)
      const promptPath = path.join(paths.agentsDir, "prompts", `${agentName}.md`)
      // The config and its prompt are one unit: once the config is claimed,
      // the prompt it points at belongs to the plugin too.
      if (!(await claimManagedUnit(ownership, configPath, manifest, "agents", `${agentName}.json`))) continue
      if (ownership && !(await ownership.claim(promptPath, true))) continue

      // Write agent JSON config
      await writer.writeFile(configPath, JSON.stringify(agent.config, null, 2) + "\n")

      // Write agent prompt file
      await writer.writeFile(promptPath, agent.promptContent + "\n")
    }
  }

  // Write generated skills (from commands)
  if (bundle.generatedSkills.length > 0) {
    for (const skill of bundle.generatedSkills) {
      validatePathSafe(skill.name, "skill")
      const skillDir = path.join(paths.skillsDir, sanitizePathName(skill.name))
      if (!(await claimManagedUnit(ownership, skillDir, manifest, "skills", sanitizePathName(skill.name)))) continue
      await writer.writeFile(path.join(skillDir, "SKILL.md"), skill.content + "\n")
    }
  }

  // Copy skill directories (pass-through)
  if (bundle.skillDirs.length > 0) {
    const skillsRootWithSep = path.resolve(paths.skillsDir) + path.sep
    const knownAgentNames = bundle.agents.map((a) => a.name)
    const knownSkillNames = [
      ...bundle.skillDirs.map((s) => s.name),
      ...bundle.generatedSkills.map((s) => s.name),
    ]
    for (const skill of bundle.skillDirs) {
      validatePathSafe(skill.name, "skill directory")
      const destDir = path.join(paths.skillsDir, sanitizePathName(skill.name))

      // Validate destination doesn't escape skills directory
      const resolvedDest = path.resolve(destDir)
      if (!resolvedDest.startsWith(skillsRootWithSep)) {
        console.warn(`Warning: Skill name "${skill.name}" escapes .kiro/skills/. Skipping.`)
        continue
      }

      if (!(await claimManagedUnit(ownership, destDir, manifest, "skills", sanitizePathName(skill.name)))) continue
      await copySkillDir(
        skill.sourceDir,
        destDir,
        (content) => transformContentForKiro(content, knownAgentNames, knownSkillNames),
        false,
        writer,
      )
      if (skill.disableModelInvocation) {
        await injectManualInvocationGuard(path.join(destDir, "SKILL.md"))
      }
    }
  }

  // Write steering files
  if (bundle.steeringFiles.length > 0) {
    for (const file of bundle.steeringFiles) {
      validatePathSafe(file.name, "steering file")
      const steeringPath = path.join(paths.steeringDir, `${sanitizePathName(file.name)}.md`)
      if (!(await claimManagedUnit(ownership, steeringPath, manifest, "steering", `${sanitizePathName(file.name)}.md`))) continue
      await writer.writeFile(steeringPath, file.content + "\n")
    }
  }

  // Sweep artifacts dropped since the last install only after the current set
  // has been written. Removed entries are disjoint from the current set, so
  // ordering does not change the end state — but deferring the deletes means a
  // mid-write failure leaves the previously-installed tree intact rather than a
  // half-updated managed directory with the old artifacts already gone.
  await cleanupRemovedManagedEntries(ownership, paths.skillsDir, manifest, "skills", currentSkills)
  await cleanupRemovedManagedEntries(ownership, paths.agentsDir, manifest, "agents", currentAgents)
  await cleanupRemovedManagedEntries(
    ownership,
    path.join(paths.agentsDir, "prompts"),
    manifest,
    "agentPrompts",
    currentAgentPrompts,
  )
  await cleanupRemovedManagedEntries(ownership, paths.steeringDir, manifest, "steering", currentSteeringFiles)

  // Write MCP servers to mcp.json
  const mcpServers = rewriteMcpServerPaths(bundle.mcpServers, bundle.skillDirs, paths.skillsDir) ?? bundle.mcpServers
  if (Object.keys(mcpServers).length > 0) {
    const mcpPath = path.join(paths.settingsDir, "mcp.json")
    const backupPath = await backupFile(mcpPath)
    if (backupPath) {
      console.log(`Backed up existing mcp.json to ${backupPath}`)
    }

    // Merge with existing mcp.json if present. mcp.json is user-authored;
    // refuse to clobber it on a parse error.
    const existingConfig =
      (await readExistingJsonForMerge<Record<string, unknown>>(mcpPath)) ?? {}

    const existingServers =
      existingConfig.mcpServers && typeof existingConfig.mcpServers === "object"
        ? (existingConfig.mcpServers as Record<string, unknown>)
        : {}
    const merged = { ...existingConfig, mcpServers: { ...existingServers, ...mcpServers } }
    warnServersWithPotentialSecrets(mcpServers, mcpPath)
    await writeJsonSecure(mcpPath, merged)
  }

  if (pluginName) {
    await writeManagedInstallManifest(paths.managedDir, {
      version: 1,
      pluginName,
      groups: {
        skills: currentSkills,
        agents: currentAgents,
        agentPrompts: currentAgentPrompts,
        steering: currentSteeringFiles,
      },
    })
    await archiveLegacyInstallManifestIfOwned(paths.managedDir, pluginName)
    await cleanupKnownLegacyKiroArtifacts(paths, bundle)
  }
  await ownership?.finish()
}

function resolveKiroPaths(outputRoot: string, pluginName?: string) {
  const managedSegment = resolveManagedSegment(pluginName)
  const base = path.basename(outputRoot)
  // If already pointing at .kiro, write directly into it
  if (base === ".kiro") {
    return {
      kiroDir: outputRoot,
      managedDir: path.join(outputRoot, managedSegment),
      agentsDir: path.join(outputRoot, "agents"),
      skillsDir: path.join(outputRoot, "skills"),
      steeringDir: path.join(outputRoot, "steering"),
      settingsDir: path.join(outputRoot, "settings"),
    }
  }
  // Otherwise nest under .kiro
  const kiroDir = path.join(outputRoot, ".kiro")
  return {
    kiroDir,
    managedDir: path.join(kiroDir, managedSegment),
    agentsDir: path.join(kiroDir, "agents"),
    skillsDir: path.join(kiroDir, "skills"),
    steeringDir: path.join(kiroDir, "steering"),
    settingsDir: path.join(kiroDir, "settings"),
  }
}

async function cleanupKnownLegacyKiroArtifacts(
  paths: ReturnType<typeof resolveKiroPaths>,
  bundle: KiroBundle,
): Promise<void> {
  const legacyArtifacts = getLegacyKiroArtifacts(bundle)
  for (const skillName of legacyArtifacts.skills) {
    await moveLegacyArtifactToBackup(paths.managedDir, "skills", paths.skillsDir, skillName, "Kiro skill")
  }
  for (const agentName of legacyArtifacts.agents) {
    await moveLegacyArtifactToBackup(paths.managedDir, "agents", paths.agentsDir, `${agentName}.json`, "Kiro agent")
    await moveLegacyArtifactToBackup(
      paths.managedDir,
      "agents",
      path.join(paths.agentsDir, "prompts"),
      `${agentName}.md`,
      "Kiro agent prompt",
    )
  }
}

function validatePathSafe(name: string, label: string): void {
  if (name.includes("..") || name.includes("/") || name.includes("\\")) {
    throw new Error(`${label} name contains unsafe path characters: ${name}`)
  }
}
