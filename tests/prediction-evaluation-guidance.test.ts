import { describe, expect, test } from "bun:test"
import { mkdtemp, readFile, rm } from "fs/promises"
import os from "os"
import path from "path"

const repoRoot = process.cwd()
const plugin = path.join(repoRoot, "plugins", "methodsmith")

// Starting R and loading ggplot2 takes a second or two on an idle machine and
// much longer on a busy one; Bun's 5-second default made these tests fail
// whenever the suite ran beside other work.
const R_TEST_TIMEOUT_MS = 60_000

// True when the command runs and exits 0. A missing executable (Bun throws ENOENT
// instead of returning a status) counts as "not available" so optional-tool tests skip.
function probeOk(cmd: string[]): boolean {
  try {
    return Bun.spawnSync(cmd).exitCode === 0
  } catch {
    return false
  }
}

async function read(...parts: string[]): Promise<string> {
  return readFile(path.join(plugin, ...parts), "utf8")
}

// Source: Van Calster et al., Lancet Digit Health 2025, PMID 41391983 (core set,
// inadvisable measures); Wynants et al. 2019, PMID 31651317 (thresholds);
// Van Calster et al. 2023, PMID 36829188 (heterogeneity); Riley et al. 2021,
// PMID 34031906 and Collins et al. 2024, PMIDs 38191193/38224968/38253388
// (external validation sample size and evaluation).
describe("prediction-model evaluation guidance", () => {
  test("training protocol states the core set and does not recommend AUPRC", async () => {
    const protocol = await read("skills", "method-model-choice", "references", "performance-evaluation.md")
    const trainingProtocol = await read("skills", "method-model-choice", "references", "ml-training-protocol.md")
    const skill = await read("skills", "method-model-choice", "SKILL.md")
    expect(trainingProtocol).toContain("performance-evaluation.md")
    expect(skill).toContain("references/performance-evaluation.md")
    expect(trainingProtocol).not.toMatch(/AUPRC[^.\n]*is a supplementary/i)
    expect(protocol).toContain("41391983")
    expect(protocol).toMatch(/smoothed \(loess or spline\) calibration plot/i)
    expect(protocol).toMatch(/Risk distribution/)
    expect(protocol).toMatch(/AUPRC and partial AUROC are not recommended/)
    expect(protocol).not.toMatch(/AUPRC[^.\n]*is a supplementary/i)
    expect(protocol).toMatch(/misclassification costs/)
    expect(protocol).toContain("31651317")
    expect(protocol).toContain("36829188")
    expect(protocol).toContain("34031906")
    expect(protocol).toContain("pmvalsampsize")
  })

  test("calibration reviewer carries the measure-choice rules without requiring ICI", async () => {
    const reviewer = await read("agents", "method-calibration-reviewer.md")
    expect(reviewer).toContain("### 10. Measure choice, thresholds, and utility claims")
    expect(reviewer).toMatch(/Do not flag the absence of ICI, ECE, or a ROC curve/)
    expect(reviewer).toMatch(/Do not flag missing confidence intervals on net benefit/)
    for (const category of ["measure-choice", "threshold-selection", "utility-claim-unsupported", "risk-distribution-missing"]) {
      expect(reviewer).toContain(category)
    }
    expect(reviewer).not.toMatch(/Suggest adding ICI/)
  })

  test("model card template drops the default AUPRC row and pairs descriptive classification measures", async () => {
    const template = await read("skills", "method-model-card", "references", "model-card-template.md")
    expect(template).not.toMatch(/\| AUPRC/)
    expect(template).toMatch(/descriptive, with specificity/)
    expect(template).toContain("36829188")
  })

  test("SAP template and gap checklist carry the prediction-model performance plan", async () => {
    const template = await read("skills", "method-plan", "references", "sap-template.md")
    const gaps = await read("skills", "method-plan", "references", "sap-gap-checklist.md")
    expect(template).toContain("### SAP-5.7: Prediction-Model Performance Plan")
    expect(gaps).toContain("Prediction-model performance plan missing (SAP-5.7)")
  })

  test("method-power covers external-validation sample size", async () => {
    const skill = await read("skills", "method-power", "SKILL.md")
    const cheatsheet = await read("skills", "method-power", "references", "formula-cheatsheet.md")
    expect(skill).toContain("pmvalsampsize::pmvalsampsize")
    expect(cheatsheet).toContain("## Prediction model external validation (evaluation)")
    expect(cheatsheet).toContain("38253388")
  })

  test("routing and extraction name TRIPOD-LLM for LLM studies", async () => {
    const question = await read("skills", "method-question", "SKILL.md")
    const extract = await read("skills", "method-extract", "SKILL.md")
    expect(question).toMatch(/TRIPOD-LLM if `llm-based`/)
    expect(extract).toContain("TRIPOD-LLM")
  })
})

