---
name: method-citations
description: "Builds evidence-traceable citations from PubMed and Paperclip into a DOCX with editable Zotero fields. Use when adding or repairing citations in a Word manuscript."
argument-hint: "[path/to/manuscript.docx or citation request] [optional: --style vancouver|apa]"
---

# Manuscript Citations

## Skill Value

- **Problem it solves:** Manuscript citations can be bibliographically plausible but unsupported, or visually correct while being static text that cannot be updated in Word.
- **Output:** A source-traceable citation ledger and a DOCX whose in-text citations and bibliography remain editable through Zotero fields.
- **Ask only if:** The manuscript, target citation style, Zotero library, or field-bearing Word master is unavailable and the missing choice changes the deliverable.
- **Do not do:** Do not invent references, treat static superscripts as editable fields, write unsupported claims from abstracts as full-text findings, or silently mutate a Zotero library.

This skill separates evidence verification from Word field authoring: PubMed resolves PMID, DOI, and bibliographic metadata; Paperclip verifies full-text claim support when available; Zotero owns numbering, bibliography records, citation style, and live Word fields.

## Required inputs and authority

1. Preserve the original DOCX; edit only a new field-bearing master.
2. Separate manuscript claims or citation markers from source metadata.
3. Confirm the target style (numeric, author-date, footnote, or journal-specific).
4. Confirm Zotero library and Word/Zotero integration access; stop before claiming an editable deliverable if live fields cannot be created or verified.

Authority order:

1. Manuscript and author-approved claims define what needs citation.
2. PubMed MCP resolves structured biomedical metadata.
3. Paperclip full text verifies claim support.
4. Zotero fields own editable Word citations and the bibliography.
5. A formatted citation string is a display/check artifact, never a substitute for a live field.

## Zotero and Word prerequisites

Before inserting into an editable DOCX, confirm:

- Zotero Desktop is open, the target personal or group library is visible and synced, and the Word/LibreOffice plugin is enabled and can insert a test field.
- The requested citation style is installed and selected, and library permissions are known (modifying Zotero records or membership requires explicit approval).

Methodsmith never installs or authenticates Zotero or Word. Picker access alone cannot prove live fields without a Zotero Desktop refresh and structural field inspection.

## Evidence access

Before any literature lookup, read `references/evidence-access.md` (PubMed and Paperclip MCP tools, fallbacks, and evidence rules); never invent a citation, effect size, or guideline item.

- **Look up here:** the canonical PMID/DOI metadata for every reference and the passage in each source that supports (or fails to support) the manuscript claim it is attached to.

## Evidence workflow

### 1. Resolve candidate sources with PubMed MCP

**MCP egress (every mode):** send PubMed, Paperclip, and other MCP or web tools only search terms, MeSH terms, PMIDs, DOIs, and titles, never data values, identifiers, row text, or data files; an endpoint approval does not cover third-party services.

Use a connected PubMed MCP server rather than guessing or relying on static web strings (call by purpose using whichever server spelling is connected):

- Search (`pubmed_search_articles` or `search_articles`) from PICO terms (never manuscript data values).
- Partial reference to PMID (`pubmed_lookup_citation` or `lookup_article_by_citation`) for author/journal/year/page fragments.
- Metadata (`pubmed_fetch_articles` or `get_article_metadata`) for canonical title, authors, journal, year, and DOI; `pubmed_convert_ids` or `convert_article_ids` for missing PMCID/DOI.
- Full text (`pubmed_fetch_fulltext`, or `get_copyright_status` then `get_full_text_article` for open PMC) for claim passages; cite PubMed with DOI.
- `pubmed_format_citations` (default server only) for display checks only; Zotero applies deliverable citation style when inserting fields.

Record PMID, PMCID, DOI, title, authors, journal, year, query/lookup input, and `verified` or `unverified` ledger status. Without PubMed MCP, load the `method-pubmed` skill or an approved NCBI fallback and label provenance.

### 2. Verify claim support with Paperclip

When Paperclip MCP or the authenticated Paperclip CLI is available, use it for full-text verification:

1. Load the Paperclip instructions before issuing commands.
2. `search` the explicit `pmc` source with paper-level claim terms (population, exposure, outcome, design; never manuscript numbers or patient text), or `lookup` the resolved DOI/PMID/PMCID directly.
3. `cat`, `grep`, or `scan` the relevant paper text and capture line-pinned evidence URLs; use `ask-image` when the claim rests on a figure.
4. Label each claim's evidence at the level read: `abstract`, `full_text`, `figure`, `trial`, `regulatory`, or `documentation`. A claim whose source was only resolved (identifiers and metadata, nothing read) carries no evidence label and stays `unverified` in the ledger status.

