# Decomposing a life-expectancy gap

Read before attributing a gap between two areas, or two groups of areas, to ages or causes.

## What the method answers

"How many years of the gap come from each age band, and within it from each cause?" The contributions sum to the gap. This is accounting, not causation: it says where the mortality difference sits, not why.

## Arriaga's method (what the script does)

`scripts/life_table.py decompose --from A --to B` computes, for each age band, the contribution to `e0(B) - e0(A)`:

- a direct effect: the difference in years lived within the band;
- an indirect and interaction effect: the effect of the changed number of survivors on years lived at older ages.

Within each age band, the contribution is split across causes in proportion to each cause's share of the age-specific rate difference. Causes not supplied are reported together as "(all other causes)", so the cause table also sums to the gap.

## Rules

- State the direction. Arriaga's result changes slightly when A and B are swapped. For a symmetric answer, average both directions or use a stepwise-replacement or Horiuchi decomposition (R package `DemoDecomp`; confirm the function names in the installed version).
- Use the same age bands, the same cause list, and the same pooled years for both populations.
- A cause contribution can be negative: the lower-life-expectancy area can have lower mortality from that cause at some ages. Report negatives; do not drop them.
- Decomposition needs age-specific deaths by cause. Published age-adjusted rates are not enough. If only those exist, say the decomposition is pending the counts and name the data request.
- Small cells: counts by area, age, and cause are often below 11. Pool areas into the groups being compared (for example a typology's types) before decomposing, and apply the data owner's suppression rule to outputs.
- Give uncertainty for the main contributions. A Monte Carlo interval is the simple route: redraw each death count from a Poisson distribution, recompute, and report the 2.5th and 97.5th percentiles with the number of draws and the seed.

## Presenting it

A stacked horizontal bar per comparison, age bands on one axis and causes as fill, with negative contributions to the left of zero. State the gap in years in the caption and that the bars sum to it.
