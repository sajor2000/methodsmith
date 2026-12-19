import { describe, expect, test } from "bun:test"
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync } from "fs"
import path from "path"
import { load } from "js-yaml"

// .agents/skills/writing-methodsmith-skills is a contributor skill: it loads
// when someone works in this repository and is not part of the shipped plugin.
// It quotes limits that the plugin tests own, so this test fails when a limit
// changes and the skill's copy does not.

const root = process.cwd()
const skillDir = path.join(root, ".agents", "skills", "writing-methodsmith-skills")
const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), "utf8")
const constant = (file: string, name: string) => {
  const match = new RegExp(`const ${name} = ([\\d_]+)`).exec(read("tests", file))
  if (!match) throw new Error(`${name} not found in tests/${file}`)
  return Number(match[1].replace(/_/g, ""))
}
const grouped = (value: number) => value.toLocaleString("en-US")

describe("contributor skill: writing-methodsmith-skills", () => {
  const body = read(".agents", "skills", "writing-methodsmith-skills", "SKILL.md")

  test("has valid frontmatter and stays within the size it teaches", () => {
    const frontmatter = load(body.split(/^---$/m)[1]) as Record<string, string>
    expect(frontmatter.name).toBe("writing-methodsmith-skills")
    expect(frontmatter.description).toMatch(/^Applies .*\. Use when /)
    expect(frontmatter.description.length).toBeLessThan(constant("skill-best-practices.test.ts", "MAX_LISTED_DESCRIPTION_CHARS"))
    expect(Buffer.byteLength(body)).toBeLessThan(7000)
    expect(body).not.toContain("**Use when:**")
  })

  test("every reference it points at exists", () => {
    const pointers = [...body.matchAll(/`(references\/[a-z-]+\.md)`/g)].map((match) => match[1])
    expect(pointers.length).toBeGreaterThan(0)
    for (const pointer of pointers) expect(existsSync(path.join(skillDir, pointer)), pointer).toBe(true)
  })

  test("the limits it quotes match the tests that enforce them", () => {
    const registration = read(".agents", "skills", "writing-methodsmith-skills", "references", "new-skill.md")
    const best = "skill-best-practices.test.ts"
    const evals = "skill-creator-evals.test.ts"
    expect(registration).toContain(`${grouped(constant(best, "MAX_SKILL_BYTES"))} bytes`)
    expect(registration).toContain(`${constant(best, "MAX_BODY_LINES")} lines`)
    expect(registration).toContain(`under ${constant(best, "MAX_LISTED_DESCRIPTION_CHARS")} characters`)
    expect(registration).toContain(`${grouped(constant(best, "MAX_TOTAL_DESCRIPTION_CHARS"))} characters`)
    expect(registration).toContain(`${grouped(constant(best, "MAX_REFERENCE_BYTES"))} bytes`)
    expect(registration).toContain(`over ${constant(best, "TOC_REQUIRED_OVER_LINES")} lines`)
    expect(registration).toContain(`${constant(evals, "EVALS_PER_SKILL")} per skill, each with at least ${constant(evals, "MIN_EXPECTATIONS")} expectations`)
    expect(registration).toContain(`${constant(evals, "TRIGGER_QUERIES_PER_SKILL")} per skill`)
  })

  test("every test file and script it names exists", () => {
    const text = body + read(".agents", "skills", "writing-methodsmith-skills", "references", "new-skill.md")
    const named = new Set([...text.matchAll(/`((?:tests|scripts|src)\/[\w./-]+\.(?:ts|json))`/g)].map((match) => match[1]))
    expect(named.size).toBeGreaterThan(5)
    for (const file of named) expect(existsSync(path.join(root, file)), file).toBe(true)
  })

  test("Claude Code reads the same skills folder through a link", () => {
    const link = path.join(root, ".claude", "skills")
    expect(lstatSync(link).isSymbolicLink()).toBe(true)
    expect(readlinkSync(link)).toBe("../.agents/skills")
  })

  test("references sit one level down and none points at another reference", () => {
    for (const name of readdirSync(path.join(skillDir, "references"))) {
      const text = readFileSync(path.join(skillDir, "references", name), "utf8")
      expect(text, name).not.toMatch(/`references\/[a-z-]+\.md`/)
    }
  })
})
