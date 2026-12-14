# TDD seams for analysis code

Adapted from the `tdd` skill in [mattpocock/skills](https://github.com/mattpocock/skills) (MIT License). See `method-work/CREDITS.md`.

Use when the user requests test-first work or when a plan unit's `Execution note` calls for TDD.

## Seam

A **seam** is the public boundary you test at: the function signature, CLI exit code, rendered table schema, or validator report the downstream consumer relies on. Do not test private helpers or notebook cells that exist only as implementation detail unless the plan names them as the seam.

## Before the red-green loop

1. Write down the seams under test (one line each: what it catches, what it misses).
2. Confirm with the user when the seam choice is non-obvious.
3. Prefer existing seams (project test layout, `tests/testthat/`, `pytest`, package exports) over new ones.
4. For SAP-driven analysis, the seam is usually: **input artifact path + output artifact shape + key numeric columns**, not every intermediate dataframe.

## Loop rules

- **Red before green:** one failing test, then minimal code to pass.
- **Vertical slices:** one test -> one implementation -> repeat. Do not write a full test suite before any implementation.
- **Independent expected values:** literals, hand-worked examples, or published numbers—not a copy of the production formula in the assertion.
- **Refactor after the slice passes**, not mid-loop; broader cleanup belongs in `method-review`.

## Analysis-specific anti-patterns

- Asserting equality to the same R/Python expression the code uses.
- Snapshotting entire notebooks when only one output table is contractually stable.
- Mocking PubMed or file I/O when a small fixture file on disk is cheaper and more honest.

## When to skip TDD

Scaffolding-only units, pure prose SAP edits, or one-off EDA without a declared seam: use `Test expectation: none` in the plan and document why.