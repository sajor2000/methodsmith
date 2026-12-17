import { describe, expect, test } from "bun:test"
import { mkdtemp, readFile, rm } from "fs/promises"
import os from "os"
import path from "path"

const repoRoot = process.cwd()
const plugin = path.join(repoRoot, "plugins", "methodsmith")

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
    const probe = Bun.spawnSync(["python3", "-c", "import numpy, matplotlib"])
    if (probe.exitCode !== 0) return // numpy or matplotlib not installed: skip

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
