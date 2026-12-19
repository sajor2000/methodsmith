# Rates, age standardization, and life tables

Read before reporting any area rate or life expectancy.

## Every rate carries its parts

Report numerator, denominator, years pooled, and an interval. A rate from fewer than about 20 events is commonly treated as unstable (a convention; find the rule your data source or journal uses before citing a number); say so or pool. For a Poisson count, use an exact or gamma-based interval, not a normal approximation, when counts are small.

## Direct or indirect standardization

| Situation | Use | Why |
|---|---|---|
| Age-specific counts are stable in every area | Direct standardization to a named standard population | Rates are comparable across areas |
| Age-specific counts are sparse in some areas | Indirect standardization (standardized mortality ratio) | Uses only each area's total events and its age structure |
| Comparing areas with very different age structures on indirect ratios | Neither alone | Indirect ratios are each relative to the reference and are not strictly comparable with one another; say so |

Always name the standard population (for US work, usually the 2000 US standard) and the age bands. A change of standard changes the rates.

Age-adjusted cause-specific rates weight deaths by the standard population's age structure, so causes concentrated in young adults (overdose, homicide) look smaller than their effect on life expectancy. A decomposition of the gap by age and cause shows years of life; the skill's decomposition step covers it.

## Abridged life table (what the script does)

`scripts/life_table.py table` implements the Chiang abridged period life table:

- age-specific rate `M = deaths / person-years`;
- probability of dying in an interval of width `n`: `q = n M / (1 + n (1 - a) M)`, with `a = 0.5`, and `a = 0.1` for a one-year first interval (set with `--infant-a`);
- the last age band is open-ended, with person-years lived `l / M`;
- variance of life expectancy from Chiang's formula, plus the final-interval term from Silcocks et al. (2001); `--no-final-term` gives plain Chiang.

Inputs must pool deaths and person-years over the same years. Person-years are the mid-period population times the number of years, or the sum of annual populations.

## Small populations

- Below about 5,000 person-years, traditional life expectancy is biased upward and its standard error is unreliable (Eayres and Williams 2004; confirmed for US tracts by Arias et al. 2018). The script flags these areas.
- Zero deaths in a closed age band are left as zero; substitution did not help in the Eayres and Williams simulations. Zero deaths in the open-ended band stop the calculation: widen the band or pool years.
- The choice of final age band matters: a low open-ended band (for example 75+ rather than 85+) hides differences in old-age structure, and in small populations the size of the upward bias depends on it. Use the highest final band the data support and state it.
- When many areas fall below the threshold, use a model that borrows strength across ages and neighboring areas (Jonker et al. 2012 report usable estimates from about 2,000 person-years with a Bayesian random-effects model). That is a modelling decision: load the `method-model-choice` skill and record the prior and the neighborhood structure.

## Year-to-year noise

Before interpreting a change or a rank, compute the outcome for each year or rolling window and report the typical year-to-year movement for areas of similar size. A change smaller than that movement is not a finding.

## Packages

Confirm each function in the installed version before use.

| Task | R | Python |
|---|---|---|
| Direct standardization with interval | `epitools`, `PHEindicatormethods` | `statsmodels` or a short explicit function |
| Life expectancy with interval | `PHEindicatormethods`; this skill's script | this skill's script |
| Bayesian small-area models (BYM2) | `INLA`, `CARBayes` | `PyMC` |
| Census indicators and boundaries | `tidycensus`, `tigris` | `geopandas` with downloaded boundary files |