describe("decision curve and risk distribution helpers", () => {
  test("net benefit matches the closed form at a threshold", async () => {
    const probe = probeOk(["python3", "-c", "import numpy, matplotlib"])
    if (!probe) return // numpy or matplotlib not installed: skip

    const work = await mkdtemp(path.join(os.tmpdir(), "decision-curve-"))
    try {
      const assets = path.join(plugin, "skills", "method-figure", "assets")
      const script = `
import sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
sys.path.insert(0, ${JSON.stringify(assets)})
import clinical_style as cs

y = np.array([1, 1, 1, 0, 0, 0, 0, 0, 0, 0])
p = np.array([0.9, 0.8, 0.3, 0.6, 0.2, 0.1, 0.1, 0.05, 0.05, 0.02])
t = 0.25
fig, ax = cs.decision_curve_plot(y, p, thresholds=[t], label="Model")
labels = [ln.get_label() for ln in ax.lines]
assert labels == ["Treat all", "Treat none", "Model"], labels
n = len(y)
tp = int(((p >= t) & (y == 1)).sum())
fp = int(((p >= t) & (y == 0)).sum())
odds = t / (1 - t)
expected_model = tp / n - fp / n * odds
expected_all = y.mean() - (1 - y.mean()) * odds
model_y = ax.lines[2].get_ydata()[0]
all_y = ax.lines[0].get_ydata()[0]
assert abs(model_y - expected_model) < 1e-12, (model_y, expected_model)
assert abs(all_y - expected_all) < 1e-12, (all_y, expected_all)
try:
    cs.decision_curve_plot(y, p, thresholds=[1.0])
    raise SystemExit("threshold of 1.0 should be rejected")
except ValueError:
    pass
fig2, ax2 = cs.risk_distribution_plot(y, p)
assert len(ax2.patches) > 0
print("ok")
`
      const proc = Bun.spawnSync(["python3", "-c", script], { cwd: work })
      expect(proc.stderr.toString()).toBe("")
      expect(proc.stdout.toString().trim()).toBe("ok")
    } finally {
      await rm(work, { recursive: true, force: true })
    }
  })
})

