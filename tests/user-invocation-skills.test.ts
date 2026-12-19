import { describe, expect, test } from "bun:test"
import { existsSync, readFileSync, readdirSync } from "fs"
import path from "path"
import { hasCodexImplicitInvocationOptOut } from "../src/converters/claude-to-codex"

/**
 * Matt Pocock invocation.md seam: user-only skills must keep
 * `disable-model-invocation: true` so agents cannot auto-fire side-effect
 * commands (setup, update, bug report, release notes, branch cleanup).
 * Codex ignores that key, so each skill pairs it with
 * `policy.allow_implicit_invocation: false` in `agents/openai.yaml`: a skill
 * is user-only in both harnesses or neither.
 *
 * Add a skill here only when humans alone should invoke it.
 */
const USER_ONLY_SKILLS = [
  "method-setup",
  "method-update",
  "method-clean-branches",
  "method-release-notes",
  "method-report-bug",
] as const

const skillsRoot = path.join(process.cwd(), "plugins", "methodsmith", "skills")

function frontmatter(skill: string): string {
  const skillPath = path.join(skillsRoot, skill, "SKILL.md")
  expect(existsSync(skillPath)).toBe(true)
  const text = readFileSync(skillPath, "utf8")
  const match = text.match(/^---\n([\s\S]*?)\n---/)
  expect(match).toBeTruthy()
  return match![1]
}

describe("user-only skill invocation audit", () => {
  test("registry skills exist and set disable-model-invocation", () => {
    for (const skill of USER_ONLY_SKILLS) {
      const fm = frontmatter(skill)
      expect(fm).toContain("disable-model-invocation: true")
    }
  })

  test("no unexpected skill drops the flag while still listed as user-only", () => {
    const dirs = readdirSync(skillsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name.startsWith("method-"))
      .map((d) => d.name)
    for (const skill of USER_ONLY_SKILLS) {
      expect(dirs).toContain(skill)
    }
  })

  test("registry skills opt out of Codex implicit invocation", () => {
    for (const skill of USER_ONLY_SKILLS) {
      expect({ skill, optOut: hasCodexImplicitInvocationOptOut(path.join(skillsRoot, skill)) }).toEqual({
        skill,
        optOut: true,
      })
    }
  })

  test("only user-only skills carry the Codex opt-out", () => {
    const codexOptOutSkills = readdirSync(skillsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && hasCodexImplicitInvocationOptOut(path.join(skillsRoot, d.name)))
      .map((d) => d.name)
      .sort()
    expect(codexOptOutSkills).toEqual([...USER_ONLY_SKILLS].sort())
    for (const skill of codexOptOutSkills) {
      expect(frontmatter(skill)).toContain("disable-model-invocation: true")
    }
  })

  test("every skill that sets disable-model-invocation is in the registry", () => {
    const flagged = readdirSync(skillsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(path.join(skillsRoot, d.name, "SKILL.md")))
      .filter((d) => frontmatter(d.name).includes("disable-model-invocation: true"))
      .map((d) => d.name)
      .sort()
    expect(flagged).toEqual([...USER_ONLY_SKILLS].sort())
  })
})
