---
name: method-research-state
description: "Tracks exploratory state in analysis/research-state.yaml. Use when piloting before SAP lock or outside sprint scope."
argument-hint: "[optional: validate | init]"
---

# Research state (exploratory)

> **Script paths are anchored on `SKILL_DIR`.** Run commands from the user's project root so `--project-root .` resolves correctly.

## Skill Value

- **Problem it solves:** Exploratory work scatters hypotheses, literature, and provisional results across chat and ad hoc notes, with no machine-checkable link between a finding and the abstract it cites.
- **Use when:** The study is hypothesis-generating or iterative (omics exploration, pilot analyses, discovery phase) and confirmatory `method-sprint` scope is not yet appropriate.
- **Output:** `analysis/research-state.yaml` (created or updated) plus `analysis/research-state-validation-report.md` from the validator.
- **Ask only if:** The research question or iteration budget is unknown and cannot be read from repo artifacts.
- **Do not do:** Do not treat findings as confirmatory SAP outputs, do not lock estimands here, and do not sign off scientific conclusions without human judgment.
- **Interaction:** Check repo evidence first. Ask one decision-changing question at a time; use the blocking question UI when available.

This skill complements—not replaces—`method-sprint`, `method-plan`, and `method-evidence-map`. Confirmatory analysis still flows through SAP, sprint logs, and `method-numbers`.

## When to prefer other skills

| Situation | Skill |
|-----------|--------|
| Locked SAP and bounded analysis scope | `method-sprint` |
| One-shot literature map for SAP background | `method-evidence-map` |
| Upfront idea ranking | `method-ideate` |
| Stress-test before planning | `method-grill` |

## Workflow

### 1. Initialize or load state

Default path: `analysis/research-state.yaml`. See `references/research-state-schema.yaml` for fields.

If the file is missing and the user asked to start exploratory work, create it with:

- `config.research_question` from chat or `analysis/research-question.yaml`
- `config.max_iterations` (ask if absent; default 10 with a warning in the validation report)
- empty `hypotheses`, `findings`, `literature`, `analysis_log`
- `iteration: 1`

### 2. Literature cache (required before snippet citations)

When PubMed (or Paperclip) returns abstracts for this project, append rows under `literature` with `pmid`, `title`, `abstract`, `search_query`, and `retrieved_at` (ISO 8601). Read `references/evidence-access.md` before any lookup; never invent PMIDs or quotes.

Finding citations must reference PMIDs present in `literature` for snippet validation to pass.

### 3. Hypothesis loop

Follow `references/hypothesis-workflow.md` for propose -> test -> update status (`pending`, `testing`, `supported`, `rejected`). Record each test in `analysis_log` with action names and pointers to scripts or notebooks (paths only, not PHI). Never put subject identifiers, row text, or free-text clinical notes in `analysis_log`, `findings.evidence`, or `config`.

Before starting another exploration iteration, read `references/stopping-criteria.md` and state whether hard or soft stop conditions apply. The human decides to stop; the skill documents the rationale in `analysis_log` or `iteration_summaries`.

### 4. Record findings

Each finding needs `title`, `evidence` (statistics as text), optional `supporting_hypotheses`, and optional `citations` entries with `pmid`, `snippet` (exact quote from the cached abstract), and `explanation`. Do not paraphrase snippets for validation. Keep `evidence` aggregate-only (estimates, CIs, counts suppressed under 11 when required).

### 5. Validate

```bash
SKILL_DIR="<absolute path of the directory containing this SKILL.md>";
python3 "$SKILL_DIR/scripts/validate_research_state.py" --state analysis/research-state.yaml --project-root .
```

Interpret the report:

- **READY**: schema valid, no blocking citation mismatches.
- **READY-WITH-REVIEW**: warnings (e.g. unchecked citations, empty analysis log).
- **BLOCKED**: schema errors, duplicate IDs, or snippet mismatch.

### Completion check (before READY handoff)

1. Every cited PMID has a `literature` row with an abstract.
2. Validator is not `BLOCKED`.
3. No PHI/subject IDs/row text in YAML fields or MCP/web queries (see `references/evidence-access.md`).

Re-run after fixes. Before manuscript or ledger delivery, run `/method-citations` `audit-snippets --research-state analysis/research-state.yaml` for the same snippet rules on a citation-ledger path.

For confirmatory handoff, route supported findings into `method-plan` / SAP and close or archive exploratory state in `analysis_log`.

## References

`references/research-state-schema.yaml`

`references/hypothesis-workflow.md`

`references/stopping-criteria.md`

`references/evidence-access.md`