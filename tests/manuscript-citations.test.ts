import { describe, expect, test } from "bun:test"
import { promises as fs } from "fs"
import path from "path"

const repoRoot = path.join(import.meta.dir, "..")
const skillPath = path.join(repoRoot, "plugins", "methodsmith", "skills", "method-citations", "SKILL.md")

describe("manuscript citation workflow", () => {
  test("requires evidence provenance and editable Zotero-owned Word fields", async () => {
    const skill = await fs.readFile(skillPath, "utf8")

    for (const required of [
      "pubmed_search_articles",
      "search_articles",
      "pubmed_lookup_citation",
      "lookup_article_by_citation",
      "pubmed_fetch_articles",
      "get_article_metadata",
      "pubmed_format_citations",
      "get_full_text_article",
      "Paperclip",
      "citation ledger",
      "Zotero's Word integration",
      "field-bearing master",
      "static superscripts",
      "__CE_CITATION_LEDGER__",
      "Zotero and Word prerequisites",
      "Zotero Desktop",
      "Zotero item identity",
      "both identifiers must resolve",
    ]) {
      expect(skill).toContain(required)
    }
  })

  test("does not allow citation strings to masquerade as editable fields", async () => {
    const skill = await fs.readFile(skillPath, "utf8")
    expect(skill).toContain("A formatted citation string is a display/check artifact, never a substitute for a live field.")
    expect(skill).toContain("do not create a fake field")
    expect(skill).toContain("Stop the editable-master claim")
  })

  test("README and setup docs explain Zotero prerequisites and fallback", async () => {
    const root = path.join(repoRoot)
    const readme = await fs.readFile(path.join(root, "README.md"), "utf8")
    const pluginReadme = await fs.readFile(path.join(root, "plugins", "methodsmith", "README.md"), "utf8")
    const setup = await fs.readFile(path.join(root, "docs", "setup.md"), "utf8")

    expect(readme).toContain("Zotero setup for editable Word citations")
    expect(readme).toContain("Zotero Desktop")
    expect(pluginReadme).toContain("Zotero setup for editable Word citations")
    expect(pluginReadme).toContain("Zotero Desktop")
    expect(setup).toContain("Zotero setup for editable Word citations")
    expect(setup).toContain("Zotero Desktop")
    expect(setup).toContain("clearly labeled static review copy")
  })
})
