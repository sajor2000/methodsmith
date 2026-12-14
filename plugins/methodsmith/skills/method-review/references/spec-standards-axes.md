# Spec vs standards axes

Adapted from the two-axis `code-review` skill in [mattpocock/skills](https://github.com/mattpocock/skills), MIT License. See `method-review/CREDITS.md`.

Methodsmith already runs parallel **persona** reviewers (methods, stats, PHI, language). When a **plan or SAP** was located in Stage 2b (`references/intent-and-plan.md`), add an explicit **Spec** pass in synthesis (Stage 6) separate from **Standards** findings from personas and linters.

## Standards axis

What the diff should look like: repo conventions, reproducibility, PHI boundary, test presence, and persona checklist items. This is the default output of dispatched reviewers.

## Spec axis

Whether the diff fulfills the originating artifact:

- **Implementation plan:** Requirements Trace (R1, R2, ...) and unit completion signals.
- **SAP:** Claim ids, pre-specified outputs in `02-outputs.csv`, and estimand/covariate choices—flag analysis code or tables that introduce unregistered outcomes or populations.

Report Spec gaps under a `## Spec alignment` subsection in the review report (or JSON field `spec_alignment` in agent mode). Use `plan_source` confidence from Stage 2b:

- `explicit` plan: missing requirements are **P1**, `owner: downstream-resolver` (existing synthesis rules).
- `inferred` plan: missing requirements stay **P3 advisory** unless the gap is a clear SAP/safety violation.

Do not merge Spec and Standards into a single priority list; a change can be standards-clean but spec-wrong, or spec-complete but methods-unsafe.

## Optional parallel sub-agent

For large diffs when `plan_source: explicit`, you may spawn one lightweight sub-agent with only the plan requirements + diff (no checklist prose) to enumerate missing or extra scope. Persona reviewers remain responsible for Standards.