describe("R and Python parity for the core evaluation plots", () => {
  const assets = path.join(plugin, "skills", "method-figure", "assets")

  test("the evaluation reference gives an R and a Python tool for every core item", async () => {
    const doc = await read("skills", "method-model-choice", "references", "performance-evaluation.md")
    const table = doc.slice(doc.indexOf("## Tooling by language"))
    for (const tool of [
      "decision_curve_clinical()",
      "decision_curve_plot()",
      "calibration_plot_clinical()",
      "risk_distribution_clinical()",
      "risk_distribution_plot()",
      "pmvalsampsize::pmvalsampsize()",
      "`pmvalsampsize` (PyPI",
    ]) {
      expect(table).toContain(tool)
    }
    const figure = await read("skills", "method-figure", "SKILL.md")
    for (const fn of ["decision_curve_clinical()", "decision_curve_plot()", "risk_distribution_clinical()", "risk_distribution_plot()"]) {
      expect(figure).toContain(fn)
    }
  })

  test("the Python lowess calibration curve tracks a rare outcome and draws a bootstrap band", async () => {
    const probe = probeOk(["python3", "-c", "import numpy, matplotlib, sklearn, statsmodels"])
    if (!probe) return // optional scientific stack not installed: skip

    const script = `
import sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
sys.path.insert(0, ${JSON.stringify(assets)})
import clinical_style as cs

rng = np.random.default_rng(1)
p = 1 / (1 + np.exp(-rng.normal(-2.5, 1.2, 3000)))
y = rng.binomial(1, p)
fig, ax = cs.calibration_plot(y, p, smoother="lowess", ci_boot=30)
curve = [ln for ln in ax.lines if ln.get_label() == "Model (LOWESS)"][0]
yd = np.asarray(curve.get_ydata())
# Robustness iterations flatten a rare binary outcome to zero; the curve must rise with risk.
assert yd.max() > 0.3, yd.max()
assert len(ax.collections) >= 1, len(ax.collections)  # the bootstrap band
print("ok")
`
    const proc = Bun.spawnSync(["python3", "-c", script])
    expect(proc.stderr.toString()).toBe("")
    expect(proc.stdout.toString().trim()).toBe("ok")
  })

  test("the R helpers compute net benefit in closed form and render", async () => {
    const probe = probeOk(["Rscript", "-e", 'quit(status = if (requireNamespace("ggplot2", quietly = TRUE)) 0 else 1)'])
    if (!probe) return // R or ggplot2 not installed: skip

    const script = `
source(${JSON.stringify(path.join(assets, "theme_clinical.R"))})
set.seed(1)
n <- 400
d <- data.frame(risk = plogis(rnorm(n, -1.5, 1)))
d$y <- rbinom(n, 1, d$risk)
t <- 0.25
b <- decision_curve_clinical(d, "y", "risk", thresholds = t)
fl <- d$risk >= t
nb <- sum(fl & d$y == 1) / n - sum(fl & d$y == 0) / n * t / (1 - t)
stopifnot(abs(b$data$nb[b$data$model == "risk"] - nb) < 1e-12)
stopifnot(abs(b$data$nb[b$data$model == "Treat all"] - (mean(d$y) - (1 - mean(d$y)) * t / (1 - t))) < 1e-12)
stopifnot(b$data$nb[b$data$model == "Treat none"] == 0)
res <- try(decision_curve_clinical(d, "y", "risk", thresholds = 1), silent = TRUE)
stopifnot(inherits(res, "try-error"))
out <- tempfile(fileext = ".png")
for (g in list(calibration_plot_clinical(d, "y", "risk"), risk_distribution_clinical(d, "y", "risk"), b)) {
  ggplot2::ggsave(out, g, width = 3.5, height = 3.5, dpi = 50)
  stopifnot(file.exists(out))
}
cat("ok\n")
`
    const proc = Bun.spawnSync(["Rscript", "-e", script])
    expect(proc.stdout.toString().trim()).toBe("ok")
  }, R_TEST_TIMEOUT_MS)
})

