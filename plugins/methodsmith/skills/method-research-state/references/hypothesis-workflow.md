# Hypothesis workflow (exploratory)

Use this loop while `analysis/research-state.yaml` is the source of truth and no locked SAP sprint owns the work.

## 1. Review current state

Read existing `hypotheses`, `findings`, and the latest `iteration_summaries` entry. List:

- Hypotheses still `pending` or `testing`
- Hypotheses `rejected` (do not re-test without a new rationale)
- Findings that constrain the next test

## 2. Propose hypotheses

Good statements are specific and falsifiable with available data (population, contrast, outcome, direction or mechanism).

- Assign the next id (`H` + zero-padded sequence)
- Set `status: pending`, `iteration_proposed` to current `iteration`
- Log `add_hypothesis` in `analysis_log`

## 3. Prioritize one test

Weigh: relevance to `config.research_question`, feasibility with current data, informativeness if supported vs rejected, and overlap with past work. Test one primary hypothesis per iteration when possible.

## 4. Execute and update

- Move hypothesis to `testing` before code runs
- Point `analysis_log` entries at project-relative scripts or notebooks
- On completion set `supported` or `rejected` with `result_summary` and `tested_at_iteration`

## 5. Record findings

When evidence is stable enough to cite:

- Add a `findings` row with statistical evidence in `evidence`
- Link `supporting_hypotheses`
- Add `citations` only after the paper is in `literature` with a full abstract

## 6. Spawn follow-ups

Supported findings may justify child hypotheses (`spawned_from`). Rejected hypotheses should narrow or revise the mechanistic story, not repeat the same test.

## Handoff to confirmatory work

When the human approves a direction, load the `method-plan` skill to draft an SAP, then `method-sprint` for bounded execution. Archive exploratory state: append an `analysis_log` row `action: handoff_confirmatory` with the SAP path.