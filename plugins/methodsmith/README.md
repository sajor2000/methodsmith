# Methodsmith

**Rigorous methods, from question to paper. Every study compounds.**

Methodsmith is a research plugin for coding agents. Plan the study, build
reproducible R and Python analyses, review the methods, and trace reported
numbers to their analysis code. Built for clinical statistics, machine learning,
and meta-analysis. Your team keeps scientific judgment and responsibility for
the results.

**75 skills · 53 specialist agents · 50 reporting standards.** Works with Claude
Code, Codex, Factory Droid, Pi, Gemini CLI, OpenCode, Kiro, and Qwen Code.

> **Research use only; not a medical device for clinical care.** Methodsmith
> supports research workflows and is not intended to diagnose, treat, cure,
> mitigate, or prevent disease or to guide patient-specific care. It is not
> validated for clinical use and does not replace qualified clinical,
> statistical, ethics, or institutional review.

[Read the full setup guide](https://sajor2000.github.io/methodsmith/docs/setup) ·
[Upgrade from ce-datascience](https://sajor2000.github.io/methodsmith/docs/setup#moving-from-ce-datascience) <!-- rebrand:keep -->

From a terminal with Claude Code 2.1.292 or later:

```bash
claude plugin install methodsmith --marketplace sajor2000/methodsmith
```

Open your study folder, start Claude Code, and run
`/methodsmith:method-setup`, then `/methodsmith:method-workflow`.
For Codex, other agents, Windows, or approved offline installs, use the
[setup guide](https://sajor2000.github.io/methodsmith/docs/setup).

## How It Works

Methodsmith makes a human-led loop explicit: **plan -> work -> review -> compound**.
Your team frames the question, approves the plan, judges findings, and chooses
what to carry forward. The agent drafts, checks, and documents the work; validated
lessons make the next study stronger.

![Methodsmith package workflow: install, set up a project, run skills, and create research artifacts](../../docs/methodsmith-package-workflow.png)

![Steps for using Methodsmith setup, workflow, and task-specific slash commands](../../docs/methodsmith-skill-commands.png)

[See who decides what](https://sajor2000.github.io/methodsmith/#decide)

## Setup, safety, and updates

The [setup guide](https://sajor2000.github.io/methodsmith/docs/setup) is the single detailed reference.

| You need | Section |
|---|---|
| Every install route, per agent | [Choose your install route](https://sajor2000.github.io/methodsmith/docs/setup#choose-your-install-route) |
| First run and the safety gates in current workflows | [First run in a project](https://sajor2000.github.io/methodsmith/docs/setup#7-first-run-in-a-project) |
| Optional research add-ons (PubMed MCP, Paperclip) | [Optional research add-ons](https://sajor2000.github.io/methodsmith/docs/setup#8-optional-research-add-ons) |
| Editable Word citations (Zotero Desktop + Word plugin) | [Zotero setup for editable Word citations](https://sajor2000.github.io/methodsmith/docs/setup#zotero-setup-for-editable-word-citations) |
| How your data is protected, and what external tools receive | [Sensitive-data boundary](https://sajor2000.github.io/methodsmith/docs/setup#sensitive-data-boundary) |
| Updating without losing your own skills | [Keep Methodsmith updated](https://sajor2000.github.io/methodsmith/docs/setup#keep-methodsmith-updated) and [Your own skills are safe](https://sajor2000.github.io/methodsmith/docs/setup#your-own-skills-are-safe) |
| Moving from `ce-datascience` | [Moving from ce-datascience](https://sajor2000.github.io/methodsmith/docs/setup#moving-from-ce-datascience) <!-- rebrand:keep --> |
| Something is not working | [Troubleshooting](https://sajor2000.github.io/methodsmith/docs/setup#troubleshooting) |

Editable Word citations via `/method-citations` require Zotero Desktop, the
Zotero Word or LibreOffice integration, access to the intended Zotero library or
group, the target citation style, and a host that can refresh and inspect Word
fields; without them, Methodsmith delivers only a clearly labeled static review
copy or citation ledger.

## Components

| Component | Count |
|-----------|-------|
| Agents | 53 |
| Skills | 75 |

Publication workflows use shared artifact registries and publication profiles so tables, figures, manuscript packages, registry exports, review packs, and signoff ledgers stay consistent. The initial publication profiles are JAMA and generic biomedical.

## Platform Support

The plugin is authored once and distributed across Claude Code, Codex, Factory Droid, Pi, Gemini CLI, OpenCode, Kiro, and Qwen Code.

- Claude Code loads the plugin directly from `plugins/methodsmith`.
- Claude Code plugin commands and skills are namespaced as `/methodsmith:method-*`; install optional local aliases for bare `/method-*` demo UX.
- Codex should use native plugin install for skills plus the Bun `--to codex` agent bridge for generated agents. Set `CODEX_HOME` and pass the same value to `--codex-home` when installing into a non-default Codex profile.
- Codex locked-down installs can use `methodsmith-codex-local.zip` plus `install-codex-offline.sh` to copy local marketplace metadata, the native plugin under `.codex/plugins/methodsmith`, and bridge agents without Bun.
- Full standalone Codex installs are supported with `--include-skills`; this mode writes generated skills and agents, plus managed `.codex/hooks.json` entries for plugins that declare hooks (Methodsmith declares only the Claude Code data-boundary guard, which exits immediately under Codex), without deleting manual or other-plugin hooks.
- Pi, Gemini CLI, OpenCode, and Kiro are generated by the shared converter. Use `--output /path/to/workspace` for workspace-based targets, and avoid naming an OpenCode workspace output directory literally `opencode` unless a flat global-style layout is intended.
- Qwen Code uses its native extension installer, which can consume Claude marketplace plugins directly; it is not a generated `--to qwen` converter target.

Common generated install commands, run from the repo root:

```bash
bun run src/index.ts install ./plugins/methodsmith --to codex --codex-home "$CODEX_HOME"
bun run src/index.ts install ./plugins/methodsmith --to codex --codex-home "$CODEX_HOME" --include-skills
bun run src/index.ts install ./plugins/methodsmith --to opencode --output /path/to/workspace
bun run src/index.ts install ./plugins/methodsmith --to gemini --output /path/to/gemini-workspace
bun run src/index.ts install ./plugins/methodsmith --to kiro --output /path/to/kiro-workspace
bun run src/index.ts install ./plugins/methodsmith --to pi --pi-home "$HOME/.pi/agent"
```

## Upstream Compound Engineering Feature Ports

The current plugin selectively ports useful features from the original compound-engineering plugin and adapts them to health data science:

| Upstream area | methodsmith behavior |
|---------------|-------------------------|
| Planning and brainstorming | `/method-plan` keeps SAP mode and implementation-plan mode while starting summaries with an implementation-independent objective, preserving format on resume, and strengthening output handling, research routing, and synthesis. `/method-brainstorm` keeps PICO/PECO and study-design framing while adding grouped requirements, visual communication behavior, and output-mode handling. |
| Work and optimization | `/method-work` verifies tracked snapshots before parallel worktree execution and keeps tasks with uncommitted dependencies inline. `/method-optimize` isolates parallel Codex experiments by directory and requires a recorded baseline and measurable outcome. |
| Debugging | `/method-debug` supports correctness and performance investigations, redacts secrets from evidence, and repeats the original measurement after a fix. |
| PR feedback resolution | `method-resolve-feedback` carries GraphQL pagination and split-reference handling, then frames replies around statistical methodology, SAP drift, reproducibility, reporting checklists, and clinical/health data review threads. |
| Sessions | `/method-sessions` searches Claude Code, Codex, and Cursor histories with repo-root pre-resolution, session discovery, skeleton extraction, metadata extraction, and error extraction helpers. |
| Git and review workflow | `method-review` applies path-scoped `CODING_STANDARDS.md` alongside binding repo instructions. `method-commit` and `method-pr` use an isolated temporary Git index for named-file commits, preserving unrelated staged and working-tree changes while honoring publishing gates. |
| Setup health | `/method-setup` detects obsolete Codex tool-map blocks and offers approved cleanup guidance without silently rewriting user configuration. |
| Public support | `/method-release-notes` and `/method-report-bug` are included so users can answer version-specific questions and file structured bug reports from the public plugin surface. |
| Target compatibility | Agent sources use current `method-*.md` filenames; legacy `*.agent.md` parsing remains supported. Codex installs respect `CODEX_HOME`, support native-plugin agent bridge and standalone modes, and preserve manual/other-plugin hooks during managed hook writes. |

The curated upstream refresh includes portable continuity as `/method-handoff`. PR monitoring (`ce-babysit-pr`) and maintainer corpus retuning (`ce-retune`) were removed as outside the data-science scope. Deferred upstream-only skills remain intentionally out of scope: Rails, frontend, browser/Xcode, Slack command workflows, product-pulse, dogfood, LFG, agent-native architecture/audit, demo-reel, Proof, simplify-code, strategy, promotion, and polish workflows. The upstream multi-provider cross-model runner and `/ce-pov` remain deferred until Methodsmith has a trusted serving-route attestation contract.

### Coexisting with compound-engineering

Methodsmith and the upstream compound-engineering plugin can be enabled
together. Since 5.0 every Methodsmith command starts with `method-`, so no
command name clashes with an upstream `method-*` command. Both plugins still cover
some of the same requests, such as "plan this". Methodsmith descriptions name
their data-science scope (SAPs, analysis code, PHI) to help the model choose.
For a deterministic choice, invoke the command by name (`/method-plan` or
`/methodsmith:method-plan`), or disable the plugin you do not need for the
project with `/plugin`. Claude Code's `skillOverrides` setting does not apply to
plugin skills.

### Commands removed before 5.0

These commands no longer exist. Installs made with the CLI remove the stale copies on upgrade; marketplace installs drop them when the plugin updates.

| Removed | Use instead |
|---|---|
| `/ce-r-review`, `/ce-r-tidyverse`, `/ce-r-targets`, `/ce-r-package-development`, `/ce-r-package-testing`, `/ce-r-cran`, `/ce-r-performance`, `/ce-r-event-studies` | `/method-r` (routes to the same guidance under `references/`) |
| `/ce-fabric-coding`, `/ce-fabric-kql`, `/ce-fabric-ml`, `/ce-fabric-pipelines`, `/ce-fabric-semantic-models` | `/method-fabric` |
| `/ce-retune` | The upstream compound-engineering plugin's retune workflow (maintainer tooling) |
| `/ce-babysit-pr` | Your agent's own PR watching, or the upstream compound-engineering plugin |

Figure manifests that set `style_profile: jama` still validate; the default profile is now `clinical-standard`.

## Skills

### Core Workflow

The compound engineering loop adapted for data science: hypothesize, design study, execute analysis, review methods, document learnings.

| Skill | Description |
|-------|-------------|
| `/method-ideate` | Big-picture ideation: generate and evaluate research ideas, then route into brainstorming |
| `/method-brainstorm` | Interactive study design exploration with PICO/PECO probes, grouped requirements, visual communication, and Markdown/HTML output modes before planning |
| `/method-grill` | Stress-test a research project one question at a time (goal, hypothesis, data, proposed analysis, target journal, audience) with a recommended answer for each, saving decisions and ranked risks to `docs/brainstorms/` |
| `/method-question` | Harden a fuzzy study idea into structured PICO + FINER + PubMed query at `analysis/research-question.yaml` |
| `/method-plan` | Create the canonical versioned SAP or technical implementation plan with an implementation-independent objective, ICH E9(R1) estimands (SAP-1.4) and RCT minimum content in SAP mode, Markdown/HTML output modes, and format-preserving resume |
| `/method-sap` | Deepen complex clinical or observational SAPs with a claim-to-dataset schema, ICH E9(R1) estimands, diagnostics, and decision evidence without creating a competing plan or workbook |
| `/method-model-choice` | Choose, evidence-ground, and scaffold the primary statistical model—including mixed/random effects, causal, prediction, Bayesian, survival, and meta-analysis branches—in the detected R or Python stack. Prediction strategies include the full training/validation protocol and a versioned `.decisions.json` sidecar beside the memo; the status-gated scaffold and terminal handoff are unchanged. |
| `/method-review` | Statistical and methodological review with confidence-calibrated integrity/causal findings, reporting checklist compliance, and blinding-state awareness (auto-detected from stack profile) |
| `/method-adversarial-review` | Independent adversarial code or plan review with quick/auto/deep, a read-only Claude Code/Codex peer pass, bounded evidence-based rebuttal, and explicit local-only or unresolved coverage when a peer cannot validate |
| `/method-work` | Execute analysis tasks with SAP tracking and verified parallel snapshots while failing loudly at missing, corrupt, or uncommitted dependencies |
| `/method-notebook-standards` | Set the master-notebook or multi-file decision and the documented, small-cell contract for Marimo, Jupyter, R Markdown, and Quarto work |
| `/method-notebook-edit` | Safely insert reviewed cells into existing Jupyter notebooks using unique metadata tags, backups, and structural validation |
| `/method-debug` | Find correctness or performance root causes with secret-safe evidence, a recorded baseline, and repeated post-fix measurement |
| `/method-handoff` | Create or resume a portable continuity record with verified state, constraints, and next safe action |
| `/method-compound` | Document validated analytical approaches, statistical decisions, and domain methods (with deterministic dedup fingerprints across studies) |
| `/method-compound-refresh` | Refresh stale learnings and decide whether to keep, update, replace, or archive |
| `/method-sap-workbook` | Generate the biostatistics-style tabular companion to the prose SAP -- Overview, Outputs, Master Variables, and optional long/wide sample sheets that statisticians hand to programmers |
| `/method-data-qa` | Data QA gate for row counts, joins, keys, types, missingness, and stack-specific integrity risks; emits GO/WARN/NO-GO, a missingness catalog, and PI sign-off block. Recommends principled missing-data methods (no mean imputation or LOCF) and does not claim MNAR is detectable from the data. Runs between data extraction and modeling |
| `/method-qc-view` | Shows data-QC findings as tables and figures in the terminal and IDE (missingness, duplicates, ranges, placeholder codes, dates), explains each in plain language, and records your decision per issue; aggregate-only and boundary-aware, never edits data. |
| `/method-verify` | Mid-workflow analysis verification gate -- checks sample size, data leakage, effect direction, missing data (judged by assumed mechanism, not a percentage cutoff), PHI, figure quality, reproducibility, and internal consistency of reported statistics (P recomputation from t/F/chi2/z, GRIM on means and percentages) between analysis steps |
| `/method-sprint` | Open or close an auditable sprint with declared scope (subset of SAP sections), planned outputs, and a named human reviewer. Closing dispatches `method-sprint-audit-reviewer` |

The planning scopes are deliberate: start with `/method-plan`; add
`/method-sap` only for complex claim-level clinical methods;
use `/method-model-choice` after data QA for nontrivial model decisions; render
the workbook with `/method-sap-workbook`; and use the manuscript skills for final
prose and citations.

### Biomedical Lifecycle

For the academic paper lifecycle: literature → checklist → cohort → power → SAP → manuscript artifacts.

The registry covers 50 standards across study types and AI extensions.
[Guideline sources](../../docs/guideline-sources.md) lists each
checklist's primary citation, PMID, DOI, verification status, and superseded
versions. It distinguishes reporting guidelines from appraisal tools, planning
templates, data-quality tools, and provisional candidates.

| Skill | Description |
|-------|-------------|
| `/method-pubmed` | PubMed/MEDLINE search via NCBI E-utilities with MeSH expansion and structured result tables; by default keeps not-yet-indexed and non-English records (`--english-only` opts in to a language limit) |
| `/method-evidence-map` | Build a source-backed evidence map from PubMed, with optional Paperclip full-text, grep, map, SQL, and figure deepening when available |
| `/method-extract` | Extract structured statistical methods from a PubMed result set into a comparison table for SAP justification, without treating the most common method or raw published effects as SAP and power defaults |
| `/method-checklist` | Pick the right reporting checklist at PLAN time, before SAP drafting: TRIPOD+AI for every prediction model, standalone TARGET for target trial emulation, SPIRIT 2025 and PRISMA-P for protocols, and DECIDE-AI or TRIPOD-LLM for early clinical AI and LLM studies |
| `/method-power` | Compute sample size with sensitivity sweep across plausible effect sizes (two-sample, two-proportion, non-inferiority at one-sided 0.025, survival, cluster, and Riley-criteria `pmsampsize` for prediction models); produces an R or Python script and a SAP-ready paragraph |
| `/method-trial-design` | Build an auditable feasible/Pareto frontier for two-arm group-sequential designs from version-pinned `rpact` or `gsDesign` results (type I error under non-binding futility computed ignoring the futility bound), with a provenance receipt and SAP handoff |
| `/method-meta-analysis` | Pool effect-size estimates from prior literature (random-effects REML with a Hartung-Knapp CI and a k-1 df prediction interval) into a defensible assumption for `/method-power` |
| `/method-prereg` | Generate a pre-registration form for OSF, ClinicalTrials.gov, PROSPERO, or AsPredicted from the locked SAP; its validator blocks a draft SAP, unblinded data, and a PROSPERO registration at or past data extraction |
| `/method-table1` | Generate a publication-ready Table 1 shell, spec, and validation report from the SAP variables catalog; `--design rct\|observational\|descriptive` sets the comparison columns (SMD column for observational comparisons, no baseline p-values for randomized trials); for a cluster-randomized trial, `--cluster-var` and `--cluster-level` add cluster-level rows, withheld when any arm has fewer clusters than the disclosure floor |
| `/method-small-area` | Plan and check area-level (ecological) studies of neighborhoods, tracts, districts, or counties: rates with intervals, age standardization, small-area life expectancy with standard errors, Arriaga gap decomposition by age and cause, place typologies with stability checks, deviant-area screens, spatial checks, and map rules |
| `/method-figure` | Create publication figures in R (ggplot2) or Python (matplotlib, Jupyter/Marimo) in a journal-neutral clinical figure style (calibration-in-the-large via an offset model, cumulative incidence under competing risks), and validate figure manifests for source data, code, outputs, captions, alt text, and checklist traceability |
| `/method-numbers` | Lock every manuscript, Table 1, caption, and abstract number to a registry of aggregates written by R or Python analysis code (`{{num:<id>}}` placeholders), and run a fail-closed gate that traces each number to its SAP output, script commit, and source hash |
| `/method-journal-select` | Select journals for submitting or transferring a manuscript or abstract: sourced scope fit, PubMed scope-fit evidence, a legitimacy screen on indexing claims, a ranked target with backups, and sourced per-journal author requirements (article type, word limits, required checklist) |
| `/method-submission-package` | Build a manuscript package manifest and Quarto-ready shell from SAP, Table 1, figure, checklist, and registry artifacts |
| `/method-citations` | Resolve PubMed/Paperclip evidence, gate the bibliography for fabricated references, and deliver a Word manuscript with editable Zotero citation fields |
| `/method-write` | Draft, revise, or audit evidence-bound scientific manuscripts without imposing one journal's style |
| `/method-voice` | Apply a precise, clinically detached house style to narrative clinical AI research prose |
| `/method-section-check` | Keep Methods and Results factual while preserving rationale required by reporting guidelines, protocols, regulations, or reproducibility standards |
| `/method-anti-slop` | Detect and remove generic AI-writing tells from scientific and clinical manuscript prose |
| `/method-presubmit` | Run the combined voice, section-discipline, and anti-slop gate before manuscript handoff |
| `/method-signoff` | Create PI-facing review packs and validate named signoff ledgers for manuscript, registry, sprint, and data-lock approvals |
| `/method-model-card` | Generate a Mitchell-style model card for a clinical prediction model, with overall + subgroup performance (CIs, event counts, validation type), equalized odds kept distinct from equal opportunity, and ethical considerations. Renders the essential measures (discrimination, calibration, net benefit, risk distributions) and reports imbalance handling as a gap when unrecorded. |

### EHR & Administrative Data

| Skill | Description |
|-------|-------------|
| `/method-clif` | Activate CLIF-safe profile for ICU consortium repos -- `/method-clif --version 2.1.0` selects CLIF/mCIDE 2.1 and `--version 3.0.0` selects the matching 3.0 family; honors the saved sensitive-data boundary (asks once only if none is saved), keeps patient-level intermediates in the approved restricted data root, and enforces Parquet-only, version-correct mCIDE vocab, and POC sign-off; IPTW examples use stabilized weights with balance checks |
| `/method-clif-template` | Initialize or audit a CLIF project against the official Project Template, with explicit version selection, site-local configuration, and aggregate-only final-output safeguards |
| `/method-clif-audit` | Full read-only audit of a CLIF project repository: template structure, dependency pins, config, `clifpy` usage and reimplementations, timezone handling, export suppression, committed data, and reproducibility, graded block/warning with file:line evidence |
| `/method-clifpy` | Write, fix, or review Python that calls `clifpy`, using signatures verified against the `clifpy` source, the selected CLIF version, explicit timezone rules, post-call assertions, and no reimplemented helpers |
| `/method-clif-meta-analysis` | Plan, code and audit CLIF site-to-lead or literature meta-analysis, with validated aggregate contracts and explicit R/Python methods |
| `/method-cohort` | Define a study cohort using OMOP concept sets / ICD / CPT / LOINC code lists with vocabulary version pinning; outputs SQL, JSON spec, and CONSORT-flow waterfall |
| `/method-phenotype` | Validate an EHR-derived phenotype algorithm against a chart-review gold standard; PPV / NPV / sensitivity / specificity overall and by subgroup, reweighting sensitivity and specificity for verification bias under algorithm-stratified sampling |

### Bioinformatics

| Skill | Description |
|-------|-------------|
| `/method-omics-qc` | Sequencing / omics data QA gate: FastQC / MultiQC / sample swap detection / batch-effect and batch-condition confound screen for FASTQ, BAM, count matrices, methylation arrays |
| `/method-genome-build` | Pin the genome build (GRCh37 / GRCh38 / T2T) and annotation version (GENCODE / Ensembl); audit every output for build consistency |

### ML / AI

| Skill | Description |
|-------|-------------|
| `/method-ml-track` | Wire up ML experiment tracking (mlflow / wandb / dvc / offline-YAML); generate boilerplate, configure backend, define required-log schema, and keep the test set out of model selection. Logs log-loss selection, calibration, refit instability, and net benefit on the locked test set. |
| `/method-optimize` | Run metric-driven optimization with isolated experiment directories, recorded baselines, cross-validation awareness, leakage guards, and a flag on selection-biased CV scores |

### Microsoft Fabric & Marimo

| Skill | Description |
|-------|-------------|
| `/method-fabric` | Microsoft Fabric workflows in one skill: Lakehouse/OneLake and Warehouse code, Data Factory pipelines, Direct Lake semantic models, Fabric ML, and Eventhouse/KQL, each in its own reference file, with Methodsmith data and method gates in place |
| `/method-marimo` | Create and review text-native reactive Marimo notebooks with explicit dependencies, validation, and fail-loud data boundaries |

The Fabric workflows are an original Methodsmith adaptation of the routing areas
documented in [sajor2000/fabric-skills](https://github.com/sajor2000/fabric-skills);
it keeps those platform surfaces inside Methodsmith's research-design, data-QA, and
evidence gates rather than copying upstream prompts.

### R Statistics

| Skill | Description |
|-------|-------------|
| `/method-r` | R workflows in one skill: analysis design, read-only R review, tidyverse, event studies, package development, testthat, CRAN readiness, performance, and `targets` pipelines, each in its own reference file, preserving Methodsmith study-design, QA, and review gates |

The R workflows are evidence-first: they begin with the project's pinned environment, use Ref MCP for exact package documentation when available, and use Tavily MCP only to discover primary current sources. If a research integration is unavailable, the workflow surfaces the verification gap rather than guessing current APIs or CRAN policy.

The R family is an original Methodsmith adaptation of the categories curated
by [awesome-rstats-skills](https://github.com/christopherkenny/awesome-rstats-skills);
it does not copy third-party skill text and preserves Methodsmith's methodological
guardrails.

### Git Workflow

| Skill | Description |
|-------|-------------|
| `method-clean-branches` | Clean up local branches whose remote tracking branch is gone |
| `method-commit` | Create a value-communicating commit while isolating named files from unrelated staged and working-tree changes |
| `method-pr` | Commit through an isolated temporary index, push, and open or update a PR with an adaptive value-first description and optional evidence routing |
| `method-resolve-feedback` | Resolve PR review feedback in parallel -- evaluates validity, fixes issues, handles paginated/split GitHub threads, and replies to statistical methodology feedback |
| `method-worktree` | Manage Git worktrees for parallel development |

### Review & Quality

| Skill | Description |
|-------|-------------|
| `method-doc-review` | Review documents using parallel persona agents for role-specific feedback |
| `/method-sas-stata` | Inventory SAS/Stata analysis files and model procedures for review or bounded migration without claiming first-class scaffolding support; flags cross-software default differences |

### Literature & Evidence

| Skill | Description |
|-------|-------------|
| `/method-lit-search` | Route evidence requests to PubMed metadata, claim-focused lawful full-text mapping, methods extraction, effect-size synthesis, citation delivery, or authoritative web sources |

### IDE & Deployment

| Skill | Description |
|-------|-------------|
| External MCP add-ons | Connect optional PubMed MCP or Paperclip integrations directly in the target agent; Methodsmith does not bundle an MCP server |

### Workflow Utilities

| Skill | Description |
|-------|-------------|
| `/method-language-detect` | Detect Python, R, both, or unknown from repository evidence and emit the canonical language handoff used by setup and workflow routing |
| `/method-sessions` | Ask questions about session history across Claude Code, Codex, and Cursor, with repo-root session discovery and structured metadata/error extraction |
| `/method-release-notes` | Summarize recent methodsmith releases or answer version-specific release questions |
| `/method-report-bug` | Gather structured environment details and open a GitHub issue for methodsmith plugin bugs |
| `/method-setup` | Configure the stack profile, diagnose the environment including obsolete Codex tool maps, and bootstrap project config |
| `/method-update` | Check whether methodsmith is current and get the exact update command for your harness |
| `/method-workflow` | Lifecycle navigator -- shows ordered skill sequence for your project type, data layer, and language; detects progress and recommends next step |
| `/method-research-state` | Exploratory hypothesis loop state: hypotheses, findings, cached literature abstracts, analysis log, and validated citation snippets at `analysis/research-state.yaml` |

## Scripts

Plain shell utilities for things that don't need a skill:

| Script | Purpose |
|--------|---------|
| `scripts/schema-peek.py <file>` | Print a data file's column headings, inferred types, row count, non-null count, and % missing, never a cell value; small counts are suppressed and headerless files show `col_1..col_n`. Used in schema-only mode. |
| `scripts/freeze-submission.sh <tag>` | Tag the current commit as a submission freeze. Refuses on a dirty tree; writes `submissions/<tag>/manifest.yaml` with commit sha, SAP version, locked-wave hash, and env-lock-file hashes. Does not push the tag and does not copy data. |

## Agents

Agents are specialized subagents invoked by skills.

### Statistical Review

| Agent | Description |
|-------|-------------|
| `method-methods-reviewer` | Statistical test selection and assumption verification, preferring model diagnostics over normality pre-tests |
| `method-multiplicity-reviewer` | Multiple comparisons, p-hacking, and selective reporting; co-primary endpoints that must all succeed need no alpha correction |
| `method-reproducibility-reviewer` | Seeds, package versions, paths, and environment specs |
| `method-reporting-checklist-reviewer` | Reporting guideline compliance across 50 guidelines — auto-routes by study type to the newest version of each guideline (old names such as TRIPOD 2015 and QUADAS-2 resolve to the successor that replaced them), covers protocol-stage guidelines (SPIRIT 2025, PRISMA-P), layers AI extensions, writes append-only compliance report (opt-in) |
| `method-sap-drift-detector` | Structural and semantic drift between SAP and analysis code, including estimand, missing-data, and inference-method drift; also flags blinding-state violations, missing amendment log entries, primary-endpoint changes after data lock, and code drift after amendments |
| `method-data-mapping-reviewer` | Codebook / SAP / extract column-mapping correctness — name drift, unit mismatches, level-set drift, derived-variable formulae, PHI in codebook |
| `method-phi-leak-reviewer` | HIPAA Safe Harbor identifier scan across data files, codebooks, notebooks, manuscripts, figure captions, and rendered output after the saved sensitive-data boundary (or a one-time confirmation) allows it |
| `method-targets-pipeline-reviewer` | targets pipeline correctness — hidden file deps, format hints, branch-count drift, disabled automatic seeding, superseded launchers |
| `method-quarto-render-reviewer` | Quarto / RMarkdown render-time correctness — committed output, cache traps, params drift, bibliography paths, accessibility |
| `method-r-code-reviewer` | R code quality — tidyverse, dplyr, ggplot2, data.table patterns |
| `method-r-pipeline-reviewer` | R analysis pipeline correctness — dplyr logic errors, ggplot2 accessibility, survival analysis, mixed model convergence |
| `method-python-ds-reviewer` | Python DS quality — pandas, vectorization, sklearn, data leakage |
| `method-kieran-python-reviewer` | General Python code review with strict conventions |
| `method-causal-inference-reviewer` | Causal-inference correctness — DAG specification (including M-bias), confounder set, time-zero alignment, positivity, estimand, sensitivity analyses for IPTW / matching / MSM / g-computation / DR / IV / RDD / DiD (staggered-adoption diagnostics) / target-trial emulation |

### ML / AI Review

| Agent | Description |
|-------|-------------|
| `method-data-leakage-reviewer` | Target leakage, train-test contamination, look-ahead bias in time-series, normalization fit on test set, subject-in-both-splits; a random split is not leakage by itself |
| `method-fairness-reviewer` | Subgroup performance auditing (sex / race / age / hospital / payer / language) for clinical prediction models, against TRIPOD+AI and FDA AI/ML guidance; requires a justified fairness criterion |
| `method-calibration-reviewer` | Calibration hierarchy (calibration-in-the-large, slope, flexible calibration curve), Brier, decision-curve analysis, measure and threshold choice (Van Calster 2025), and censoring-aware time-dependent AUC for dynamic survival decisions -- catches the AUC-only TRIPOD+AI gap |

### EHR & Administrative Data Review

| Agent | Description |
|-------|-------------|
| `method-omop-mapping-reviewer` | OMOP CDM correctness -- vocabulary version pinning, valid_start/valid_end honoring, descendant inclusion, standard vs source concepts, era vs occurrence, observation_period |
| `method-administrative-data-reviewer` | Claims-data idiosyncrasies -- baseline enrollment and look-back, disenrollment as censoring, claims truncation, payer mix, NDC-to-RxNorm, claims-vs-clinical disconnect |
| `method-concept-drift-reviewer` | Vocabulary drift across time -- ICD-9-to-10 transition, CPT yearly updates, SNOMED concept_id deprecation, vocab refresh drift |

### Bioinformatics Review

| Agent | Description |
|-------|-------------|
| `method-bioinfo-pipeline-reviewer` | Snakemake / Nextflow / CWL / Bioconductor pipelines -- env pinning, reference pinning, sample-sheet validation, output checksums, caching traps, version traceability |
| `method-omics-batch-reviewer` | Batch-condition confound detection in differential expression / methylation / proteomics; flags blind ComBat / RUV / SVA application, ComBat without the biological covariates in `mod`, and `removeBatchEffect` output used for inference |

### Workflow

| Agent | Description |
|-------|-------------|
| `method-sprint-audit-reviewer` | Audits a sprint's planned-vs-actual outputs, scope discipline, and reproducibility re-run; dispatched by `/method-sprint close` |

### Code Quality Review

| Agent | Description |
|-------|-------------|
| `method-correctness-reviewer` | Logic errors, edge cases, state bugs |
| `method-maintainability-reviewer` | Coupling, complexity, naming, dead code |
| `method-performance-reviewer` | Runtime performance with confidence calibration |
| `method-testing-reviewer` | Test coverage gaps, weak assertions |
| `method-project-standards-reviewer` | AGENTS.md compliance |
| `method-adversarial-reviewer` | Construct failure scenarios to break implementations |
| `method-code-simplicity-reviewer` | Final pass for simplicity and minimalism |
| `method-reliability-reviewer` | Production reliability and failure modes |
| `method-security-reviewer` | Security vulnerabilities with confidence calibration |
| `method-previous-comments-reviewer` | Check whether prior review feedback has been addressed |

### Document Review

| Agent | Description |
|-------|-------------|
| `method-coherence-reviewer` | Review documents for internal consistency and terminology drift |
| `method-feasibility-reviewer` | Evaluate whether proposed approaches will survive contact with reality |
| `method-product-lens-reviewer` | Challenge problem framing, evaluate scope decisions |
| `method-scope-guardian-reviewer` | Challenge unjustified complexity and scope creep |
| `method-security-lens-reviewer` | Evaluate plans for security gaps (auth, data, APIs) |
| `method-adversarial-document-reviewer` | Challenge premises and stress-test decisions |
| `method-design-lens-reviewer` | Review plans for missing design decisions |

### Research

| Agent | Description |
|-------|-------------|
| `method-best-practices-researcher` | Gather external best practices and examples |
| `method-framework-docs-researcher` | Research framework documentation and best practices |
| `method-git-history-analyzer` | Analyze git history and code evolution |
| `method-issue-intelligence-analyst` | Analyze GitHub issues for recurring themes |
| `method-learnings-researcher` | Search institutional learnings for relevant past solutions |
| `method-repo-research-analyst` | Research repository structure and conventions |
| `method-session-historian` | Search prior sessions for related investigation context |
| `method-slack-researcher` | Search Slack for organizational context |
| `method-web-researcher` | Iterative web research for prior art and best practices |

### Workflow

| Agent | Description |
|-------|-------------|
| `method-architecture-strategist` | Analyze architectural decisions and compliance |
| `method-pattern-recognition-specialist` | Analyze code for patterns and anti-patterns |
| `method-pr-comment-resolver` | Address PR comments and implement fixes |
| `method-spec-flow-analyzer` | Analyze user flows and identify gaps in specifications |

## Built on

Methodsmith started as a fork of [Every](https://every.to)'s
[Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin)
plugin by [Kieran Klaassen](https://github.com/kieranklaassen). The
plan -> work -> review -> compound loop, the review personas, and the
cross-platform converter come from that work.

## License

MIT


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