describe("evaluation plot helpers reject or repair awkward input", () => {
  const assets = path.join(plugin, "skills", "method-figure", "assets")

  function runPython(body: string): { out: string; err: string } | null {
    if (!probeOk(["python3", "-c", "import numpy, matplotlib"])) return null
    const script = `
import sys, warnings
import numpy as np
import matplotlib
matplotlib.use("Agg")
sys.path.insert(0, ${JSON.stringify(assets)})
import clinical_style as cs
warnings.simplefilter("error")
${body}
`
    const proc = Bun.spawnSync(["python3", "-c", script])
    return { out: proc.stdout.toString().trim(), err: proc.stderr.toString() }
  }

  test("a single-column probability array is flattened, other shapes and length mismatches raise", () => {
    const run = runPython(`
y = [1, 0]
fig, ax = cs.decision_curve_plot(y, [[0.9], [0.1]], thresholds=[0.5])
assert abs(ax.lines[2].get_ydata()[0] - 0.5) < 1e-12, ax.lines[2].get_ydata()
for bad_y, bad_p in (([1, 0, 1], [0.9, 0.1]), ([1, 0], [[0.9, 0.1], [0.1, 0.9]])):
    for fn in (cs.decision_curve_plot, cs.risk_distribution_plot):
        try:
            fn(bad_y, bad_p)
        except ValueError:
            continue
        raise SystemExit(f"{fn.__name__} accepted {bad_y!r}, {bad_p!r}")
print("ok")
`)
    if (run === null) return
    expect(run.err).toBe("")
    expect(run.out).toBe("ok")
  })

  test("overlays keep treat-all over every threshold and survive ax.clear()", () => {
    const run = runPython(`
y = np.array([1, 1, 0, 0, 0, 0, 0, 0, 0, 0])
p = np.array([0.9, 0.4, 0.5, 0.2, 0.1, 0.1, 0.05, 0.05, 0.02, 0.01])
fig, ax = cs.decision_curve_plot(y, p, thresholds=[0.1, 0.2], label="A")
cs.decision_curve_plot(y, p, thresholds=[0.3, 0.4], ax=ax, label="B")
treat_all = [ln for ln in ax.lines if ln.get_label() == "Treat all"]
assert len(treat_all) == 1, len(treat_all)
assert np.allclose(sorted(treat_all[0].get_xdata()), [0.1, 0.2, 0.3, 0.4]), treat_all[0].get_xdata()
cs.decision_curve_plot(y, p, thresholds=[0.1, 0.2], ax=ax, label="C")  # same grid again: no duplicate
assert len([ln for ln in ax.lines if ln.get_label() == "Treat all"]) == 1
ax.clear()
cs.decision_curve_plot(y, p, thresholds=[0.1, 0.2], ax=ax, label="D")
labels = [ln.get_label() for ln in ax.lines]
assert labels[:2] == ["Treat all", "Treat none"], labels
print("ok")
`)
    if (run === null) return
    expect(run.err).toBe("")
    expect(run.out).toBe("ok")
  })

  test("an empty outcome group is reported as absent instead of producing NaN heights", () => {
    const run = runPython(`
fig, ax = cs.risk_distribution_plot([0, 0, 0], [0.1, 0.2, 0.3])
texts = [t.get_text() for t in ax.get_legend().get_texts()]
assert any("Event (n = 0" in t for t in texts), texts
assert all(np.isfinite(p.get_xy()).all() for p in ax.patches)
try:
    cs.risk_distribution_plot([], [])
except ValueError:
    print("ok")
`)
    if (run === null) return
    expect(run.err).toBe("")
    expect(run.out).toBe("ok")
  })

  test("R risk_distribution_clinical and decision_curve_clinical accept a logical outcome", () => {
    const probe = probeOk(["Rscript", "-e", 'quit(status = if (requireNamespace("ggplot2", quietly = TRUE)) 0 else 1)'])
    if (!probe) return
    const script = `
source(${JSON.stringify(path.join(assets, "theme_clinical.R"))})
set.seed(2)
d <- data.frame(risk = plogis(rnorm(200, -1, 1)))
d$y <- rbinom(200, 1, d$risk) == 1
g <- risk_distribution_clinical(d, "y", "risk")
stopifnot(sum(grepl("n = 0", levels(g$data$group))) == 0)
stopifnot(sum(as.integer(table(g$data$group))) == 200)
b <- decision_curve_clinical(d, "y", "risk", thresholds = 0.2)
stopifnot(is.finite(b$data$nb[b$data$model == "risk"]))
cat("ok\n")
`
    const proc = Bun.spawnSync(["Rscript", "-e", script])
    expect(proc.stderr.toString()).not.toContain("Error")
    expect(proc.stdout.toString().trim()).toBe("ok")
  }, R_TEST_TIMEOUT_MS)

  test("R helpers decode a factor outcome by label, not by internal code", () => {
    if (!probeOk(["Rscript", "-e", 'quit(status = if (requireNamespace("ggplot2", quietly = TRUE)) 0 else 1)'])) return
    const script = `
source(${JSON.stringify(path.join(assets, "theme_clinical.R"))})
d <- data.frame(risk = c(0.1, 0.9), y = factor(c(0, 1)))
b <- decision_curve_clinical(d, "y", "risk", thresholds = 0.5)
stopifnot(abs(b$data$nb[b$data$model == "risk"] - 0.5) < 1e-12)
stopifnot(abs(b$data$nb[b$data$model == "Treat all"] - (0.5 - 0.5)) < 1e-12)
g <- risk_distribution_clinical(d, "y", "risk")
stopifnot(identical(as.integer(table(g$data$group)), c(1L, 1L)))
cat("ok\n")
`
    const proc = Bun.spawnSync(["Rscript", "-e", script])
    expect(proc.stderr.toString()).not.toContain("Error")
    expect(proc.stdout.toString().trim()).toBe("ok")
  }, R_TEST_TIMEOUT_MS)

  test("R calibration_plot_clinical stays within loess limits on a very large cohort", () => {
    if (!probeOk(["Rscript", "-e", 'quit(status = if (requireNamespace("ggplot2", quietly = TRUE)) 0 else 1)'])) return
    const script = `
source(${JSON.stringify(path.join(assets, "theme_clinical.R"))})
set.seed(3)
n <- 60000
d <- data.frame(risk = plogis(rnorm(n, -2, 1)))
d$y <- rbinom(n, 1, d$risk)
g <- calibration_plot_clinical(d, "y", "risk")
stopifnot(nrow(g$data) == 100, all(is.finite(g$data$obs)))
cat("ok\n")
`
    const proc = Bun.spawnSync(["Rscript", "-e", script])
    expect(proc.stderr.toString()).not.toContain("Error")
    expect(proc.stdout.toString().trim()).toBe("ok")
  }, R_TEST_TIMEOUT_MS)
})

