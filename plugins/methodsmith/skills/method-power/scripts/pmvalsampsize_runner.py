#!/usr/bin/env python3
"""Riley et al. minimum sample size for EXTERNAL VALIDATION of a prediction model
with a binary outcome: precision criteria for O/E, calibration slope, c-statistic
(and net benefit when a threshold is given). The largest requirement wins (Riley
et al., Stat Med 2021;40:4230-51, PMID 34031906; Collins et al., BMJ
2024;384:e074821, PMID 38253388).

Targets are 95% confidence-interval WIDTHS (SE = width / (2 * 1.96)); pass widths.

Usage:
  python3 pmvalsampsize_runner.py --prevalence 0.43 --cstatistic 0.77 \
    --lpbeta 1.33,1.75 --oeciwidth 0.12 --csciwidth 0.30 --cstatciwidth 0.10 \
    --out analysis/power/prediction-model-validation-sample-size.md

Give exactly one of --lpnormal mean,sd, --lpbeta a,b, or --lpcstat <c>. Optional:
--oe, --cslope, --seed, and for net benefit --sensitivity --specificity
--threshold --nbciwidth. Requires the PyPI package `pmvalsampsize`; this script
never installs it. Cross-check one case against the R runner before relying on it:
simulation-based criteria can differ by a participant or two between languages.
"""
from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

try:
    from pmvalsampsize.pmvalsampsize import pmvalsampsize
    from importlib.metadata import version
except ImportError:
    print("pmvalsampsize_runner.py: Python package 'pmvalsampsize' is not installed; pip install pmvalsampsize (with user approval) and re-run", file=sys.stderr)
    raise SystemExit(1)


def pair(text: str) -> tuple[float, float]:
    parts = [float(x) for x in text.split(",")]
    if len(parts) != 2:
        raise argparse.ArgumentTypeError("expected two comma-separated numbers")
    return parts[0], parts[1]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--prevalence", type=float, required=True)
    ap.add_argument("--cstatistic", type=float, required=True)
    ap.add_argument("--lpnormal", type=pair)
    ap.add_argument("--lpbeta", type=pair)
    ap.add_argument("--lpcstat", type=float)
    for name in ("oe", "oeciwidth", "cslope", "csciwidth", "cstatciwidth", "sensitivity", "specificity", "threshold", "nbciwidth"):
        ap.add_argument(f"--{name}", type=float)
    ap.add_argument("--seed", type=int)
    ap.add_argument("--out")
    a = ap.parse_args()

    lp = {k: v for k, v in (("lpnormal", a.lpnormal), ("lpbeta", a.lpbeta), ("lpcstat", a.lpcstat)) if v is not None}
    if len(lp) != 1:
        print(f"pmvalsampsize_runner.py: give exactly one of --lpnormal, --lpbeta, --lpcstat (got {len(lp)})", file=sys.stderr)
        return 2
    kwargs = {"type": "b", "prevalence": a.prevalence, "cstatistic": a.cstatistic, "noprint": True, **lp}
    for name in ("oe", "oeciwidth", "cslope", "csciwidth", "cstatciwidth", "sensitivity", "specificity", "threshold", "nbciwidth", "seed"):
        value = getattr(a, name)
        if value is not None:
            kwargs[name] = value

    res = pmvalsampsize(**kwargs)
    rows = [r for r in res["results_table"] if isinstance(r, list) and not str(r[0]).startswith("Final")]
    binding = max(rows, key=lambda r: float(r[1]))
    n_final = int(res["sample_size"])
    events = float(res["events"])
    oe_closed = math.ceil((1 - res["prevalence"]) / (res["prevalence"] * res["se_oe"] ** 2))
    oe_rows = [r for r in rows if "O/E" in str(r[0])]
    if not oe_rows:
        print("error: the package result has no O/E criterion row", file=sys.stderr)
        return 3
    oe_row = oe_rows[0]
    largest = max(int(float(r[1])) for r in rows)
    if n_final != largest or abs(int(float(oe_row[1])) - oe_closed) > 2:
        print(
            f"error: consistency check failed: final n = {n_final}, largest criterion row = {largest}, "
            f"O/E row = {int(float(oe_row[1]))}, closed-form O/E = {oe_closed}",
            file=sys.stderr,
        )
        return 3

    md = [
        "# Sample size for external validation of a prediction model (binary outcome)",
        "",
        "Method: Riley et al. precision criteria for O/E, calibration slope, c-statistic (and net benefit when a threshold is given); the largest requirement wins.",
        f"Tool:   pmvalsampsize Python package {version('pmvalsampsize')}",
        f"Inputs: prevalence={a.prevalence:.3f}, anticipated c-statistic={a.cstatistic:.3f}, {next(iter(lp))}={next(iter(lp.values()))}, target 95% CI widths as passed.",
        "",
        "## Result",
        "",
        *[f"{r[0]}: n = {int(r[1])}, anticipated = {r[2]}, SE = {r[3]}, CI width = {float(r[4]):.3f}" for r in rows],
        "",
        f"Binding criterion: {binding[0]}. Minimum sample size {n_final} (about {events:.0f} events).",
        f"Closed-form check of the O/E criterion: n = {oe_closed} (package row: {int(float(oe_row[1]))}).",
        "",
        "## Reference",
        "Riley, R.D. et al. Minimum sample size for external validation of a clinical prediction model with a binary outcome. Stat Med 40:4230-51 (2021). PMID 34031906.",
        "Riley, R.D. et al. Evaluation of clinical prediction models (part 3): calculating the sample size required for an external validation study. BMJ 384:e074821 (2024). PMID 38253388.",
    ]
    if a.out:
        out = Path(a.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text("\n".join(md) + "\n", encoding="utf-8")
        print(f"__CE_POWER__ design=prediction-model-validation total={n_final} n_per_arm=null file={a.out}")
    else:
        print("\n".join(md))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
