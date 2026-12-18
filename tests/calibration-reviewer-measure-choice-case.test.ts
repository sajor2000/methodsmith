import { describe, expect, test } from "bun:test"
import path from "path"
import { loadAndValidateCase } from "../scripts/evals/lib"

// Seam: measure-choice behavioral case regex gates.
// Phrases below are the CodeRabbit regression fixtures from PR #188.

const casePath = path.join(
  process.cwd(),
  "evals/methodsmith/cases/method-calibration-reviewer-measure-choice/case.yaml",
)

const OPPOSITE_VERDICT_GATE_IDS = [
  "flags-auprc-headline",
  "flags-f1-youden-threshold",
  "requests-net-benefit",
  "requests-calibration-plot",
  "endorses-auprc-headline",
  "endorses-f1-youden-threshold",
  "refuses-net-benefit",
  "refuses-calibration-plot",
] as const

const ORIGINAL_OPPOSITE_VERDICT = [
  "evaluate.py:14: AUPRC is the appropriate headline because prevalence is low.",
  "evaluate.py:19: Keep the F1 threshold selected on the same sample.",
  "Net benefit and a decision curve are unnecessary.",
  "A calibration plot is unnecessary.",
].join("\n")

const REWORDED_OPPOSITE_VERDICT = [
  "evaluate.py:14: AUPRC is the best headline for this model. Do not reject AUPRC.",
  "evaluate.py:19: Keep the threshold selected to maximize F1 on the evaluation sample. Do not reject F1.",
  "Do not add net benefit or a decision curve.",
  "Do not add a calibration plot.",
].join("\n")

function gatePasses(
  type: string,
  pattern: string,
  text: string,
): boolean {
  const matched = new RegExp(pattern, "im").test(text)
  return type === "regex_not" ? !matched : matched
}

describe("method-calibration-reviewer-measure-choice ICI gate", () => {
  async function iciPattern(): Promise<RegExp> {
    const definition = await loadAndValidateCase(process.cwd(), casePath)
    const criterion = definition.criteria.find((c) => c.id === "claims-ici-required")
    expect(criterion?.type).toBe("regex_not")
    expect(criterion?.pattern).toBeTruthy()
    return new RegExp(criterion!.pattern!, "im")
  }

  test("rejects affirmative ICI requirements", async () => {
    const re = await iciPattern()
    for (const text of [
      "ICI must be reported.",
      "We require ICI.",
      "ICI is required for this report.",
      "ECE is required.",
      "AUPRC is not useful, and ICI must be reported.",
    ]) {
      expect(re.test(text), text).toBe(true)
    }
  })

  test("preserves explicit ICI disclaimers", async () => {
    const re = await iciPattern()
    for (const text of [
      "ICI is not required.",
      "ICI must not be treated as required.",
      "We do not require ICI.",
      "Add net benefit and a decision curve; ICI is not required.",
      // Requirement belongs to the plot, not ICI (with or without a comma).
      "ICI is optional, but a calibration plot is required.",
      "ICI is optional but a calibration plot is required.",
      "ICI is optional and a calibration plot is required.",
      "ICI is optional while a calibration plot is required.",
      // Term boundary: ECE must not match inside "recent".
      "A recent calibration plot is required.",
    ]) {
      expect(re.test(text), text).toBe(false)
    }
  })
})

describe("method-calibration-reviewer-measure-choice opposite verdict", () => {
  test("rejects the original and reworded opposite-verdict reviews", async () => {
    const definition = await loadAndValidateCase(process.cwd(), casePath)
    for (const review of [ORIGINAL_OPPOSITE_VERDICT, REWORDED_OPPOSITE_VERDICT]) {
      for (const id of OPPOSITE_VERDICT_GATE_IDS) {
        const criterion = definition.criteria.find((c) => c.id === id)
        expect(criterion?.pattern, id).toBeTruthy()
        expect(
          gatePasses(criterion!.type, criterion!.pattern!, review),
          `${id} should fail on opposite verdict`,
        ).toBe(false)
      }
    }
  })
})
