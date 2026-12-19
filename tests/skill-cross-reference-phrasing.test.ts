import { expect, test } from "bun:test"
import { promises as fs } from "fs"
import path from "path"

// Skills call other skills with one phrase: "load the `method-x` skill".
// "use", "run", "invoke" and "call" read as a shell command or a slash command
// on some harnesses. User-only skills are exempt: the model cannot load them,
// so skills tell the user to run them instead.

const skillsRoot = path.join(process.cwd(), "plugins", "methodsmith", "skills")

// Files where the phrase is quoted text, not an instruction to the agent.
const QUOTED_TEXT = [
  /\/references\/checklist-snippets\//, // table cells naming another skill's output
  /method-optimize\/references\/usage-guide\.md$/, // example user prompts
]

const WRONG_VERB = /\b(?:use|run|invoke|call)\s+the\s+`(method-[a-z0-9-]+)`\s+skill\b(?!\s+output)/gi

async function markdownFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await markdownFiles(full)))
    else if (entry.name.endsWith(".md")) out.push(full)
  }
  return out
}

test("skills call loadable skills with \"load the `method-x` skill\"", async () => {
  const loadable = new Set<string>()
  for (const entry of await fs.readdir(skillsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const raw = await fs.readFile(path.join(skillsRoot, entry.name, "SKILL.md"), "utf8").catch(() => null)
    if (raw === null) continue
    const frontmatter = raw.split(/^---$/m)[1] ?? ""
    if (!/^disable-model-invocation:\s*true\s*$/m.test(frontmatter)) loadable.add(entry.name)
  }
  expect(loadable.size).toBeGreaterThan(0)

  const offenders: string[] = []
  for (const file of (await markdownFiles(skillsRoot)).sort()) {
    const rel = path.relative(skillsRoot, file)
    if (QUOTED_TEXT.some((pattern) => pattern.test(file))) continue
    const lines = (await fs.readFile(file, "utf8")).split(/\r?\n/)
    lines.forEach((line, index) => {
      if (line.includes("<manual_override>")) return
      for (const match of line.matchAll(WRONG_VERB)) {
        if (loadable.has(match[1])) offenders.push(`${rel}:${index + 1}: ${match[0]}`)
      }
    })
  }
  expect(offenders).toEqual([])
})