Paperclip evidence strengthens source support; it does not replace PubMed identity resolution. If Paperclip is unavailable, read the PubMed abstract (or PMC full text through `pubmed_fetch_fulltext` or `get_full_text_article`), label the claim at that level, and do not write full-text-supported language for an `abstract`-level claim.

### 3. Create the citation ledger

Create a local ledger beside the manuscript package, for example `manuscript/citations/citation-ledger.json` or `analysis/citations/citation-ledger.json`. Use a top-level `records` array (alias: `citations`) for claim rows; optional top-level `literature` holds cached abstracts for snippet gates. Each record must include:

- stable key and manuscript location;
- claim text or claim summary;
- PMID and DOI when available;
- Zotero item key once resolved in the user's library;
- ledger status (`verified` or `unverified` metadata) and PubMed/Paperclip provenance (tool, query or identifier, date);
- evidence label (`abstract`, `full_text`, `figure`, `trial`, `regulatory`, or `documentation`), separate from the ledger status, present only when the source was read;
- requested citation style;
- support status: `supported`, `partially_supported`, `unsupported`, or `unverified`;
- author-review note for every unresolved or conflicting item.

Do not promote `partially_supported`, `unsupported`, or `unverified` records into a finished citation without author review.

### 4. Gate an existing bibliography for fabricated or mismatched references

When the manuscript already has a reference list, export it (or accept it) as BibTeX, RIS, a delimited file, or a plain numbered list, then run the bundled audit before trusting or reusing any entry:

```bash
SKILL_DIR="<absolute path of the directory containing this SKILL.md>";
python3 "$SKILL_DIR/scripts/verify_references.py" audit path/to/bibliography.bib --out qc/reference_audit.json
```

If `python3` is unavailable, probe `python` then `py`; otherwise spot-check identifiers via PubMed MCP and report `unverified`, never passed.

The script resolves DOIs (CrossRef then OpenAlex) and PMIDs (PubMed) into:

- `OK` — identifier resolves and claimed title, year, and first author match;
- `MISMATCH` — identifier resolves but a claimed field differs (resolved values are reported);
- `UNVERIFIED` — no identifier or lookup unavailable (keep unverified in the ledger, never OK);
- `FABRICATED` — identifier not found by consulted resolvers (legacy wire label, not proof of fabrication; exits 2 and blocks delivery).

Free-prose entries carry guessed titles/years, so only identifiers are compared and `identity_status` stays `unverified` until human comparison. Pass `--lookup-cache <file>` to cache lookups, `--offline` to classify from cache only, and `--strict` to also exit 2 on `MISMATCH`.

Merge `FABRICATED` and `MISMATCH` findings into the ledger before Zotero insertion and stop for author review. When an entry contains both DOI and PMID, both identifiers must resolve to the same work; conflicting records or an unresolvable paired identifier block insertion and must never be repaired by guesswork.

### 5. Gate abstract snippets against cached text

When a ledger record or exploratory `analysis/research-state.yaml` finding cites an abstract with a `snippet` quote, verify the quote appears in the cached abstract before delivery. This is offline: it does not call PubMed.

```bash
SKILL_DIR="<absolute path of the directory containing this SKILL.md>";
python3 "$SKILL_DIR/scripts/verify_references.py" audit-snippets --ledger manuscript/citations/citation-ledger.json --out qc/snippet_audit.json
python3 "$SKILL_DIR/scripts/verify_references.py" audit-snippets --research-state analysis/research-state.yaml
```

Statuses: `verified` and `verified_normalized` pass; `mismatch` fails (exit 2); `unchecked` means the PMID is missing from the literature cache or the abstract field is empty — add the abstract to the ledger `literature` array or to `research-state.yaml` `literature` before citing. Use `--strict` to also fail on `unchecked`.

For exploratory work, run the same command after updating findings; `/method-research-state` also validates snippets when its bundled validator runs.

## Editable Word workflow

Use the document-editing workflow available in the host environment for DOCX manipulation and render QA. The citation-specific rules are:

1. Copy the original DOCX to a new field-bearing master before edits.
   On macOS, Microsoft Word is sandboxed: opening or saving outside Word's container can trigger a **Grant File Access** dialog the agent cannot complete. Stage the field-bearing master inside Word's container (for example `~/Library/Containers/com.microsoft.Word/Data/tmp/methodsmith-citations-<run-id>/`), perform Word open/save and Zotero insert/refresh on that staged copy, copy the finished DOCX back to the intended field-bearing master path, then delete the staging folder. Keep the original manuscript and citation ledger outside the container; do not ask the user to approve Grant File Access.
