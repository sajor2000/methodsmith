# Combinations of conditions (coincidence analysis)

Read when the question is "which combinations of conditions are sufficient for the outcome, and is there more than one path?"

## When it fits

Regression and clustering ask how much an outcome moves with a variable, or which areas look alike. Configurational methods (coincidence analysis, qualitative comparative analysis) ask which minimal combinations of conditions are consistently followed by the outcome, allowing several alternative paths. They suit small and moderate numbers of cases, such as the areas of one city.

## Rules

- **Conditions must be independent of the outcome.** A component of the outcome (a cause-specific death rate when the outcome is life expectancy) cannot be a condition.
- **Calibration is a modelling decision.** State how each factor was dichotomized or made multi-value, with the cut points and why. Report results under at least one alternative calibration.
- **Limit the factors.** The number of possible configurations grows exponentially. Choose candidate factors from theory or a documented data-driven reduction, and report every factor considered.
- **Report fit.** Give consistency and coverage for each path and for the whole model, and the thresholds used.
- **Report model ambiguity.** Several models often fit equally well. List them or state how one was chosen.
- **Check robustness.** Refit across a range of consistency and coverage thresholds and report which paths survive.
- **Do not read paths as individual-level mechanisms.** A path describes areas.

## Packages

R packages `cna` (coincidence analysis) and `QCA` (qualitative comparative analysis). Confirm function names and defaults in the installed version, and record the package version in the methods.

## Handoff

Use the typology's deviant areas as cases of interest, not as the selection rule for which areas enter the analysis: selecting on the outcome removes the variation the method needs.
