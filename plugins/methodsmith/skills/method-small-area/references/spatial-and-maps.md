# Spatial checks and maps

Read before mapping an area outcome or fitting an area-level regression.

## Spatial dependence

Neighboring areas resemble each other, so areas are not independent observations.

- Build a neighbor structure (shared boundary, or nearest neighbors where areas are islands or irregular) and state which.
- Report global Moran's I for the outcome and for regression residuals. Residual autocorrelation means standard errors are too small; move to a spatial error or lag model, or a model with spatially structured random effects (load the `method-model-choice` skill).
- Local indicators of spatial association identify clusters of high or low values. They are many tests at once: report the permutation count and the multiplicity adjustment.
- Clusters from a typology are not spatial clusters. Report whether types are spatially contiguous as a description, not as validation.

## The unit can change the answer

Results depend on how boundaries are drawn and how large areas are (the modifiable areal unit problem). State the unit's population range, and where possible repeat the main result at a second unit (for example ZIP code or tract as well as district). When comparing cities, a fourfold difference in area size alone compresses the range of the larger units.

## Choropleth rules

- Map rates or ratios, never raw counts.
- Classification: state the scheme (quantile, equal interval, natural breaks, or fixed meaningful cut points) and the number of classes, five or fewer for most maps. Use the same breaks across maps that will be compared.
- Palette: sequential for a magnitude, diverging only around a meaningful midpoint, qualitative for types. Use a colorblind-safe palette and check it in grayscale.
- Mark areas with suppressed or unstable estimates with hatching or a distinct neutral fill, and explain it in the legend.
- State the boundary file, its year, and the projection. Boundaries change; indicators and boundaries must refer to the same vintage.

## Packages

Confirm each function in the installed version.

| Task | R | Python |
|---|---|---|
| Read boundaries, join indicators | `sf` | `geopandas` |
| Choropleth | `ggplot2::geom_sf`, `tmap` | `geopandas` plotting with `matplotlib` |
| Class breaks | `classInt` | `mapclassify` |
| Neighbors and Moran's I | `spdep` | `libpysal`, `esda` |
| Heatmap of domain scores | `pheatmap`, `ComplexHeatmap` | `seaborn` |
| Labelled scatter | `ggrepel` | `matplotlib` with an adjustment routine |

Pass the scheme, breaks, palette rule, and boundary vintage to the `method-figure` skill, which owns rendering.
