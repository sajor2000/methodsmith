import { describe, expect, test } from "bun:test"
import { existsSync, readFileSync, readdirSync } from "fs"
import path from "path"

/**
 * Some harnesses (Codex) fork the parent conversation into a sub-agent by
 * default. A fork inherits the context the sub-agent was meant to escape, so
 * the file that owns each dispatch instruction must ask for a fresh context.
 *
 * DISPATCH_SITES maps each dispatching skill to the files that own its dispatch
 * instructions. Add a file here when a skill gains a new dispatch site.
 */
const DISPATCH_SITES: Record<string, string[]> = {
  "method-brainstorm": ["SKILL.md"],
  "method-compound": ["SKILL.md"],
  "method-compound-refresh": ["references/subagent-strategy.md"],
  "method-debug": ["SKILL.md"],
  "method-doc-review": ["SKILL.md"],
  "method-grill": ["SKILL.md"],
  "method-ideate": ["SKILL.md"],
  "method-optimize": ["SKILL.md", "references/codex-dispatch.md", "references/loop-details.md"],
  "method-plan": ["references/deepening-workflow.md", "references/phase1-context-gathering.md"],
  "method-resolve-feedback": ["references/full-mode-implement.md", "references/targeted-mode.md"],
  "method-review": [
    "references/dispatch-reviewers.md",
    "references/merge-findings.md",
    "references/post-review.md",
  ],
  "method-sessions": ["SKILL.md"],
  "method-sprint": ["SKILL.md"],
  "method-work": ["references/subagent-execution.md"],
}

/**
 * Skills whose text matches DISPATCH_HINT without dispatching anything: they
 * name an agent that another skill, or the user, runs.
 */
const MENTION_ONLY = ["method-checklist", "method-clif", "method-workflow"]

const skillsRoot = path.join(process.cwd(), "plugins", "methodsmith", "skills")
// The fresh-context ask and "fork" on one line, so an unrelated use of the
// phrase "fresh context" does not satisfy the rule.
const FRESH_NOT_FORK = /fresh context[^\n]*\bfork\b/i
const DISPATCH_HINT =
  /spawn_agent|sub-?agents? primitive|\bSpawns? (a |parallel |a single )?[`a-z-]* ?(sub-?)?agents?\b|[Dd]ispatch(es)? [^.\n]{0,60}(sub-?agents?|`method-[a-z-]+`)|Launch the selected agents/

function markdownFiles(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...markdownFiles(full))
    else if (entry.name.endsWith(".md")) files.push(full)
  }
  return files
}

describe("sub-agent dispatch asks for a fresh context", () => {
  test("every registered dispatch site says fresh context, not a fork", () => {
    const missing: string[] = []
    for (const [skill, files] of Object.entries(DISPATCH_SITES)) {
      for (const file of files) {
        const full = path.join(skillsRoot, skill, file)
        if (!existsSync(full) || !FRESH_NOT_FORK.test(readFileSync(full, "utf8"))) {
          missing.push(`${skill}/${file}`)
        }
      }
    }
    expect(missing).toEqual([])
  })

  test("every skill with dispatch wording is registered or listed as mention-only", () => {
    const detected = readdirSync(skillsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .filter((entry) =>
        markdownFiles(path.join(skillsRoot, entry.name)).some((file) =>
          DISPATCH_HINT.test(readFileSync(file, "utf8")),
        ),
      )
      .map((entry) => entry.name)
    const known = new Set([...Object.keys(DISPATCH_SITES), ...MENTION_ONLY])
    expect(detected.filter((skill) => !known.has(skill))).toEqual([])
    expect(MENTION_ONLY.filter((skill) => skill in DISPATCH_SITES)).toEqual([])
  })
})
