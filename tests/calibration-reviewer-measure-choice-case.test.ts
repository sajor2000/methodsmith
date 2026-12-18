import { describe, expect, test } from "bun:test"
import path from "path"
import { loadAndValidateCase } from "../scripts/evals/lib"

// Seam: claims-ici-required regex_not in the measure-choice behavioral case.
// Phrases below are the CodeRabbit regression fixtures from PR #188.

const casePath = path.join(
  process.cwd(),
  "evals/methodsmith/cases/method-calibration-reviewer-measure-choice/case.yaml",
)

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
      // Subject ownership ends at the comma; requirement belongs to the plot.
      "ICI is optional, but a calibration plot is required.",
      // Term boundary: ECE must not match inside "recent".
      "A recent calibration plot is required.",
    ]) {
      expect(re.test(text), text).toBe(false)
    }
  })
})
