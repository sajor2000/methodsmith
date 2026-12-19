---
name: method-small-area
description: "Plans area-level health studies: rates, life expectancy, gap decomposition, place typologies, maps. Use when the unit is a neighborhood, tract, or county."
argument-hint: "<study question and area unit>, optional: --counts <deaths-by-age.csv> --indicators <area-indicators.csv>"
---

# Small-Area Population Health

An area-level study makes claims about **places**, from estimates that are often **unstable** because the places are small. This skill keeps both facts in view on every step: each estimate carries its uncertainty, each type is tested before it is named, and each sentence stays about places.

## Skill Value

- **Problem it solves:** Area-level papers fail on small-population noise, untested clusters, misleading maps, and claims about people that area data cannot carry.
- **Output:** An area-study contract; life-expectancy and decomposition tables with uncertainty; a typology with stability evidence; a deviant-area screen; map specifications; a limitations list.
- **Ask only if:** The area unit, the outcome, the pooled years, or whether the outcome is a cluster input cannot be established from the repository and conversation.
- **Do not do:** Do not write the analysis plan, choose a regression family, or render figures; `method-plan`, `method-model-choice`, and `method-figure` own those.
- **Interaction:** Check repo, config, and chat first. Ask one decision-changing question at a time with the blocking question tool; without one, give numbered choices and wait.

When rows are people, load the `method-cohort` skill instead.

## Evidence access

Read `references/evidence-access.md` before the first literature lookup: it names the PubMed and Paperclip MCP tools and this skill's starting sources. Confirm an R or Python function exists in the installed version before naming it.

- **Look up here:** the method paper behind each threshold used, prior typologies of the same kind of area, and the publisher's method for any published estimate; record the PMID or DOI and the level read in the contract's source table.

## 1. Write the contract

Write `analysis/small-area/contract.md` before any estimate: the area unit and count, the population range (smallest, median, largest), the outcome and pooled years, and one row per indicator giving source, years, numerator, denominator, and whether the value is crude, age-adjusted, or modelled. For a comparison across cities, add the difference in unit size and time window, because both move the result.

Done when every indicator has a source row and the smallest area's population is written down.

## 2. Estimate with uncertainty

Read `references/rates-and-life-tables.md` in full. Report each rate with its numerator, denominator, and interval, and name the standard population.

For life expectancy from counts, run the co-located script. The shell starts in the user's project, so anchor the path:

```bash
SKILL_DIR="<absolute path of the directory containing this SKILL.md>";
python3 "$SKILL_DIR/scripts/life_table.py" table \
  --counts analysis/small-area/deaths-by-age.csv \
  --out-dir analysis/small-area/tables
```

The counts file has `area`, `age_start`, `deaths`, `population`, with deaths and person-years pooled over the same years. An area the script flags as below 5,000 person-years is **unstable**: pool more years, merge areas, or use a model that borrows strength, as the reference describes. For a published life expectancy, record the publisher's method and pooled years.

Done when each estimate has an interval, or a written reason it has none.

## 3. Decompose a gap

Age-adjusted cause rates shrink the causes that kill young people. To show how many years of a gap each cause accounts for, read `references/decomposition.md`, then:

```bash
python3 "$SKILL_DIR/scripts/life_table.py" decompose \
  --counts analysis/small-area/deaths-by-age.csv \
  --causes analysis/small-area/deaths-by-age-cause.csv \
  --from "<lower area>" --to "<higher area>" \
  --out-dir analysis/small-area/tables
```

Done when the printed sum of age contributions equals the printed gap and the direction of the comparison is stated.

## 4. Build and test a typology

Read `references/typology-clustering.md` in full before clustering.

Decide first whether the outcome is **held out**. A type built from the outcome describes burden; only a type built without it can be compared on the outcome afterwards. Then standardize, group indicators into domains, and check each domain's items hang together before averaging. Fit the primary method and two different ones, and report agreement, a resampling stability result, and the solutions at one fewer and one more cluster. Report sensitive attributes such as racial composition per type, and whether they were inputs.

Done when the typology table states the method, the cluster count and why, agreement across methods, and the least stable boundary.

## 5. Screen for deviant areas

Residuals from a regression of the outcome on a hardship measure rank areas above and below expectation. Small areas swing year to year, so follow the "Deviant-area screen" section of `references/typology-clustering.md` before naming one.

Done when each named deviant has its population, its residual, and a stability note.

## 6. Map and check space

Read `references/spatial-and-maps.md`. Test spatial autocorrelation of the outcome and of model residuals, and say how the area unit could change the result. Then load the `method-figure` skill for each map, heatmap, and scatter, passing the classification scheme and palette rule.

## 7. Combinations of conditions

When the question is which combinations of conditions are sufficient for an outcome, read `references/configurational-analysis.md`.

## 8. Word it and hand off

Keep every sentence about **places**:

BAD

> People in high-poverty areas die of overdose three times as often, so poverty drives overdose deaths.

GOOD

> High-poverty areas had three times the overdose death rate of other areas (120 versus 40 per 100,000, 2020 to 2024). This compares areas; it does not show which residents died or why.

Read `references/reporting-and-limitations.md` and write each limitation with this study's units, years, and numbers. Then load the `method-checklist` skill for the reporting standard that reference names, the `method-plan` skill to place the contract and tables in the study plan, and the `method-numbers` skill before a value enters a manuscript.

## Small counts

Public aggregate tables carry no restriction. Counts obtained under a data-use agreement can hold small cells: apply the project's sensitive-data boundary as the `method-work` skill defines it, and suppress counts from 1 to 10 in outputs unless the data owner's rule differs.
