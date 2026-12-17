# Gap analysis: Methodsmith vs OpenScientist

Date: 2026-12-14

This document compares [methodsmith](https://github.com/sajor2000/methodsmith) (Claude Code / Codex plugin: human-in-the-loop methods workflows) with [OpenScientist](https://github.com/openscientist-io/openscientist) (Apache 2.0 autonomous discovery web application). OpenScientist was studied from a read-only clone at `openscientist-readonly/` in this workspace.

**Attribution:** Concepts such as structured hypothesis/findings state, citation snippet checks against stored abstracts, and explicit stopping criteria for iterative discovery are adapted from OpenScientist's design. No OpenScientist source code was copied into methodsmith; implementations here are original and fit methodsmith's file-based, scientist-led model.

## Executive summary

| Dimension | OpenScientist strength | Methodsmith strength |
|-----------|------------------------|----------------------|
| Deployment | Full Docker stack, web UI, job containers | Lightweight plugin; works in the user's repo and IDE |
| Autonomy | Multi-iteration discovery loop with budgets and interrupts | Explicit human approvals (SAP, signoff, grill) |
| Confirmatory stats | Generic data-science skill | Deep SAP/sprint/review/checklist/numbers traceability |
| Exploratory science | DB-backed knowledge graph + MCP tools per job | Was thin before `method-research-state` (this PR) |
| Evaluation | Extensive pytest + testcontainers | Behavioral evals + `bun test` for validators |
| Packaging | `uv run openscientist` wizard | Multi-target converter CLI + three marketplaces |

Highest-value ports for methodsmith (without becoming OpenScientist): **structured research state on disk**, **abstract-snippet citation integrity**, and **workflow skills for hypothesis iteration and stopping**—implemented in this PR as `method-research-state` plus workflow hooks.

## OpenScientist architecture (reference)

From `openscientist-readonly/AGENTS.md` and `src/openscientist/`:

- **Agent harnesses** (`src/openscientist/agent/`): Claude Code, Codex, OMP behind `AbstractAgent`.
- **Orchestrator** (`src/openscientist/orchestrator/discovery.py`, `iteration.py`, `report.py`): async discovery loop—setup, iterations, report generation, early finish on budget/cancel (`_FinishEarlyError`).
- **Knowledge state** (`src/openscientist/knowledge_state.py`): hypotheses, findings, literature cache, analysis log, iteration summaries; persisted per job in PostgreSQL.
- **Job tools MCP** (`src/openscientist_tools/`): `search_pubmed`, `update_knowledge_state`, `add_hypothesis`, code execution, Phenix, documents—run inside isolated job containers.
- **Provenance** (`src/openscientist/orchestrator/provenance.py`): stamps commit, container, harness CLI versions on each job.
- **Transcript** (`src/openscientist/transcript/`): normalized transcript schema across harnesses.
- **Skills** (`skills/workflow/`, `skills/domain/`): workflow skills (hypothesis generation, stopping criteria, result interpretation) plus domain packs (genomics, metabolomics, structural biology).
- **PubMed mirror** (`src/openscientist/pubmed_mirror/`): optional air-gapped corpus.
- **Web app** (`src/openscientist/webapp_components/`): NiceGUI jobs UI, spend metering, sharing, skill catalog.

## Methodsmith architecture (reference)

From `plugins/methodsmith/` and repo `AGENTS.md`:

- **~70 `method-*` skills** + **53 `method-*` agents**: slash-command skills with self-contained `references/` and validators under `scripts/`.
- **Lifecycle** (`skills/method-workflow/`): project-type detection, lifecycle paths, read-only next-step guidance.
- **Confirmatory pipeline**: `method-plan` / SAP, `method-sap-workbook`, `method-data-qa`, `method-sprint` (`analysis/sprint-log.yaml`), `method-work`, `method-review`, `method-numbers`, `method-signoff`.
- **Evidence**: `method-pubmed`, `method-evidence-map`, `method-extract`, `method-citations` (`scripts/verify_references.py` for identifier integrity).
- **Compounding** (`method-compound`, `references/schema.yaml`): durable learnings in `docs/solutions/`.
- **Safety**: PHI boundaries (`method-setup`, CLIF skills), human signoff, real-data gates, SAP traceability.
- **Converter CLI** (`src/`): ships the same plugin to Claude, Cursor, Codex, OpenCode, etc.

## Gaps: what OpenScientist does that methodsmith lacked or did worse

### 1. Structured in-run knowledge graph (high impact)

**OpenScientist:** `KnowledgeState` tracks hypotheses (`H001`), findings (`F001`), literature rows with full abstracts, and an append-only `analysis_log` (`knowledge_state.py`; tools in `openscientist_tools/knowledge.py`).

**Methodsmith before:** Strong artifacts for **confirmatory** work (SAP, sprint log, signoff ledger, evidence map files) but no single schema for **exploratory** hypothesis-test loops analogous to OpenScientist's job state.

**Mitigation (this PR):** `method-research-state` with `analysis/research-state.yaml`, validator `validate_research_state.py`, and workflow detection.

### 2. Citation snippet verification against cached abstracts (medium-high impact)

**OpenScientist:** `validate_citation()` marks snippets as `verified`, `verified_normalized`, `mismatch`, or `unchecked` against literature stored in the job (`knowledge_state.py` lines 106-141).

**Methodsmith before:** `method-citations` `verify_references.py` checks DOI/PMID identity and bibliographic metadata (FABRICATED/MISMATCH) but not whether a **quoted snippet** appears in a cached abstract.

**Mitigation (this PR):** Snippet validation in `validate_research_state.py` for finding-level citations that reference `literature[].pmid` entries in the same file.

### 3. Explicit workflow skills for discovery iteration (medium impact)

**OpenScientist:** `skills/workflow/stopping-criteria/SKILL.md`, `hypothesis-generation/SKILL.md`, `result-interpretation/SKILL.md`, `prioritization/SKILL.md`.

**Methodsmith before:** `method-grill`, `method-ideate`, `method-brainstorm` cover upfront framing; no dedicated guidance for "are we done exploring?" or hypothesis status lifecycle during data-driven loops.

**Mitigation (this PR):** `references/stopping-criteria.md` and `references/hypothesis-workflow.md` under `method-research-state` (original prose, same concepts).

### 4. Autonomous orchestration and tooling runtime (intentional gap)

**OpenScientist:** Container-per-job, `exec_broker`, LLM proxy with metering, scientist feedback waits (`iteration.py` `FEEDBACK_TIMEOUT_SECONDS`).

**Methodsmith:** By design the scientist runs skills in their IDE; no long-running server. **Recommendation (follow-up):** Optional future "iteration journal" skill that reads git + research-state, not a hosted orchestrator.

### 5. Unified transcript schema across harnesses (low-medium for methodsmith)

**OpenScientist:** `src/openscientist/transcript/`.

**Methodsmith:** Converter targets differ; review artifacts land in `/tmp/methodsmith/` and PRs. **Follow-up:** document a minimal JSONL transcript convention for `method-review` exports if cross-harness analytics matter.

### 6. Runtime version provenance on every run (medium for reproducibility)

**OpenScientist:** `get_version_metadata()` stamps commit, image, harness versions (`provenance.py`).

**Methodsmith:** Sprint log records `commit_open` / `commit_close`; submission package manifest. **Follow-up:** extend `method-setup` or sprint open to append plugin/cli version from `bunx methodsmith --version` into `.methodsmith/config.local.yaml` or sprint entry metadata.

### 7. Skill ingestion API and web catalog (low for plugin users)

**OpenScientist:** DB-backed skills, scheduler (`test_skill_ingestion.py`, web skills pages).

**Methodsmith:** Skills ship in-repo; personal skills live in user skill dirs (`plugins/methodsmith/AGENTS.md`). No gap for core users.

### 8. Domain science packs (selective gap)

**OpenScientist:** `skills/domain/genomics`, `metabolomics`, `structural_biology`, Berkeley lakehouse integrations.

**Methodsmith:** Rich clinical/OMOP/CLIF/omics-qc/meta-analysis coverage. OpenScientist's **structural biology / Phenix** depth exceeds methodsmith; port only if user demand appears (methodsmith already has specialized clinical agents).

### 9. Air-gapped PubMed mirror (niche)

**OpenScientist:** `pubmed_mirror/` for offline jobs.

**Methodsmith:** `method-pubmed` uses E-utilities; offline users need pre-downloaded corpora. **Follow-up:** document offline literature workflow in `docs/setup.md`, not a mirror service.

### 10. Automated report PDF/HTML pipeline (different product shape)

**OpenScientist:** `src/openscientist/report/`.

**Methodsmith:** `method-write`, `method-submission-package`, Quarto template—scientist-driven. Not a gap if human authorship is required.

## What methodsmith does better (do not regress)

1. **Pre-specified analysis and estimands:** ICH E9(R1)-aware planning, SAP workbook, prereg skills—deeper than OpenScientist's generic `data-science` skill.
2. **Multi-reviewer agent mesh:** 53 specialist `method-*` reviewers vs single autonomous agent loop.
3. **Reporting standards:** 49 EQUATOR-encoded checklists with registry tests (`guideline-registry.yaml`, `tests/newest-guideline-version.test.ts`).
4. **PHI / sensitive-data guardrails:** CLIF boundary, small-cell suppression in review skills—critical for clinical repos.
5. **Sprint scope control:** `sprint-log.yaml` + audit reviewer dispatch—prevents scope creep during confirmatory analysis.
6. **Number registry:** `method-numbers` fail-closed trace from manuscript to code—beyond OpenScientist's finding text.
7. **Cross-IDE packaging:** `src/converters/` and release-please parity across marketplaces.
8. **Behavioral evals:** `evals/methodsmith/` for skill behavior without PHI in CI.
9. **Human decision boundaries:** Grill, signoff, prereg validator—aligned with regulated research norms.
10. **Compound learnings:** Cross-study `docs/solutions/` schema—OpenScientist stores per-job state, not institutional method memory.

## Ranked recommendations

| Rank | Change | Impact | Effort | Status |
|------|--------|--------|--------|--------|
| 1 | Project-local research state YAML + validator (hypotheses, findings, literature, analysis log) | High | Medium | **Done** (`method-research-state`) |
| 2 | Abstract-snippet citation checks on findings | Medium-high | Low | **Done** (in validator) |
| 3 | Stopping criteria + hypothesis workflow references for exploratory studies | Medium | Low | **Done** |
| 4 | `method-workflow` detection for `analysis/research-state.yaml` | Medium | Low | **Done** |
| 5 | Plugin/runtime version stamp at sprint open or setup | Medium | Medium | Follow-up |
| 6 | Extend `method-citations` with optional snippet audit mode | Medium | Medium | Follow-up |
| 7 | Minimal review transcript JSONL convention | Low-medium | Medium | Follow-up |
| 8 | Offline PubMed workflow documentation | Low | Low | Follow-up |
| 9 | Optional domain pack (e.g. structural biology) | Low | High | Defer |
| 10 | Hosted discovery orchestrator | N/A | Very high | **Out of scope** (conflicts with human-led design) |

## Files touched in this PR (implementation)

- `docs/gap-analysis-openscientist.md` (this file)
- `plugins/methodsmith/skills/method-research-state/` (new skill)
- `plugins/methodsmith/skills/method-workflow/references/state-detection.md`
- `plugins/methodsmith/skills/method-workflow/references/lifecycle-paths.md`
- `plugins/methodsmith/README.md` (inventory + table row)
- `tests/research-state.test.ts`
- `evals/methodsmith/skill-creator/method-research-state/evals.json`
- Displayed skill counts (71 -> 72) where enforced by `tests/displayed-counts.test.ts`

## Follow-ups landed in this PR

1. `method-citations`: `audit-snippets` on ledger / research-state (plus presubmit / submission-package gates).
2. `method-setup` + `method-update`: `stack_profile.methodsmith_version` in config template; stamp script at update time for sprint open provenance.
3. `docs/setup.md`: exploratory vs confirmatory paths linking `method-research-state` vs `method-sprint`.

## Related: Matt Pocock skills (mattpocock/skills)

The same initiative compared methodsmith to [mattpocock/skills](https://github.com/mattpocock/skills) (MIT). Engineering patterns—**TDD seams**, **plan testing seams**, and **Spec vs Standards review axes**—were integrated into `method-work`, `method-plan`, and `method-review`. Full adoption/skip rationale: [`docs/gap-analysis-matt-pocock-skills.md`](gap-analysis-matt-pocock-skills.md).