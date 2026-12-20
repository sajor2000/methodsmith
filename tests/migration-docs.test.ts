import { describe, expect, test } from "bun:test"
import { readFileSync } from "fs"
import path from "path"
import { renamedCommandsTable } from "../scripts/rebrand/rename"

const repoRoot = path.join(import.meta.dir, "..")
const read = (relativePath: string) => readFileSync(path.join(repoRoot, relativePath), "utf8")
const docs = ["README.md", "plugins/methodsmith/README.md", "docs/setup.md"]
// The root and plugin READMEs link to the migration guide instead of repeating it.
const migrationDocs = ["docs/setup.md"]
const TAGLINE =
  "Rigorous methods for statistics, machine learning, and meta-analysis, from question to paper. Every study compounds."

describe("Methodsmith docs", () => {
  test("the README hero names Methodsmith and carries the tagline", () => {
    const readme = read("README.md")
    expect(readme.split("\n")[0]).toBe("# Methodsmith")
    expect(readme).toContain(TAGLINE)
    expect(read("plugins/methodsmith/README.md").split("\n")[0]).toBe("# Methodsmith")
  })

  test("README scopes behavioral evidence and competitive claims", () => {
    const readme = read("README.md")
    expect(readme).toContain("What has been tested")
    expect(readme).toMatch(/earlier\s+candidate in PR #173/)
    expect(readme).toContain("it does not execute model")
    expect(readme).toContain("Not stated in reviewed README")
    expect(readme).toContain("does not establish that the project lacks it")
    expect(readme).toContain("raw.githubusercontent.com")
    expect(readme.replace(/\s+/g, " ")).toContain(
      "None of these checks establishes a general accuracy rate or clinical validity",
    )
  })

  for (const doc of migrationDocs) {
    test(`${doc} has the pre-5.0 upgrade guide and the full renamed-command table`, () => {
      const text = read(doc)
      expect(text).toMatch(/^#{2,3} Upgrading from before Methodsmith 5\.0$/m)
      expect(text).toContain("detect-pre-rename-install.sh")
      const retiredProductSlug = ["ce-", "datascience"].join("")
      expect(text.toLowerCase()).not.toContain(retiredProductSlug)
      expect(text).toContain(renamedCommandsTable())
    })
  }

  for (const doc of docs) {
    test(`${doc} credits Every's Compound Engineering`, () => {
      expect(read(doc)).toMatch(/Compound Engineering[\s\S]{0,200}Every|Every[\s\S]{0,200}Compound Engineering/)
    })
  }

  const brandingSurfaces = [
    "README.md",
    "plugins/methodsmith/README.md",
    "website/src/pages/index.js",
    "docs/setup.md",
  ]

  for (const surface of brandingSurfaces) {
    test(`${surface} does not mention the retired pre-5.0 product slug`, () => {
      const retiredProductSlug = ["ce-", "datascience"].join("")
      expect(read(surface).toLowerCase()).not.toContain(retiredProductSlug)
    })
  }
})
