import { describe, expect, test } from "bun:test"
import { existsSync, readFileSync, readdirSync } from "fs"
import path from "path"

/**
 * Matt Pocock invocation.md seam: user-only skills must keep
 * `disable-model-invocation: true` so agents cannot auto-fire side-effect
 * commands (setup, update, bug report, release notes, branch cleanup).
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
})