describe("external-validation sample-size runners", () => {
  const scripts = path.join(plugin, "skills", "method-power", "scripts")
  const example = ["--prevalence", "0.43", "--cstatistic", "0.77", "--lpbeta", "1.33,1.75", "--oeciwidth", "0.12", "--csciwidth", "0.30", "--cstatciwidth", "0.10"]

  test("the guidance converts interval widths to standard errors and names a completion check", async () => {
    const cheatsheet = await read("skills", "method-power", "references", "formula-cheatsheet.md")
    const skill = await read("skills", "method-power", "SKILL.md")
    expect(cheatsheet).toMatch(/SE = width \/ \(2 \* 1\.96\)/)
    expect(cheatsheet).toMatch(/not 0\.20 wide/)
    expect(cheatsheet).toMatch(/n = \(1 - phi\) \/ \(phi \* SE\(ln O:E\)\^2\)/)
    expect(skill).toContain("pmvalsampsize_runner.py")
    expect(skill).toContain("pmvalsampsize_runner.R")
    expect(skill).toMatch(/Completion check \(all designs except external validation\)/)
    expect(skill).toMatch(/completion check for this design is different/)
  })

  test("each runner stops with a clear message and never installs when its package is missing", async () => {
    const rSource = await readFile(path.join(scripts, "pmvalsampsize_runner.R"), "utf8")
    const pySource = await readFile(path.join(scripts, "pmvalsampsize_runner.py"), "utf8")
    expect(rSource).toContain("requireNamespace(\"pmvalsampsize\", quietly = TRUE)")
    expect(rSource).not.toMatch(/install\.packages\(["'][^)]*\)\s*$/m)
    expect(pySource).toContain("never installs")
    expect(pySource).not.toMatch(/subprocess|pip\.main|os\.system/)
  })

  test("the Python runner reproduces the worked example and its closed-form O/E check", async () => {
    if (!probeOk(["python3", "-c", "import pmvalsampsize"])) return // optional package
    const work = await mkdtemp(path.join(os.tmpdir(), "pmval-py-"))
    try {
      const out = path.join(work, "summary.md")
      const proc = Bun.spawnSync(["python3", path.join(scripts, "pmvalsampsize_runner.py"), ...example, "--out", out])
      expect(proc.stdout.toString().trim()).toBe(`__CE_POWER__ design=prediction-model-validation total=1416 n_per_arm=null file=${out}`)
      const summary = await readFile(out, "utf8")
      expect(summary).toContain("Binding criterion: Criteria 1 - O/E")
      expect(summary).toContain("Closed-form check of the O/E criterion: n = 1416 (package row: 1416)")
    } finally {
      await rm(work, { recursive: true, force: true })
    }
  })

  test("the R runner reproduces the worked example and its closed-form O/E check", async () => {
    const probe = probeOk(["Rscript", "-e", 'quit(status = if (requireNamespace("pmvalsampsize", quietly = TRUE)) 0 else 1)'])
    if (!probe) return // optional package
    const work = await mkdtemp(path.join(os.tmpdir(), "pmval-r-"))
    try {
      const out = path.join(work, "summary.md")
      const proc = Bun.spawnSync(["Rscript", path.join(scripts, "pmvalsampsize_runner.R"), ...example, "--out", out])
      expect(proc.stdout.toString().trim()).toBe(`__CE_POWER__ design=prediction-model-validation total=1416 n_per_arm=null file=${out}`)
      const summary = await readFile(out, "utf8")
      expect(summary).toContain("Closed-form check of the O/E criterion: n = 1416 (package row: 1416)")
    } finally {
      await rm(work, { recursive: true, force: true })
    }
  }, R_TEST_TIMEOUT_MS)

  test("both runners accept a result where the calibration-slope criterion binds", async () => {
    const slopeBinds = example.map((v, i) => (example[i - 1] === "--csciwidth" ? "0.20" : v))
    const runs: string[][] = []
    if (probeOk(["python3", "-c", "import pmvalsampsize"])) runs.push(["python3", path.join(scripts, "pmvalsampsize_runner.py")])
    if (probeOk(["Rscript", "-e", 'quit(status = if (requireNamespace("pmvalsampsize", quietly = TRUE)) 0 else 1)'])) {
      runs.push(["Rscript", path.join(scripts, "pmvalsampsize_runner.R")])
    }
    for (const run of runs) {
      const work = await mkdtemp(path.join(os.tmpdir(), "pmval-slope-"))
      try {
        const out = path.join(work, "summary.md")
        const proc = Bun.spawnSync([...run, ...slopeBinds, "--out", out])
        expect(proc.exitCode).toBe(0)
        expect(proc.stderr.toString()).not.toContain("consistency check failed")
        const summary = await readFile(out, "utf8")
        expect(summary).toContain("Binding criterion: Criteria 2 - C-slope")
        expect(summary).toMatch(/Minimum sample size 213[56]/)
      } finally {
        await rm(work, { recursive: true, force: true })
      }
    }
  }, R_TEST_TIMEOUT_MS)

  test("both runners reject a missing or doubled linear-predictor specification", async () => {
    if (probeOk(["python3", "-c", "import pmvalsampsize"])) {
      const proc = Bun.spawnSync(["python3", path.join(scripts, "pmvalsampsize_runner.py"), "--prevalence", "0.4", "--cstatistic", "0.75"])
      expect(proc.exitCode).toBe(2)
      expect(proc.stderr.toString()).toContain("exactly one of --lpnormal, --lpbeta, --lpcstat")
    }
    if (probeOk(["Rscript", "-e", 'quit(status = if (requireNamespace("pmvalsampsize", quietly = TRUE)) 0 else 1)'])) {
      const proc = Bun.spawnSync(["Rscript", path.join(scripts, "pmvalsampsize_runner.R"), "--prevalence", "0.4", "--cstatistic", "0.75"])
      expect(proc.exitCode).toBe(2)
      expect(proc.stderr.toString()).toContain("exactly one of --lpnormal, --lpbeta, --lpcstat")
    }
  }, R_TEST_TIMEOUT_MS)
})

describe("review-hardened guidance stays consistent across files", () => {
  test("classification is statistical performance; only clinical utility is decision-analytical", async () => {
    const doc = await read("skills", "method-model-choice", "references", "performance-evaluation.md")
    expect(doc).not.toMatch(/decision-analytical performance \(classification and clinical utility\)/)
    expect(doc).toMatch(/statistical performance \(discrimination, calibration, overall performance, and classification\)/)
    expect(doc).toMatch(/only clinical utility[^.]*misclassification costs/i)
  })

  test("the cost scorer, not the decision curve, sets an alert threshold", async () => {
    const doc = await read("skills", "method-model-choice", "references", "performance-evaluation.md")
    expect(doc).not.toMatch(/from the decision curve or a prespecified cost scorer/)
    expect(doc).toMatch(/costs fixed before tuning/)
  })

  test("the slope-only internal-validation exception is carried into every file that requires a plot", async () => {
    const files = [
      ["skills", "method-model-choice", "references", "performance-evaluation.md"],
      ["skills", "method-model-choice", "references", "ml-training-protocol.md"],
      ["skills", "method-model-choice", "references", "ml-prediction-decisions.md"],
      ["agents", "method-calibration-reviewer.md"],
      ["skills", "method-review", "references", "tripod-ai-checklist.md"],
    ] as const
    for (const file of files) {
      const text = await read(...file)
      expect(text).toMatch(/internal validation[^.\n]*slope|slope[^.\n]*internal validation/i)
    }
    const reviewer = await read("agents", "method-calibration-reviewer.md")
    expect(reviewer).toMatch(/No calibration plot at all \(for external validation/)
  })

  test("SAP-5.7 applies the binary-risk measures only to binary-risk models", async () => {
    const template = await read("skills", "method-plan", "references", "sap-template.md")
    const gaps = await read("skills", "method-plan", "references", "sap-gap-checklist.md")
    for (const text of [template, gaps]) {
      expect(text).toMatch(/binary-risk/)
      expect(text).toMatch(/continuous|survival|other outcomes/i)
    }
  })

  test("TRIPOD-LLM item 7c separates class-only outputs from predicted risks", async () => {
    const llm = await read("skills", "method-review", "references", "tripod-llm-checklist.md")
    expect(llm).toMatch(/class-only/)
    expect(llm).toMatch(/only when (?:the LLM|it) (?:reports|returns|outputs) predicted risks/i)
  })

  test("a utility assessment does not excuse a headline F1 or accuracy, and grouped points suffice in small samples", async () => {
    const llm = await read("skills", "method-review", "references", "tripod-llm-checklist.md")
    expect(llm).toMatch(/no headline F1 or accuracy \(a utility assessment does not excuse them\)/)
    expect(llm).not.toMatch(/without a utility assessment/)
    expect(llm).toMatch(/stays valid for generative tasks/)
    const reviewer = await read("agents", "method-calibration-reviewer.md")
    expect(reviewer).toMatch(/sample supports a flexible curve/)
    const ai = await read("skills", "method-review", "references", "tripod-ai-checklist.md")
    expect(ai).toMatch(/internal: slope suffices/)
  })
})
