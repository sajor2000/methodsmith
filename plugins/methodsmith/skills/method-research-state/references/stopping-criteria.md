# Stopping criteria (exploratory)

The scientist decides when exploration is sufficient. This reference lists signals to document in `analysis_log` or `iteration_summaries` before moving to synthesis, `method-write`, or `method-plan`.

## Hard stops (stop and synthesize)

1. **Iteration budget** — `iteration` reaches `config.max_iterations`.
2. **Human stop** — the scientist requests synthesis or confirmatory planning.
3. **Data or design failure** — QA blockers, wrong cohort, or broken pipeline that invalidates the exploration path (document in `analysis_log`).

## Soft stops (consider stopping)

1. **Coherent story** — multiple findings support one mechanism with no major contradictions.
2. **Diminishing returns** — recent iterations added no findings or only repeated prior tests.
3. **Hypothesis queue exhausted** — high-priority hypotheses are `supported` or `rejected` and remaining items are low impact.
4. **SAP-ready clarity** — a single estimand and analysis path is obvious; load the `method-plan` skill rather than more fishing.

## Do not stop early only because

- One p-value crossed 0.05 without effect size or design context
- Literature search was skipped
- Snippet citation validation reports `mismatch` or `unchecked` on key claims (fix or downgrade the finding first)

## After stopping

1. Run `validate_research_state.py` and resolve BLOCKED items.
2. Summarize in `iteration_summaries` or a short `analysis/exploratory-summary.md`.
3. Load the `method-write` skill (narrative), `method-evidence-map` (if a formal map is needed), or `method-plan` (confirmatory track).