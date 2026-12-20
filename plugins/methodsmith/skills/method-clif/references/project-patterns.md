# CLIF Consortium Project Patterns

Use this reference when designing a new federated study, auditing an existing
repository, or choosing demo/synthetic data. Facts below were read from public
repos under `Common-Longitudinal-ICU-data-Format/*`, `sajor2000/clif-forge`,
and the consortium code audit (2026-10-26), refreshed against `clifpy` 3.0.1
(2026-12). Row-level data was never opened for this document.

## Demo and synthetic data (safe to share)

| Source | Use when |
| --- | --- |
| `CLIF-Project-Template` / `clif_demo` | First-run buddy tests, CI smoke, teaching the four-step pipeline |
| `synthetic_clif` | Hand-prior synthetic tables across core CLIF tables |
| `clif-sensitive-data-demo` | PHI-handling exercises with redacted patterns |
| `sajor2000/clif-forge` (CLIFForge) | Large, empirical-fidelity synthetic cohorts (ICU or whole-hospital), public CI fixtures, agent development; CLIF 2.1 today with a version-agnostic engine |
| `CLIF-MIMIC` / `CLIF-C2D2` | Reference ETL from public critical-care sources into CLIF Parquet |

Never substitute demo data for site validation of disclosure rules or estimator code.

## Federated project layout (copy this)

- Initialize from `CLIF-Project-Template`: `code/` (numbered 01-04), `config/config.json` (gitignored), `guides/`, `utils/`, `output/intermediate_phi/`, `output/final_no_phi/`.
- Pin Python with `uv.lock` and an exact `clifpy` version (current consortium examples use `clifpy==3.0.1`; older repos still resolve 0.2-0.5 — treat stale pins as a migration task).
- Ship code via PR; each site runs locally and returns only `output/final_no_phi/` under the small-cell rule (`n >= 11` patients per reported cell unless a stricter DUA applies).
- Require `BUDDY_TEST_REPORT.md` from an independent site before consortium distribution.
- Name shared artifacts `{SITE_ID}_{descriptor}.{ext}` with the site prefix first.

## Code-to-data and disclosure (fail closed)

Patterns worth copying (seen in VentTRACE, CLIF-latent-cardiogenicshock, quality_of_imv):

- A single `publish()` or export gate that drops identifiers, datetimes, and any cell with at most 10 distinct patients.
- `set -euo pipefail` runner scripts and `uv sync --locked` in README instructions.
- `nbstripout` or marimo notebooks instead of committed `.ipynb` outputs.
- A run manifest: `clifpy` version, CLIF dictionary version, site `timezone`, git SHA, and key parameters (stitch window, SOFA config).

Common failures across ~35 research repos (consortium audit):

- No small-cell enforcement on shared outputs (most projects).
- Config keys or paths incompatible with `clifpy` (`tables_path` without migration, config outside cwd).
- Forked SOFA or outlier modules (1,600+ line copies that no longer match upstream).
- `timezone="UTC"` forced for every site; stripped zones after `clifpy` loads.
- Outlier handling **after** respiratory waterfall (carries implausible values forward).
- Hand SOFA over full stays used as baseline covariates (leakage).
- Committed Parquet, notebook outputs, or min/max in shared JSON summaries.

Route structural drift to `method-clif-audit` and `clifpy` call fixes to `method-clifpy`.

## Domain idioms (where to look)

| Domain | Example repos | Reusable ideas |
| --- | --- | --- |
| Sepsis and shock | `CLIF_sepsis`, `Clinical-implications-of-sepsis-definitions`, `CLIF-epi-of-vaso` | Vasopressor exposure windows, ICD versus culture-based phenotypes, site-stratified Table 1 |
| Respiratory / ventilation | `CLIF_PFvsSF_Performance`, `CLIF_Proning_ICD10_Validation`, `clif_vent_variation` | PaO2/FiO2 versus SpO2/FiO2 performance, proning validation against billing codes, device-mode variation |
| Liberation / mobilization | `CLIF_rule-based-SAT-comparison`, `CLIF-eligibility-for-mobilization` | SAT protocol comparisons, competing-risks mobilization eligibility (`cmprsk` in R templates) |
| ML / RL / federation | `FLAIR`, `OHCA-RL`, `CLIF-sipa-model-training`, `AMIA-Workshop-CLIF-meets-RL`, `EDI_perf_on_clif`, `CLIF_MEDS` | Site-held models, policy evaluation without centralizing trajectories, MEDS-style event sequences for ML |
| Specialty cohorts | `CLIF_hr_transplant_recipient`, `CLIF_icu_readmission` | Narrow ICD cohorts, readmission windows anchored on discharge category |

For formal pooling of site effect estimates, use `method-clif-meta-analysis`; a shared schema does not make estimands comparable.

## Python stack patterns (`clifpy` 3.0.1)

- Prefer `ClifOrchestrator(..., clif_version="3.0")` or config `clif_version: "3.0"` for v3 validation; assert every loaded table has `schema is not None`.
- New analytic work: `calculate_sofa2` / `calculate_sofa2_daily` (normalizes 2.1 and 3.0 device spellings internally). Use legacy `compute_sofa_scores` or `compute_sofa_polars` only to reproduce SOFA-1 publications — they still require 2.1 `IMV`/`NIPPV`/`CPAP` literals.
- Order: cohort IDs → filtered loads → `apply_outlier_handling` → `RespiratorySupport.waterfall()` → wide/hourly → scores.
- Quality: `validate_all()` plus `run_full_dqa` / `generate_text_report` before analysis commits.

## R stack patterns

- `arrow::open_dataset()` + `cast_large_utf8_to_utf8()` before joins (cross-site Arrow quirk).
- Config via template `utils/` loaders; keep patient-level work under approved restricted paths only.
- Table 1: `gtsummary` / `tableone` as in template examples; suppress small cells before writing to `output/final_no_phi/`.

## Quality cockpit and tooling extensions

- `CLIF-TableOne` and `clifpy` DQA supersede deprecated Lighthouse; do not start new Lighthouse workflows.
- Consortium `skills` plugin (`Common-Longitudinal-ICU-data-Format/skills`) can install beside methodsmith — follow the stricter disclosure rule when both are active.
- For synthetic data at scale or custom epidemiology, evaluate CLIFForge (`clif-forge`) instead of expanding hand-rolled generators.

Done when the project's layout, pins, disclosure gate, and analysis idioms match one row above for its domain, or deviations are documented in the README with a named owner.