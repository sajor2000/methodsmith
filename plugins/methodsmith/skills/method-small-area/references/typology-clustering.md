# Building and testing a place typology

Read in full before clustering areas.

## Decide the design first

| Decision | Options | Consequence |
|---|---|---|
| Is the outcome a cluster input? | Inputs only, outcome held out | Types can be compared on the outcome afterwards |
| | Outcome or its components included | Types describe burden; they cannot be said to predict or explain the outcome |
| Are sensitive attributes inputs? | Described, not clustered on | Types are defined by conditions; composition is reported per type |
| | Clustered on | Types partly restate composition; say so |
| Weighting | Each area counts once | A small area weighs as much as a large one; report unweighted and population-weighted type means |

Record the choice in the area-study contract before fitting anything.

## Indicators and domains

1. Check each indicator's direction, units, years, and missingness. Do not impute an outcome.
2. Standardize (z-scores across areas). State the reference set: scores change when areas are added or a second city is scored on the first city's means and standard deviations.
3. Group indicators into domains from prior knowledge, then check that each domain's items hang together (mean inter-item correlation, or Cronbach's alpha). Drop or split a domain whose items do not correlate, and report that it was dropped.
4. Check that no single domain is a near-duplicate of another (pairwise correlation of domain scores).

With fewer than about 100 areas, cluster on a handful of domain scores, not on dozens of raw indicators: distances in many dimensions are dominated by noise.

## Fit more than one method

| Method | Assumes | R | Python |
|---|---|---|---|
| Ward hierarchical | Compact clusters of similar variance | `stats::hclust` with `method = "ward.D2"` | `scipy.cluster.hierarchy`, `sklearn.cluster.AgglomerativeClustering` |
| k-means | Spherical clusters, similar size | `stats::kmeans` with many starts | `sklearn.cluster.KMeans` |
| Partitioning around medoids | Robust to outliers | `cluster::pam` | `sklearn_extra` or a medoid routine |
| Gaussian mixture | Elliptical clusters; gives membership probabilities | `mclust` | `sklearn.mixture.GaussianMixture` |
| Latent class or profile | A model for categorical or continuous indicators | `poLCA`, `tidyLPA` | a mixture-model library |

Name the primary method before looking at results. Confirm each function in the installed version.

## Choose and defend the number of clusters

No single index decides it. Report:

- an internal index across a range of cluster counts (average silhouette width; gap statistic; BIC for model-based methods);
- agreement between methods at the chosen count (adjusted Rand index);
- resampling stability: refit on bootstrap samples of areas and report how often each cluster is recovered (Jaccard similarity, for example `fpc::clusterboot` in R);
- the solutions at one fewer and one more cluster, and which type splits or merges;
- whether each type can be named from its domain profile without reference to the outcome.

Rough reading of average silhouette width, a convention to cite from a source you have read: below about 0.25 little structure, 0.25 to 0.5 weak, above 0.5 reasonable. A typology can still be useful when structure is weak, but then describe the types as a convenient partition of a gradient, name the least stable boundary, and do not claim natural kinds.

## Comparing typologies across cities

- Score the second city on the first city's means and standard deviations to place it on the same scale, then assign each area to the nearest type centroid.
- Also cluster the pooled areas and report whether the result agrees.
- Record every difference in indicator definition, years, and unit size between cities. A domain missing in one city must be dropped from the comparison in both.

## Deviant-area screen

1. Regress the outcome on the hardship measure across areas; report the model and R-squared.
2. Rank residuals. Positive residuals are areas doing better than expected.
3. For each candidate, report population, residual in outcome units, and the outcome's year-to-year movement. Small areas regress toward the mean; a one-year extreme is not a deviant.
4. Run the screen within a relevant subgroup of areas as well as overall; a subgroup with a general advantage will dominate the overall list.
5. Label the result a screen that generates hypotheses. Adding predictors until R-squared is high explains variation; it does not identify why an area deviates.

## What to put in the paper

A table with one row per type (areas, population, outcome with interval, key indicators, composition), a heatmap of domain scores by type, a map of types, and a supplement with the dendrogram, index plots, the method-agreement table, and the alternative cluster counts.
