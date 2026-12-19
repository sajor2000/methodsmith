---
name: method-small-area
description: "Plans area-level health studies: rates, life expectancy, gap decomposition, place typologies, maps. Use when the unit is a neighborhood, tract, or county."
argument-hint: "<study question and area unit>, optional: --counts <deaths-by-age.csv> --indicators <area-indicators.csv>"
---

# Small-Area Population Health

## Skill Value

- **Problem it solves:** Area-level papers fail on unstable small-population rates, clusters nobody checked, maps that mislead, and individual-level claims the data cannot carry.
- **Output:** An area-study contract, indicator table, life-expectancy and decomposition tables with uncertainty, a typology with stability evidence, a deviant-area screen, map and figure specifications, and a limitations list.
- **Ask only if:** The area unit, the outcome, the years pooled, or whether the outcome may also be a cluster input cannot be established from the repository and conversation.
- **Do not do:** Do not infer individual risk from area averages, report a small-area rate without uncertainty, present clusters as discovered types before the stability checks, or call a deviant area an exception before checking its year-to-year noise.
- **Interaction:** Check repo, config, and chat first. Ask one decision-changing question at a time with the blocking question tool; without one, give numbered choices and wait.

This skill owns the area-level design, the checks that make each estimate defensible, and the routing to the skill that owns the next step. It does not replace the statistical analysis plan.

## Scope

Use for ecological designs where every row is a place: community areas, census tracts, ZIP codes, districts, counties. Typical data are public vital statistics, survey small-area estimates, and census indicators.

Route elsewhere when rows are people (load the `method-cohort` skill), when the aim is an individual-level prediction model (load the `method-model-choice` skill), or when pooling published effect sizes (load the `method-meta-analysis` skill).

## Evidence access

Read `references/evidence-access.md` before the first literature lookup (PubMed and Paperclip MCP tool names, fallbacks, evidence rules, and this skill's starting sources). Never invent a citation, a threshold, or a package function. Before naming an R or Python function in code or prose, confirm it exists in the installed version.

- **Look up here:** the method papers behind each threshold used (minimum person-years, cluster-quality cut points), prior typologies of the same kind of area, and the publisher's method for any published estimate; record the PMID or DOI and the level read in the contract's source table.

## Workflow

### 1. Write the area-study contract

Record in `analysis/small-area/contract.md`:

- **Unit and count:** the area unit, how many areas, and the population range (smallest, median, largest).
- **Outcome and window:** the outcome, the years pooled, and why that window. State whether it spans a shock such as 2020 to 2021.
- **Sources:** one row per indicator: source, years, numerator, denominator, and whether the published value is crude, age-adjusted, or modelled.
- **Claim level:** state that conclusions are about places. List any sentence in the draft that reads as a claim about people.
- **Comparison units:** for a cross-city or cross-region comparison, record the difference in unit size and time window.

Completion evidence: every indicator has a source row, and the smallest area's population is stated.

### 2. Rates, standardization, and life expectancy

Read `references/rates-and-life-tables.md` in full.

- Report every rate with its numerator, denominator, and interval.
- Choose direct or indirect age standardization by the rule in that reference, and name the standard population.
- For life expectancy from counts, run the co-located script through the absolute `SKILL_DIR` anchor. The shell starts in the user's project, not in the skill directory:

```bash
SKILL_DIR="<absolute path of the directory containing this SKILL.md>";
python3 "$SKILL_DIR/scripts/life_table.py" table \
  --counts analysis/small-area/deaths-by-age.csv \
  --out-dir analysis/small-area/tables
```

The counts file has columns `area`, `age_start`, `deaths`, `population`, with deaths and person-years pooled over the same years. The script writes life expectancy, standard error, 95% interval, and a flag for areas below 5,000 person-years. Treat a flagged area's estimate as unstable: pool more years, merge areas, or use a model that borrows strength, as that reference describes.

When life expectancy is a published estimate, record the publisher's method and pooled years; do not recompute it from rates.

Completion evidence: each reported life expectancy has an interval or a stated reason it has none.

### 3. Decompose a gap by age and cause

Read `references/decomposition.md` before comparing two areas or two groups of areas.

Age-adjusted cause rates understate causes that kill young people. To show how many years of a gap each cause accounts for, decompose:

```bash
python3 "$SKILL_DIR/scripts/life_table.py" decompose \
  --counts analysis/small-area/deaths-by-age.csv \
  --causes analysis/small-area/deaths-by-age-cause.csv \
  --from "<lower area>" --to "<higher area>" \
  --out-dir analysis/small-area/tables
```

The age contributions sum to the gap. Report the direction of the comparison, because the Arriaga result depends on it.

Completion evidence: the printed sum of age contributions equals the printed gap, and causes not listed appear as "(all other causes)".

### 4. Build and test a typology

Read `references/typology-clustering.md` in full before clustering.

- Decide first whether the outcome is a cluster input. If it is, the clusters cannot then be said to "predict" it.
- Standardize indicators, group them into domains, and check that each domain's items hang together before averaging.
- Fit the primary method, then at least two different methods, and report agreement.
- Report an internal index, a resampling stability result, and what happens at one fewer and one more cluster.
- Describe sensitive attributes such as racial composition by type; record whether they were inputs.

Completion evidence: the typology table states the method, the number of clusters and why, agreement across methods, and the least stable boundary.

### 5. Screen for deviant areas

Read the "Deviant-area screen" section of `references/typology-clustering.md`. Residuals from a regression of the outcome on a hardship measure rank areas above and below expectation. Before naming an area a positive or negative deviant, check its population, the year-to-year variation of its outcome, and whether it is extreme in one year only.

Completion evidence: each named deviant has its population, residual, and a stability note.

### 6. Maps, figures, and spatial checks

Read `references/spatial-and-maps.md`. Test spatial autocorrelation of the outcome and of model residuals, and say how the area unit could change the result. Then load the `method-figure` skill for each map, heatmap, and scatter, passing the classification scheme and palette rule from that reference.

### 7. Combinations of conditions

When the question is which combinations of conditions are sufficient for an outcome, read `references/configurational-analysis.md`. Conditions must not be components of the outcome.

### 8. Report and hand off

Read `references/reporting-and-limitations.md`. Write the limitations it requires, then:

- load the `method-checklist` skill for the reporting standard that reference names;
- load the `method-plan` skill to place the contract and tables in the canonical study plan;
- load the `method-numbers` skill before any value enters a manuscript.

## Sensitive-data boundary

Public aggregate tables carry no restriction. Counts obtained under a data-use agreement may contain small cells: before opening them, apply the project's sensitive-data boundary as the `method-work` skill defines it, and suppress any count from 1 to 10 in outputs unless the data owner's rule differs.

## Boundaries

- Does not write the statistical analysis plan (load the `method-plan` skill).
- Does not choose a regression family for an area-level model (load the `method-model-choice` skill).
- Does not render publication figures (load the `method-figure` skill).
- Does not establish causation; area associations are hypotheses about places.
