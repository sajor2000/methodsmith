# Performance Evaluation for Binary Risk Models

Read with `ml-training-protocol.md` when a prediction strategy names evaluation measures, thresholds, or an external validation. Sources: Van Calster et al., Lancet Digit Health 2025 (PMID 41391983); Wynants et al., BMC Med 2019 (PMID 31651317); Van Calster et al., BMC Med 2023 (PMID 36829188); Collins et al., BMJ 2024 (PMIDs 38191193, 38224968, 38253388); Riley et al., Stat Med 2021 (PMID 34031906).

## Performance measures

Choose measures by what they reward, not by habit. Separate statistical performance (discrimination, calibration, overall performance, and classification) from decision-analytical performance (clinical utility); only clinical utility explicitly weighs misclassification costs, so classification measures are never evidence of clinical utility. The two answer different questions, and good AUROC with good calibration does not show that using the model improves decisions (Van Calster et al., Lancet Digit Health 2025, PMID 41391983). Report this core set for every binary risk model:

| Domain | Report | Notes |
|---|---|---|
| Discrimination | AUROC (c-statistic) with interval | Prevalence-independent ranking measure; a ROC curve adds little |
| Calibration | Smoothed (loess or spline) calibration plot with interval and the risk distribution beneath | The most informative calibration summary. For internal validation the calibration slope alone is acceptable; for external validation the plot is strongly recommended |
| Clinical utility | Net benefit with a decision curve over a prespecified threshold range | Compare with treat-all and treat-none and with competing models. Intervals for net benefit are still an open research area; show bootstrap instability instead of a false-precision interval |
| Risk distribution | Plot of predicted risks for each outcome category (histogram, density, or violin) | Shows separation, overlap, and how few patients sit near the threshold |

- Report intervals for every statistical measure and plot (discrimination, calibration); net benefit is the stated exception.
- Brier score, log loss, and R-squared measures belong to model selection and tuning, as proper scoring rules; do not offer them as validation summaries in place of discrimination and calibration assessed separately. Calibration intercept, slope, and O:E are partial calibration summaries (O:E is often near 1 internally); ICI, ECI, and ECE summarize the plot and hide the direction of miscalibration, so they are optional extras and never replace the plot.
- AUPRC and partial AUROC are not recommended: they try to go beyond a statistical assessment but violate decision-analytical principles (PMID 41391983), so quantify utility with net benefit instead. AUPRC is also prevalence-dependent, is not a better model-comparison measure than AUROC under class imbalance, and can favour improvements in higher-prevalence subgroups (McDermott et al., NeurIPS 2024, arXiv 2401.06091). If a venue or comparator requires it, report it as a descriptive extra beside the outcome prevalence (its no-skill baseline), never as the primary measure, a tuning target, or a cross-dataset comparison. A PR curve is acceptable only to show precision at operating points (Saito & Rehmsmeier 2015, PMID 25738806).
- Do not use F1, accuracy, balanced accuracy, the Youden index, diagnostic odds ratio, kappa, MCC, the discrimination slope, or MAPE as headline or selection measures: they are improper at clinically relevant thresholds (PMID 41391983). Report sensitivity with specificity, or PPV with NPV, only in pairs, at prespecified clinically justified thresholds, as descriptive extras.

## Decision thresholds and clinical utility

- Fix the threshold range for decision curves from clinical consequences before seeing results: the threshold probability encodes the harm-to-benefit ratio of acting (Vickers et al., Diagn Progn Res 2019, PMID 31592444).
- A model is useful only where its net benefit exceeds treat-all and treat-none across reasonable thresholds; show the decision curve with its instability across bootstrap models.
- Take a threshold from the misclassification costs of the decision, not from the data. Never pick one by maximizing Youden, accuracy, or F1 on the same data you evaluate: that tacitly assumes false positives and false negatives cost the same, and small samples make the optimum unstable. There is usually no universally optimal threshold, so present results across several plausible thresholds, and prefer the calibrated continuous risk where counseling or shared decision-making applies (Wynants et al., BMC Med 2019, PMID 31651317).
- If an alert threshold is needed, choose it on development data with a prespecified cost scorer, with costs fixed before tuning (`TunedThresholdClassifierCV`, scikit-learn 1.5 or later, with grouped CV); never pick the point of highest net benefit, which would let the data choose the cost ratio. Use the decision curve to compare strategies at clinically justified thresholds. The threshold is a deployment choice; the reported risk stays the calibrated probability.

## Evaluating a locked or existing model

- Follow the evaluation sequence in Collins et al., BMJ 2024, parts 1 to 3 (PMIDs 38191193, 38224968, 38253388): internal validation of the whole modeling procedure, then external validation on data independent of development, with the sample size set before the data are pulled.
- Size an external validation study for precision, not by a 100-or-200-events rule: target confidence-interval widths for O:E, calibration slope, c-statistic, and net benefit (Riley et al., Stat Med 2021, PMID 34031906; `pmvalsampsize`). The calibration slope usually drives the number. `method-power` covers the calculation.
- Expect performance to differ across settings and over time: one external validation does not make a model "validated" (Van Calster et al., BMC Med 2023, PMID 36829188). Plan local validation before deployment and recurring monitoring and updating afterward, and report performance per setting, period, and subgroup rather than pooled alone.
- Do not rank models by comparing numbers from different external datasets: case mix and outcome prevalence move the measures. Compare models on the same data, with paired intervals.

## Tooling by language

Both stacks cover the full core set; use the project's language, and the plugin's own helpers when no package is installed (authorize installs first).

| Need | R | Python |
|---|---|---|
| AUROC with interval | `pROC::roc()` then `ci.auc()` (DeLong), or bootstrap | `sklearn.metrics.roc_auc_score` with a bootstrap or DeLong interval |
| Smoothed calibration plot | `pmcalibration`, `rms::val.prob`, or `calibration_plot_clinical()` | `calibration_plot(..., smoother="lowess")` in `method-figure` (bootstrap band) |
| Calibration intercept and slope | `glm(y ~ 1, offset = qlogis(p), family = binomial)` and `glm(y ~ qlogis(p), family = binomial)` | `statsmodels` GLM with the same two models |
| Net benefit and decision curve | `dcurves::dca()` or `decision_curve_clinical()` | `dcurves` (PyPI) or `decision_curve_plot()` |
| Risk-distribution plot | `risk_distribution_clinical()` | `risk_distribution_plot()` |
| Cost-based threshold | evaluate net benefit over the threshold range; no data-optimized cut-off | `TunedThresholdClassifierCV` with a cost scorer, on development data only |
| Development sample size | `pmsampsize::pmsampsize()` | `pmsampsize` (PyPI) |
| External-validation sample size | `pmvalsampsize::pmvalsampsize()` | `pmvalsampsize` (PyPI, binary outcomes) |

The plugin's plotting helpers live in `method-figure/assets/` (`theme_clinical.R`, `clinical_style.py`). Cross-check any PyPI port of an R package against the R result on one case before relying on it.

