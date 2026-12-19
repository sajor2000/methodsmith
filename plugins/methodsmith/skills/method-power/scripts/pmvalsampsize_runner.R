#!/usr/bin/env Rscript
# Riley et al. minimum sample size for EXTERNAL VALIDATION of a prediction model
# with a binary outcome: four precision criteria (O/E, calibration slope,
# c-statistic, and optionally net benefit at a risk threshold). The largest
# sample any criterion requires is the answer (Riley et al., Stat Med 2021;
# 40:4230-51, PMID 34031906; Collins et al., BMJ 2024;384:e074821, PMID 38253388).
#
# Targets are confidence-interval WIDTHS at the 95% level (the package converts
# each width to a standard error, SE = width / (2 * 1.96)); pass widths, not SEs.
#
# Usage:
#   Rscript pmvalsampsize_runner.R --prevalence 0.43 --cstatistic 0.77 \
#     --lpbeta 1.33,1.75 --oeciwidth 0.12 --csciwidth 0.30 --cstatciwidth 0.10 \
#     --out analysis/power/prediction-model-validation-sample-size.md
#
# The linear-predictor distribution takes exactly one of --lpnormal mean,sd or
# --lpbeta a,b (Beta shape parameters) or --lpcstat <c-statistic>. Optional:
# --oe, --cslope (anticipated values, default 1), --seed, and for a net-benefit
# criterion --sensitivity, --specificity, --threshold, --nbciwidth.
#
# Requires CRAN `pmvalsampsize` (this script never installs it).

if (!requireNamespace("pmvalsampsize", quietly = TRUE)) {
  cat("pmvalsampsize_runner.R: R package 'pmvalsampsize' is not installed; run install.packages('pmvalsampsize') and re-run\n",
      file = stderr())
  quit(status = 1)
}

`%||%` <- function(x, y) if (is.null(x)) y else x  # base R only gained %||% in 4.4

parse_args <- function(args) {
  out <- list()
  i <- 1
  while (i <= length(args)) {
    key <- sub("^--", "", args[i])
    out[[key]] <- args[i + 1]
    i <- i + 2
  }
  out
}
a <- parse_args(commandArgs(trailingOnly = TRUE))

fail <- function(msg) {
  cat(sprintf("pmvalsampsize_runner.R: %s\n", msg), file = stderr())
  quit(status = 2)
}
for (k in c("prevalence", "cstatistic")) if (is.null(a[[k]])) fail(sprintf("--%s is required; see the usage block at the top of the script", k))
lp <- Filter(Negate(is.null), list(lpnormal = a$lpnormal, lpbeta = a$lpbeta, lpcstat = a$lpcstat))
if (length(lp) != 1) fail(sprintf("give exactly one of --lpnormal, --lpbeta, --lpcstat (got %d)", length(lp)))
nums <- function(x) as.numeric(strsplit(x, ",", fixed = TRUE)[[1]])

args <- list(type = "b", prevalence = as.numeric(a$prevalence), cstatistic = as.numeric(a$cstatistic))
args[[names(lp)]] <- if (names(lp) == "lpcstat") as.numeric(lp[[1]]) else nums(lp[[1]])
for (k in c("oe", "oeciwidth", "cslope", "csciwidth", "cstatciwidth", "sensitivity", "specificity", "threshold", "nbciwidth")) {
  if (!is.null(a[[k]])) args[[k]] <- as.numeric(a[[k]])
}
if (!is.null(a$seed)) args$seed <- as.integer(a$seed)

res <- do.call(pmvalsampsize::pmvalsampsize, args)

tab <- res$results_table
n_final <- as.integer(res$sample_size)
events <- as.numeric(res$events)
crit_rows <- tab[!grepl("^Final", rownames(tab)), , drop = FALSE]
crit_sizes <- as.integer(crit_rows[, 1])  # results_table is a matrix: take the Samp_size column
binding <- rownames(crit_rows)[which.max(crit_sizes)]
# Independent closed-form check of the O/E criterion: n = (1 - phi) / (phi * SE^2).
oe_closed <- ceiling((1 - res$prevalence) / (res$prevalence * res$se_oe^2))
oe_idx <- grep("O/E", rownames(crit_rows), fixed = TRUE)
if (length(oe_idx) == 0) {
  cat("error: the package result has no O/E criterion row\n", file = stderr())
  quit(status = 3)
}
oe_row <- as.integer(crit_rows[oe_idx[1], 1])
if (n_final != max(crit_sizes) || abs(oe_row - as.integer(oe_closed)) > 2) {
  cat(sprintf("error: consistency check failed: final n = %d, largest criterion row = %d, O/E row = %d, closed-form O/E = %d\n",
              n_final, max(crit_sizes), oe_row, as.integer(oe_closed)), file = stderr())
  quit(status = 3)
}

md <- c(
  "# Sample size for external validation of a prediction model (binary outcome)",
  "",
  "Method: Riley et al. precision criteria for O/E, calibration slope, c-statistic (and net benefit when a threshold is given); the largest requirement wins.",
  sprintf("Tool:   pmvalsampsize R package %s", as.character(utils::packageVersion("pmvalsampsize"))),
  sprintf("Inputs: prevalence=%.3f, anticipated c-statistic=%.3f, %s=%s, target 95%% CI widths as passed.",
          as.numeric(a$prevalence), as.numeric(a$cstatistic), names(lp), lp[[1]]),
  "",
  "## Result",
  "",
  capture.output(print(res)),
  "",
  sprintf("Binding criterion: %s. Minimum sample size %d (about %.0f events).", binding, n_final, events),
  sprintf("Closed-form check of the O/E criterion: n = %d (package row: %d).", as.integer(oe_closed), oe_row),
  "",
  "## Reference",
  "Riley, R.D. et al. Minimum sample size for external validation of a clinical prediction model with a binary outcome. Stat Med 40:4230-51 (2021). PMID 34031906.",
  "Riley, R.D. et al. Evaluation of clinical prediction models (part 3): calculating the sample size required for an external validation study. BMJ 384:e074821 (2024). PMID 38253388."
)

if (!is.null(a$out)) {
  dir.create(dirname(a$out), recursive = TRUE, showWarnings = FALSE)
  writeLines(md, a$out)
  cat(sprintf("__CE_POWER__ design=prediction-model-validation total=%d n_per_arm=null file=%s\n", n_final, a$out))
} else {
  cat(md, sep = "\n")
}
