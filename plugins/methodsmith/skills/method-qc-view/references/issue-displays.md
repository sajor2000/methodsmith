# Issue displays

Pick the display that shows the issue, run it, then explain it. Every view prints counts and summaries only; the `--mode` flag decides whether small cells and extremes are hidden.

| QA check | Issue | View | Read it as | Typical options |
|---|---|---|---|---|
| QA-1 | Row count differs from the SAP target N | Waterfall table from the cohort step (`method-cohort` output) or `duplicates` on the unit key | Where rows entered or left; a gap that matches duplicates or a filter explains itself | Re-extract; document the exclusion rule; revise the target N in the SAP |
| QA-2, QA-3, QA-4 | Missing column, wrong type, unexpected categories | `values --col <var> --col-class categorical` (categories), schema table from the QA report | Categories outside the SAP value set, or a numeric stored as text | Fix the mapping upstream; recode by a documented rule; amend the SAP value set |
| QA-5, QA-18 | Duplicate keys | `duplicates --key <cols>` | Group sizes: mostly 2 can mean double-loaded rows or a legitimate one-to-many join; a long tail suggests a join fan-out. Check a source count per key to tell them apart | De-duplicate by a stated rule; re-extract; change the unit of analysis |
| QA-6, QA-11, QA-12 | Missing values in required variables | `missingness` (bars), then `missingness` on a cut by group via `values --col <group> --col-class categorical` | How much, in which variables, and whether it clusters | Impute per the SAP; restrict the population; get the field recorded; accept with a limitation |
| QA-7 | Implausible values | `range --col <var> --min <lo> --max <hi>` with `--figure` | A spike outside the drawn bounds may point to a unit or entry error; a mixed shape may point to two units. Confirm against the source before concluding | Correct units; set to missing by a stated rule; keep and report |
| QA-7 | Placeholder codes (999, -1, "unknown") | `sentinels --col <var>` | A count at a round code may be a missing-value code rather than a measurement; check the data dictionary or ask the data owner before treating it as one | Recode to missing before analysis; record the code list |
| QA-8 | Distribution differs from the prior wave | `range` on both waves, same bounds and bins | A shifted center may reflect a different population, unit, or source change | Confirm the source change; re-baseline; stop and ask the data owner |
| QA-9, QA-10 | End before start, dates outside the study window | `dates --start <col> --end <col>` | Counts per check, and months with no rows (gaps or a late load) | Correct at source; exclude by rule; re-extract the missing months |
| QA-19, QA-20 | Type or index drift across inputs | schema table (dtype of the key column in each input, before and after the join); `values` never lists identifier keys | The same key stored as text in one file and numeric in another | Cast once at load; add a type assertion |
| QA-22 | Synthetic or fallback data in use | Report finding only (no view) | Stop; this is not a display issue | Block until the real source is available |

## How to explain an issue

Use four short parts: **What we see** (numbers copied from the output), **Why it matters here** (the variable's role in the SAP, or "role not yet defined"), **Options** (each with its consequence for N, bias, or timeline), **Recommendation** (one option and the reason). A suppressed cell is described as "fewer than 11", never as a guess.

## Display recipes when the bundled view does not fit

Build the same aggregate-only display in the project's stack; apply the disclosure floor to every printed count.

- **Python (polars):** `df.select(pl.all().null_count())` for missingness; `df.group_by(key).len().filter(pl.col("len") > 1)` for duplicate groups; print only counts.
- **R:** `colSums(is.na(df))` for missingness; `df |> count(key) |> filter(n > 1)` for duplicate groups; `ggplot2` with `geom_col()` or `geom_histogram(binwidth = ...)` for figures.
- **SQL / DuckDB:** `SELECT key, COUNT(*) n FROM t GROUP BY key HAVING COUNT(*) > 1` returns groups; report `COUNT(*)` of those groups, not the keys.
- **Wide frames:** show a missingness bar chart or a column-by-row-bin heat strip, never a pasted frame.
- **Row-level frame in a terminal (approved mode only):** `df.head(10)` after dropping or masking identifier and free-text columns; do not write it to a file or a report.