2. Resolve each supported PMID/DOI to the corresponding Zotero item; deduplicate by DOI, PMID, and normalized title/year before insertion.
   Before insertion, compare DOI, PMID, title, year, first author, and venue to the candidate Zotero item. Stop if the Zotero item identity is ambiguous or if no exact, human-confirmed match is available; do not select a merely plausible item.
3. Insert citations through Zotero's Word integration so the in-text citation and bibliography are live Zotero fields. Let Zotero own numbering, bibliography ordering, and style.
4. Never type numeric superscripts, author-date strings, or a bibliography as the final citation representation. Those may appear only in a temporary review artifact or a flattened derivative explicitly labeled static.
5. Refresh Zotero fields and verify that every inserted citation has a field code, a Zotero item association, and a bibliography entry.
6. When the manuscript reports results, load the `method-numbers` skill, `render` the field-bearing master so each `{{num:<id>}}` becomes an `ADDIN CE_NUM` field beside the Zotero fields, and run its `check` on the result; a `FAIL` blocks delivery like a field audit failure.
7. Preserve the original document, field-bearing master, and ledger as separate artifacts. A PDF or flattened DOCX is a derivative, not the editable master.
8. Render the final DOCX and inspect every page. Run a structural field audit in addition to visual QA because rendering alone cannot prove that fields remain live.

## Audit output

Report:

- citation records resolved and unresolved;
- reference-integrity counts from the audit (`ok`, `mismatch`, `unverified`, `fabricated`) when a bibliography was gated;
- claims by evidence label (`abstract` versus `full_text`/`figure`) and ledger status;
- Zotero items inserted, deduplicated, or requiring author selection;
- field-bearing citations and bibliography count;
- static citation or field-loss findings;
- render and structural-audit status;
- remaining author decisions.

Use this handoff when another Methodsmith skill needs the ledger:

```text
__CE_CITATION_LEDGER__ path=<ledger-path> docx=<field-bearing-master> style=<style> supported=<n> unresolved=<n> fields_verified=<n>
```

## Failure handling

| Condition | Response |
|---|---|
| PubMed MCP unavailable | Load the `method-pubmed` skill or an approved NCBI fallback and label provenance; do not fabricate a PMID. |
| Audit script cannot run | Probe `python3`, `python`, `py`; if none is available, spot-check identifiers through PubMed MCP and report `unverified`, never `passed`. |
| Paperclip unavailable | Continue with PubMed abstract or open PMC full-text evidence only and label each claim at the level read. |
| Zotero item missing | Add an unresolved ledger record and ask the author to select or import the item; do not create a fake field. |
| Zotero setup unavailable | Stop the editable-master claim; offer a static review copy and ledger only, and state which Zotero/Word check remains pending. |
| Zotero item identity conflict | Do not insert; preserve DOI/PMID mismatches in the ledger and require author review or an exact item match. |
| Word integration unavailable | Stop the editable-master claim and deliver only a clearly labeled ledger or static review copy if requested. |
| macOS Word Grant File Access dialog | Stage the field-bearing DOCX under `~/Library/Containers/com.microsoft.Word/Data/` (unique temp subfolder), complete Word/Zotero work there, copy the result back to the deliverable path, and delete the staging folder; do not ask the user to click Grant File Access. |
| Citation style mismatch | Preserve the field-bearing master, record the mismatch, and resolve the style in Zotero before final refresh. |
| Render or field audit fails | Keep the source and master separate, fix the DOCX, and rerun both audits before delivery. |

## What this skill does not do

- It does not install or authenticate PubMed MCP, Paperclip, Zotero, Word, or a document connector automatically.
- It does not write to a Zotero library without an explicit user request and a reversible procedure.
- It does not treat Paperclip citation URLs, `pubmed_format_citations` output, or PubMed metadata strings as editable Word fields.
- It does not claim that a citation supports a manuscript statement when only metadata or an abstract was reviewed.

## Claim support and manuscript handoffs

Record identity status separately from support for each manuscript claim. The verifier's additive `identity_status`, `claim_support` and `access_level` fields distinguish metadata checks from evidence review. Its legacy `FABRICATED` wire label means identifier not found by consulted resolvers; it does not prove fabrication or search completeness. A real DOI may still support the wrong claim. Record the consulted passage/location, source version, access level (metadata-only, abstract-only or full-text), and supported/unsupported/unverified outcome in the citation ledger. Abstract-only access cannot verify full-text-dependent claims; never invent a quotation.

Load the `method-study` skill for one manuscript master and explicit source/export digests. Never flatten Zotero fields in the master. Quarto CSL rendering does not guarantee editable Zotero fields. Structural DOCX checks and actual Zotero Refresh are distinct; leave the application check pending when unavailable. Preserve external edits and reconcile them before regeneration.
