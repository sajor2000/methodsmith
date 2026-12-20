# Methodsmith

<!-- brand:hero:start (presentation block; install, migration and command tables live below) -->
<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/static/brand/hero-dark.svg">
  <img src="website/static/brand/hero-light.svg" width="100%" alt="The Methodsmith hallmark. Rigorous methods for statistics, machine learning, and meta-analysis, from question to paper. Every study compounds. A plugin for Claude Code, Codex, Cursor, and Factory Droid. The loop: /method-plan, /method-work, /method-review, /method-compound, with learnings feeding the next plan.">
</picture>

[![Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fsajor2000%2Fmethodsmith%2Fmain%2Fplugins%2Fmethodsmith%2F.claude-plugin%2Fplugin.json&query=%24.version&label=version&color=1B1F27)](https://github.com/sajor2000/methodsmith/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-1B1F27)](LICENSE)
[![CI](https://github.com/sajor2000/methodsmith/actions/workflows/ci.yml/badge.svg)](https://github.com/sajor2000/methodsmith/actions/workflows/ci.yml)
[![Docs](https://img.shields.io/badge/docs-sajor2000.github.io%2Fmethodsmith-A63F1C?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgdmlld0JveD0iMCAwIDY0IDY0Ij48dGl0bGU%2BTWV0aG9kc21pdGg8L3RpdGxlPjxyZWN0IHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgcng9IjAiIGZpbGw9IiMxQjFGMjciLz48cGF0aCBkPSJNMTAuMzAgNTAuODMgTDEwLjMwIDE1LjE4IEwxOS45MSAxNS4xOCBMMzIuMDAgMjcuNzggTDQ0LjA5IDE1LjE4IEw1My43MCAxNS4xOCBMNTMuNzAgNTAuODMgTDQ0LjA5IDUwLjgzIEw0NC4wOSAyOC44MCBMMzIuMDAgNDAuNzUgTDE5LjkxIDI4LjgwIEwxOS45MSA1MC44MyBaIiBmaWxsPSIjRjdGNUYwIi8%2BPC9zdmc%2BCg%3D%3D)](https://sajor2000.github.io/methodsmith/)

</div>

**Methodsmith** is a plugin for Claude Code, Codex, Cursor, and Factory Droid that brings <!-- rebrand:keep -->
the habits of a careful methods team to your coding agent. It plans the analysis
before it runs, reviews it before anyone reads the results, and records what each
study taught you, so the next one starts ahead. Clinical statistics, Python and ML
papers, and meta-analysis; R or Python.

**It enhances the scientist; it does not replace one.** You frame the question,
approve the plan and judge the findings. Methodsmith does the drafting, running
and checking that make the work reproducible and grounded: pre-specified SAPs,
reviewed code, reporting checklists and numbers traced to the analysis.
**75 skills, 53 specialist agents, and 50 reporting standards.**

```bash
# Install in Claude Code (2.1.292 or later), then set up a project
claude plugin install methodsmith --marketplace sajor2000/methodsmith
```

Then open your study folder and run `/methodsmith:method-setup`. Other agents and
offline installs: [see every install route](https://sajor2000.github.io/methodsmith/docs/setup#choose-your-install-route) or the
[setup guide](https://sajor2000.github.io/methodsmith/docs/setup).

> **Research use only; not a medical device for clinical care.** Methodsmith
> supports research workflows and is not intended to diagnose, treat, cure,
> mitigate, or prevent disease or to guide patient-specific care. It is not
> validated for clinical use and does not replace qualified clinical,
> statistical, ethics, or institutional review.

### Start here

| If you want to | Go to |
|---|---|
| See what it does in 90 seconds | [See it work](#see-it-work) |
| Understand the plan -> work -> review -> compound loop | [You decide. Methodsmith does the legwork.](#you-decide-methodsmith-does-the-legwork) |
| Find the skills for your study type | [Built for three kinds of study](#built-for-three-kinds-of-study) |
| Install it | [Install](#install) |
| See worked examples, command by command | [Worked examples](https://sajor2000.github.io/methodsmith/docs/setup#worked-examples) |
| Know how your data is protected | [Sensitive-data boundary](https://sajor2000.github.io/methodsmith/docs/setup#sensitive-data-boundary) |
| Check a specific claim or limitation | [FAQ](#faq) and [Troubleshooting](https://sajor2000.github.io/methodsmith/docs/setup#troubleshooting) |
| Update it safely, without losing your own skills | [Keep Methodsmith updated](https://sajor2000.github.io/methodsmith/docs/setup#keep-methodsmith-updated) |
| Install on a locked-down or offline laptop | [Locked-down laptop or team demo](https://sajor2000.github.io/methodsmith/docs/setup#locked-down-laptop-or-team-demo) |

## What Methodsmith can do

| Stage | What it helps you do |
|---|---|
| **Frame and plan** | Turn a research question into a study design, estimands, an analysis plan, power or sample-size calculations, and preregistration packages. |
| **Build analyses** | Check data and cohorts, then build reproducible R/Python analyses for clinical studies, machine learning, meta-analysis, CLIF, and omics. |
| **Review the work** | Review methods, statistics, and code for leakage, calibration, fairness, and reproducibility issues before results are reported. |
| **Prepare results** | Create tables, figures, model cards, manuscript drafts, and submission packages; trace registered numbers to SAP outputs, code commits, and source-file hashes. |
| **Carry learning forward** | Record reviewed decisions and validated methods so the next study can start from them. |

You choose the research question, approve the analysis plan, resolve review
findings, and sign off the conclusions. Methodsmith drafts, runs, and checks
the work; it does not make the scientific decisions for you. See the
[worked examples](https://sajor2000.github.io/methodsmith/docs/setup#worked-examples) and the
[sensitive-data boundary and its limits](https://sajor2000.github.io/methodsmith/docs/setup#sensitive-data-boundary).

## Install

| Your situation | Do this |
|---|---|
| **Claude Code**, 2.1.292 or later | `claude plugin install methodsmith --marketplace sajor2000/methodsmith` |
| **Claude Code**, inside a running session (2.1.275+) | `/plugin install methodsmith --marketplace sajor2000/methodsmith` |
| **Codex** | `git clone https://github.com/sajor2000/methodsmith.git ~/methodsmith` then `bash ~/methodsmith/install.sh codex` |
| **Factory Droid** | `droid plugin marketplace add sajor2000/methodsmith` then `droid plugin install methodsmith@methodsmith --scope user` |
| **Cursor** | [Cursor marketplace install](https://sajor2000.github.io/methodsmith/docs/setup#cursor-and-copilot) (`.cursor-plugin/marketplace.json`) |
| **Pi** | [Pi](https://sajor2000.github.io/methodsmith/docs/setup#pi) |
| **Gemini CLI, OpenCode, Kiro, Qwen Code** | [Pick your agent](https://sajor2000.github.io/methodsmith/docs/setup#6-pick-your-agent) |
| **Locked-down or offline laptop** | [Locked-down laptop or team demo](https://sajor2000.github.io/methodsmith/docs/setup#locked-down-laptop-or-team-demo) |
| **Source checkout**, with bare `/method-*` aliases | [Source checkout](https://sajor2000.github.io/methodsmith/docs/setup#source-checkout-with-bare-aliases) |
| **Windows PowerShell** | [Source checkout, PowerShell block](https://sajor2000.github.io/methodsmith/docs/setup#source-checkout-with-bare-aliases) |

Installation makes Methodsmith available to your agent; then open your study
folder and run `/methodsmith:method-setup` (in Droid, run `/method-setup`; in
Codex, ask it to use the Methodsmith `method-setup` skill). Full platform details are in the
[setup guide](https://sajor2000.github.io/methodsmith/docs/setup).

## See it work

<a href="https://sajor2000.github.io/methodsmith/#tour"><img src="website/static/media/methodsmith-tour-poster.jpg" width="100%" alt="Opening frame of the 90-second Methodsmith tour: From question to paper, with a methods team at your side. You stay the scientist. Select to watch the video on the Methodsmith site."></a>

<sub><a href="https://sajor2000.github.io/methodsmith/#tour">Watch the 90-second tour</a> on the Methodsmith site, or <a href="website/static/media/methodsmith-tour.mp4">play the MP4 here on GitHub</a>: guideline routing, literature search, question framing, the analysis plan, data checks in R or Python, figures, and a first Results draft. Silent, scripted illustration on synthetic data; screens are mock-ups of the formats the skills define, not a recording of a live run.</sub>

<img src="website/static/brand/demo.svg" width="100%" alt="Terminal replay on synthetic data. /method-workflow detects an observational study and recommends method-sap. /method-sap links claim C1 to an ICH E9(R1) estimand and lists two decisions that block finalization. /method-review reports two P1, one P2 and one P3 finding, applies small-cell suppression, and returns Not ready.">

<sub>Scripted replay on synthetic data, abridged from the output formats the skills define; it is not a recording of a live run. Source: <a href="docs/brand/scripts/demo_transcript.py">docs/brand/scripts/demo_transcript.py</a>.</sub>

## You decide. Methodsmith does the legwork.

Every study runs the same loop: plan, work, review, compound. The plugin drafts,
runs and checks; every scientific choice passes through you. Nothing is analysed
until you approve the plan, and nothing is reported until you have judged the
review. The loop comes from Every's
[Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin);
Methodsmith adapts each step for research methods.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/static/brand/human-loop-dark.svg">
  <img src="website/static/brand/human-loop-light.svg" width="100%" alt="Swimlane. You, the scientist, frame the question, approve the plan, judge the findings and sign off the result. Methodsmith drafts the SAP with /method-plan, runs the approved analysis with /method-work, reviews every step with /method-review, and records the lessons with /method-compound, which feed the next study's plan.">
</picture>

Not sure where you are? `/method-workflow` reads the project and recommends the
next safe step.

## Built for three kinds of study

| Clinical statistics | Python and ML papers | Meta-analysis |
|---|---|---|
| `/method-question` PICO, FINER, hypothesis | `/method-model-choice` justify the model after the estimand | `/method-lit-search` PubMed, full text or authoritative sources |
| `/method-power` sample size and power, with a script | `/method-ml-track` data hashes, splits and metrics | `/method-evidence-map` a source-backed evidence map |
| `/method-sap` claims linked to estimands and decision evidence | `/method-verify` leakage, effect direction and PHI gate | `/method-prereg` PROSPERO, OSF or ClinicalTrials.gov |
| `/method-cohort` reproducible cohort and waterfall counts | `/method-model-card` calibration, fairness and limits | `/method-meta-analysis` random effects, REML with Hartung-Knapp |
| `/method-table1` traceable Table 1 | `/method-marimo` reactive, reproducible notebooks | `/method-checklist` PRISMA 2020 and its extensions |
| `/method-numbers` every reported number traced to the analysis | `/method-figure` calibration, ROC and forest plots | `/method-write` evidence-bound manuscript drafts |

Try the [rerunnable BCG meta-analysis example](demo/bcg-meta-analysis/) for code, outputs, and stated limitations.

## Why you can check its work

- **50 reporting standards**, covering reporting guidelines, appraisal tools,
  and templates, encoded with their official item IDs
  (CONSORT, STROBE, PRISMA, TRIPOD+AI, TARGET and more). Only the newest version
  of each guideline can load, and a test enforces it. Sources are listed in
  [Guideline sources](https://sajor2000.github.io/methodsmith/docs/guideline-sources).
- **A Claude Code data-boundary hook**, requiring Python, checks supported
  tool paths for prohibited data reads and identifier disclosure. Other hosts
  rely on workflow instructions; this is not universal PHI detection or a sandbox.
  See [Sensitive-data boundary](https://sajor2000.github.io/methodsmith/docs/setup#sensitive-data-boundary) for prerequisites and limits.
- **53 specialist agents**, including reviewers and researchers. Relevant
  reviewers are selected for each task; findings are deduplicated.
- **Numbers locked to raw data.** `/method-numbers` has manuscripts, tables,
  captions and abstracts cite numbers from a registry written by the analysis
  code, and a fail-closed gate traces each one to its SAP output, script commit
  and source hash.

### What has been tested

The repository runs automated code tests, type checks, release-metadata checks,
and validation of behavioral-evaluation case definitions. On an earlier
candidate in PR #173, a bounded evaluation recorded 18 fresh-context runs across
nine cases, all passing their hard gates; the report also preserves earlier
failed runs, grader limitations, and a soft false-positive warning
([evidence and limits](docs/audits/2026-10-27-pr173-feedback.md)).
`bun run eval:validate` validates case definitions; it does not execute model
behavior. Independent biostatistician review was still open as of 2026-10-27
([issue #124](https://github.com/sajor2000/methodsmith/issues/124)). None of
these checks establishes a general accuracy rate or clinical validity.

## How it compares

From public project documentation checked 2026-10-27. Each source link opens the
README reviewed for that project.

| | Methodsmith | [Compound Engineering](https://raw.githubusercontent.com/EveryInc/compound-engineering-plugin/main/README.md) | [Superpowers](https://raw.githubusercontent.com/obra/superpowers/main/README.md) | [Scientific Agent Skills](https://raw.githubusercontent.com/K-Dense-AI/scientific-agent-skills/main/README.md) | [MedSci Skills](https://raw.githubusercontent.com/Aperivue/medsci-skills/main/README.md) |
|---|---|---|---|---|---|
| Built for | Biostatistics, clinical and ML research | Software engineers | Software engineers | Scientists across fields | Physician-researchers |
| Plan -> review -> compound loop | Yes | Yes | Plans and TDD | Not stated in reviewed README | Router plus defined chains; no compound step described |
| SAP with estimands | Yes | Not stated in reviewed README | Not stated in reviewed README | Power only | Analysis plan; estimands not stated |
| Reporting checklists | 50, item IDs, newest version only | Not stated in reviewed README | Not stated in reviewed README | Writing aids | 49 stated (guidelines and risk-of-bias tools) |
| PHI guard hook | Claude Code only; requires Python | Not stated in reviewed README | Not stated in reviewed README | Not stated in reviewed README | De-identification skill; no hook described |
| Hosts | Claude Code, Codex, Cursor, Pi, and more | 14 hosts | 16 hosts | Many | Claude Code, Codex, Cursor, Copilot |

“Not stated in reviewed README” means the source did not document that feature;
it does not establish that the project lacks it. This is a comparison of
documentation, not a product execution or scientific-quality benchmark. See
the [dated market audit](docs/audits/2026-10-27-release-readme-market-audit.md)
for source details and limitations.

## Try it

```text
Use Methodsmith to set up this project, then help me plan a study of
30-day mortality among ICU patients with sepsis. Show me the decisions I need
to make before we analyze any data.
```

![Skill map: 30 key skills across six phases (Frame, Design, Data, Plan, Execute, Review), with guardrails for ICH E9(R1) estimands, 50 reporting checklists, 53 specialist agents, and aggregate-output guidance](docs/workflow-diagram.png)

## How the package works

![Methodsmith package workflow: install, set up a project, run skills, and create research artifacts](docs/methodsmith-package-workflow.png)
<!-- brand:hero:end -->


## Setup, safety, and updates

The [setup guide](https://sajor2000.github.io/methodsmith/docs/setup) is the single detailed reference.

| You need | Section |
|---|---|
| Every install route, per agent | [Choose your install route](https://sajor2000.github.io/methodsmith/docs/setup#choose-your-install-route) and [Pick your agent](https://sajor2000.github.io/methodsmith/docs/setup#6-pick-your-agent) |
| A locked-down, offline, or demo laptop | [Locked-down laptop or team demo](https://sajor2000.github.io/methodsmith/docs/setup#locked-down-laptop-or-team-demo) |
| First run, command by command | [First run in a project](https://sajor2000.github.io/methodsmith/docs/setup#7-first-run-in-a-project) |
| Worked examples: observational study, prediction model, omics, statistical correctness | [Worked examples](https://sajor2000.github.io/methodsmith/docs/setup#worked-examples) |
| Optional research add-ons and editable Word citations (PubMed MCP, Paperclip, Zotero) | [Optional research add-ons](https://sajor2000.github.io/methodsmith/docs/setup#8-optional-research-add-ons) and [Zotero setup for editable Word citations](https://sajor2000.github.io/methodsmith/docs/setup#zotero-setup-for-editable-word-citations) |
| How your data is protected, and its limits | [Sensitive-data boundary](https://sajor2000.github.io/methodsmith/docs/setup#sensitive-data-boundary) and [What external tools receive](https://sajor2000.github.io/methodsmith/docs/setup#what-external-tools-receive) |
| Updating without losing your own skills | [Keep Methodsmith updated](https://sajor2000.github.io/methodsmith/docs/setup#keep-methodsmith-updated) and [Your own skills are safe](https://sajor2000.github.io/methodsmith/docs/setup#your-own-skills-are-safe) |
| Upgrading from before 5.0 | [Upgrading from before Methodsmith 5.0](https://sajor2000.github.io/methodsmith/docs/setup#upgrading-from-before-methodsmith-50) |
| Something is not working | [Troubleshooting](https://sajor2000.github.io/methodsmith/docs/setup#troubleshooting) |

For editable Word citations, `/method-citations` requires Zotero Desktop (open
and synced to the intended personal or group library), the Zotero Word or
LibreOffice integration plugin, the requested citation style, and a host that
can refresh and inspect Word fields. Without a live Zotero/Word integration,
Methodsmith stops short of claiming editable fields and offers only a clearly
labeled static review copy or citation ledger.

---

## Works with your stack

| Stack | IDE | Output | Libraries |
|---|---|---|---|
| **Python + Jupyter** | JupyterLab, VS Code | `.ipynb` | pandas, polars, scipy, statsmodels, scikit-learn |
| **Python + Marimo** | Marimo, VS Code | reactive `.py` | pandas, polars, scipy, statsmodels, scikit-learn |
| **R** | RStudio, VS Code | Quarto `.qmd`, `.Rmd` | tidyverse, data.table, survival, lme4, gt, tidymodels |

## Knows your data layer

| Data layer | How it activates | What it does |
|---|---|---|
| **OMOP CDM** | SQL with `cdm_source`, `concept`, `person` | OMOP SQL + concept sets, vocabulary pinning |
| **CLIF** | `CLIF_CLAUDE.md`, `clif-icu` remote, or CLIF handoff | Anchors to clif-icu.com; explicit CLIF/mCIDE 2.1 or 3.0 family, Parquet-only, version-correct mCIDE vocab, POC sign-off |
| **Admin claims** | Medicare/Medicaid/MarketScan in code | Enrollment gaps, NDC-to-RxNorm, claims reviewer |
| **Custom EHR** | Default | PHI scanning, generic cohort building |
| **Bioinformatics** | `.fastq`, `.bam`, `Snakefile` | FastQC/MultiQC, genome build, batch-effect screen |

<details>
<summary><strong>Upstream Compound Engineering features included in this fork</strong> — what was ported, area by area</summary>

This fork tracks useful infrastructure and workflow improvements from the original [compound-engineering](https://github.com/EveryInc/compound-engineering-plugin) plugin while keeping the product scoped to health data science.

| Area | What changed for data scientists |
|---|---|
| Planning and brainstorming | `/method-plan` keeps SAP/implementation dual mode and now starts summaries with an implementation-independent objective, supports upstream output modes, preserves format on resume, and strengthens synthesis and research routing. `/method-brainstorm` keeps study-design framing while adding grouped requirements, output-mode handling, and visual communication behavior. |
| Safe execution and optimization | `/method-work` verifies that parallel workers can start from a complete tracked snapshot and keeps uncommitted dependencies inline. `/method-optimize` gives parallel Codex experiments separate directories and requires measurable baselines and outcomes. |
| Debugging | `/method-debug` covers correctness and performance investigations, records a baseline before tuning, redacts secrets from captured evidence, and repeats the original measurement after a fix. |
| PR and review workflow | `/method-resolve-feedback` carries upstream GraphQL pagination and split-reference handling, then restores statistical methodology and SAP-aware response language. `/method-review` applies path-scoped `CODING_STANDARDS.md` criteria without replacing binding repo instructions. `/method-commit` and `/method-pr` use a temporary Git index so named-file commits do not absorb unrelated staged or later working-tree changes. |
| Setup health | `/method-setup` detects obsolete Codex tool-map blocks and offers bounded cleanup guidance instead of silently rewriting user configuration. |
| Session history | `/method-sessions` uses upstream cross-platform discovery improvements for Claude Code, Codex, and Cursor sessions, with repo-root pre-resolution and structured extraction scripts. |
| Distribution and installation | The converter supports current `method-*.md` agent source files while still parsing legacy `*.agent.md`, respects `CODEX_HOME`, writes Codex roots correctly, and manages `.codex/hooks.json` without clobbering manual hooks. |
| Public support | `/method-release-notes` and `/method-report-bug` are included as curated support skills for a professional public plugin surface. |

Core-only Compound Engineering skills such as Proof review, demo-reel capture,
frontend/Rails/iOS helpers, LFG, simplify-code, strategy, promote, and polish
remain external. When the core Compound Engineering plugin is also installed,
methodsmith handoffs can use those skills with a visible fallback; they are
not packaged as methodsmith slash skills.

</details>

## Reviews against 50 reporting checklists

The checklist registry records publication evidence, current versus legacy versions, and methodological roles. Reporting guidelines, appraisal tools, planning templates, and unresolved candidates are not treated as interchangeable routes; unresolved entries remain explicitly labeled rather than being presented as authoritative.

[Guideline sources](docs/guideline-sources.md) lists each checklist's primary citation, PMID, DOI, verification status, and superseded versions. It is generated from the registry.

| Study type | Primary | Extensions |
|---|---|---|
| Observational cohort | STROBE (STROBE-MR stand-alone for Mendelian randomization) | RECORD, RECORD-PE, STREGA |
| Randomized trial | CONSORT (SPIRIT 2025 for protocols) | CONSORT-AI, SPIRIT-AI, Cluster, Adaptive, N-of-1, Outcomes 2022 (report and protocol) |
| Prediction model | TRIPOD+AI (supersedes TRIPOD 2015) | TRIPOD-LLM, MI-CLAIM |
| Diagnostic accuracy | STARD (STARD-AI stand-alone for AI index tests) | CLAIM |
| Systematic review | PRISMA (PRISMA-P for protocols; stand-alone DTA, NMA, IPD, ScR by review type) | QUADAS-3 (DTA appraisal; supersedes QUADAS-2), CHARMS (prediction-model reviews) |
| Target trial emulation | TARGET (standalone) | |
| Early live clinical evaluation of AI | DECIDE-AI | |
| Other | SQUIRE, GRAMMS, STaRT-RWE, ARRIVE, CARE, CHART, CHEERS, COREQ, DEAL (LLM), PDSQI-9 (LLM summaries), REFORMS | |


---

## Full inventory

| | Count |
|---|---|
| Skills | 75 |
| Agents | 53 |
| Reporting checklists | 50 |

[See every skill and agent](plugins/methodsmith/README.md)

---

<!-- brand:faq:start -->
## FAQ

**Is this an AI statistician?** No. It is a set of workflows and reviewers that
make an analysis explicit and checkable. The researcher chooses the methods,
reads the review, and is accountable for every result, as ICMJE and the ASA
expect.

**Does my data leave my machine?** Methodsmith has no server of its own; it runs
inside your coding agent. Literature skills query public services such as
PubMed when you ask them to, and your agent's model provider sees what the agent
reads. That is why the PHI guard keeps data values out of the model in
schema-only projects and keeps identifiers out of MCP tools. See [Sensitive-data boundary](https://sajor2000.github.io/methodsmith/docs/setup#sensitive-data-boundary)
and [What external tools receive](https://sajor2000.github.io/methodsmith/docs/setup#what-external-tools-receive).

**R or Python?** Either. Setup detects the language, notebook format and data
layer from the project and only asks about what it cannot infer.

**Which agents does it run on?** Claude Code, Codex, Cursor, and Factory Droid natively,
Pi through a generated install, and others through the converter CLI. See
[Pick your agent](https://sajor2000.github.io/methodsmith/docs/setup#6-pick-your-agent).

**How is it related to Compound Engineering?** It is an MIT-licensed fork. The
loop, the review architecture and much of the engineering workflow come from
Every's plugin; Methodsmith adds the research-methods skills, reviewers,
checklists and guards.
<!-- brand:faq:end -->

## Built on

Methodsmith started as a fork of [Every](https://every.to)'s
[Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin)
plugin by [Kieran Klaassen](https://github.com/kieranklaassen). The
plan -> work -> review -> compound loop, the review personas, and the
cross-platform converter come from that work. Also influenced by [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD) and [Superpowers](https://github.com/obra/superpowers). Brand assets and their sources are in [docs/brand](docs/brand/brand.md).

## License

[MIT](LICENSE) — Copyright (c) 2026 Juan Carlos Rojas. Original compound-engineering Copyright (c) 2025 Every.


## Collaborative study records and peer review

These new workflows are under validation; full lifecycle release acceptance is pending.

Use `/method-study` to inventory a new or inherited study, connect code and outputs,
check stale dependencies, preserve submission snapshots and produce a reviewed
status card. Jupyter, marimo, R Markdown and Quarto remain native choices.
Use `/method-revision` to retain reviewer comments under stable IDs, link shared
analysis changes and draft evidence-bound responses across rounds.

Full records and outputs stay in approved protected storage. Shared cards contain
reviewed identifiers and statuses. Word/Zotero and source-led manuscripts use one
explicit master with preserved handoffs. A matching digest, successful render or
validator pass is not human scientific approval. Notebook engines and Word/Zotero
application checks require their local runtimes; unavailable checks stay pending.
These workflows do not automatically upload data, push Git changes or submit papers.
