# Testing seams (planning)

Adapted from the Testing Decisions section of the `to-spec` skill in [mattpocock/skills](https://github.com/mattpocock/skills), MIT License. See `method-plan/CREDITS.md`.

When writing an **implementation** plan (not SAP prose), each feature-bearing unit should declare how it will be tested at a **seam**, not only which categories of scenarios apply.

## Plan-level questions

Before finalizing units, answer:

1. **What is the public behavior?** CLI, API, rendered report, validator exit code, or exported function.
2. **Which seams will tests use?** Prefer the highest seam that still catches regressions (e.g. end-to-end script run with fixture data vs unit-testing every helper).
3. **What is prior art?** Point to existing tests in the repo that set layout and assertion style.
4. **What is out of scope for tests?** One-off plots, draft notebook exploration—mark `Test expectation: none -- [reason]`.

## Per-unit fields

In addition to `Test scenarios` in `plan-structure.md`, add when the unit is feature-bearing:

```markdown
**Testing seam:** <one sentence naming the boundary under test>
**Seam confirmed:** yes | pending user confirmation
```

For SAP-bound analysis units, tie the seam to an SAP output id when `analysis/sap-tables/02-outputs.csv` exists.

## Handoff to method-work

`method-work` loads `method-work/references/tdd-seams.md` when the user or plan requests test-first execution. The seam declared here is the default unless the user changes it at runtime.