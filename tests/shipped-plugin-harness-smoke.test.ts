import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { promises as fs } from "node:fs"
import os from "node:os"
import path from "node:path"

// Seam: the shipped plugin converted by the real CLI for every harness. Each
// target is written into a temp directory (never a real agent home) and the
// output is checked for the properties a harness needs to load and run a skill:
// every skill and agent present, valid frontmatter, resolvable bundled files,
// and scripts that stay executable.

const root = process.cwd()
const pluginDir = path.join(root, "plugins/methodsmith")
const skillsDir = path.join(pluginDir, "skills")
const agentsDir = path.join(pluginDir, "agents")
const MAX_DESCRIPTION = 1024

type Layout = {
  name: string
  args: (out: string) => string[]
  skills: (out: string) => string
  agents: (out: string) => string
  agentExt: string
}

const layouts: Layout[] = [
  {
    name: "opencode",
    args: (out) => ["--to", "opencode", "--output", out],
    skills: (out) => path.join(out, "skills"),
    agents: (out) => path.join(out, "agents"),
    agentExt: ".md",
  },
  {
    name: "codex",
    args: (out) => ["--to", "codex", "--codex-home", out, "--include-skills"],
    skills: (out) => path.join(out, "skills", "methodsmith"),
    agents: (out) => path.join(out, "agents", "methodsmith"),
    agentExt: ".toml",
  },
  {
    name: "pi",
    args: (out) => ["--to", "pi", "--pi-home", out],
    skills: (out) => path.join(out, ".pi", "skills"),
    agents: (out) => path.join(out, ".pi", "agents"),
    agentExt: ".md",
  },
  {
    name: "gemini",
    args: (out) => ["--to", "gemini", "--output", out],
    skills: (out) => path.join(out, ".gemini", "skills"),
    agents: (out) => path.join(out, ".gemini", "agents"),
    agentExt: ".md",
  },
  {
    name: "kiro",
    args: (out) => ["--to", "kiro", "--output", out],
    skills: (out) => path.join(out, ".kiro", "skills"),
    agents: (out) => path.join(out, ".kiro", "agents"),
    agentExt: ".json",
  },
]

let tmp = ""
const outputs = new Map<string, string>()
let sourceSkills: string[] = []
let sourceAgentCount = 0

async function exists(p: string) {
  return fs.access(p).then(() => true, () => false)
}

function frontmatter(text: string): Record<string, string> | null {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!match) return null
  const fields: Record<string, string> = {}
  for (const line of match[1].split("\n")) {
    const field = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (field) fields[field[1]] = field[2].trim().replace(/^"(.*)"$/, "$1")
  }
  return fields
}

function referencedFiles(markdown: string): string[] {
  const found = new Set<string>()
  for (const match of markdown.matchAll(/`((?:references|scripts|assets)\/[A-Za-z0-9_./-]+)`/g)) {
    if (!/[<>*]/.test(match[1])) found.add(match[1])
  }
  return [...found]
}

beforeAll(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), "harness-smoke-"))
  sourceSkills = (await fs.readdir(skillsDir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith("."))
    .sort()
  sourceAgentCount = (await fs.readdir(agentsDir, { recursive: true })).filter((f) => String(f).endsWith(".md")).length
  await Promise.all(
    layouts.map(async (layout) => {
      const out = path.join(tmp, layout.name)
      const proc = Bun.spawn(["bun", "run", "src/index.ts", "convert", pluginDir, ...layout.args(out)], {
        cwd: root,
        stdout: "pipe",
        stderr: "pipe",
      })
      const [stderr, code] = await Promise.all([new Response(proc.stderr).text(), proc.exited])
      if (code !== 0) throw new Error(`convert --to ${layout.name} failed: ${stderr}`)
      outputs.set(layout.name, out)
    }),
  )
}, 120_000)

afterAll(async () => {
  if (tmp) await fs.rm(tmp, { recursive: true, force: true })
})

describe("shipped plugin converts cleanly for every harness", () => {
  test("the source plugin has skills and agents to convert", () => {
    expect(sourceSkills.length).toBeGreaterThan(50)
    expect(sourceAgentCount).toBeGreaterThan(40)
  })

  for (const layout of layouts) {
    describe(layout.name, () => {
      test("every skill is present with a matching name and a loadable description", async () => {
        const base = layout.skills(outputs.get(layout.name)!)
        const problems: string[] = []
        for (const skill of sourceSkills) {
          const file = path.join(base, skill, "SKILL.md")
          if (!(await exists(file))) {
            problems.push(`${skill}: SKILL.md missing`)
            continue
          }
          const fields = frontmatter(await fs.readFile(file, "utf8"))
          if (!fields) problems.push(`${skill}: no frontmatter`)
          else {
            if (fields.name !== skill) problems.push(`${skill}: name is "${fields.name}"`)
            // Agent Skills name rule enforced by OpenCode, Codex, Pi, Gemini, and Kiro loaders.
            if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(skill) || skill.length > 64) problems.push(`${skill}: invalid skill name`)
            if (!fields.description) problems.push(`${skill}: no description`)
            else if (fields.description.length > MAX_DESCRIPTION) problems.push(`${skill}: description too long`)
          }
        }
        expect(problems).toEqual([])
      })

      test("every bundled file a skill points to is shipped with it", async () => {
        const base = layout.skills(outputs.get(layout.name)!)
        const problems: string[] = []
        for (const skill of sourceSkills) {
          const text = await fs.readFile(path.join(base, skill, "SKILL.md"), "utf8")
          for (const ref of referencedFiles(text)) {
            if (!(await exists(path.join(base, skill, ref)))) problems.push(`${skill}: ${ref}`)
          }
        }
        expect(problems).toEqual([])
      })

      test("skill scripts keep their executable bit", async () => {
        const base = layout.skills(outputs.get(layout.name)!)
        const problems: string[] = []
        for (const skill of sourceSkills) {
          const scripts = path.join(skillsDir, skill, "scripts")
          if (!(await exists(scripts))) continue
          for (const name of await fs.readdir(scripts)) {
            const source = await fs.stat(path.join(scripts, name))
            if (!source.isFile() || (source.mode & 0o111) === 0) continue
            const converted = await fs.stat(path.join(base, skill, "scripts", name))
            if ((converted.mode & 0o100) === 0) problems.push(`${skill}/scripts/${name}`)
          }
        }
        expect(problems).toEqual([])
      })

      test("every agent is converted", async () => {
        const files = (await fs.readdir(layout.agents(outputs.get(layout.name)!))).filter((f) => f.endsWith(layout.agentExt))
        expect(files.length).toBe(sourceAgentCount)
      })
    })
  }

  test("Kiro agent configs are valid JSON", async () => {
    const dir = layouts.find((l) => l.name === "kiro")!.agents(outputs.get("kiro")!)
    for (const file of (await fs.readdir(dir)).filter((f) => f.endsWith(".json"))) {
      expect(() => JSON.parse(readSync(path.join(dir, file)))).not.toThrow()
    }
  })

  test("OpenCode config is valid JSON", async () => {
    const config = path.join(outputs.get("opencode")!, "opencode.json")
    expect(() => JSON.parse(readSync(config))).not.toThrow()
  })
})

function readSync(file: string): string {
  return require("node:fs").readFileSync(file, "utf8")
}
