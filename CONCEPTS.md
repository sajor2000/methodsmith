# Concepts

Shared vocabulary for this repository. Glossary only: not a spec, and not a place for rules (those live in `AGENTS.md` and each `SKILL.md`). Use these terms exactly in skills, tests, and docs.

## The plugin

**Skill**: A user- or model-invoked workflow in `plugins/methodsmith/skills/method-*/SKILL.md`. It coordinates, pulls in its own `references/` on demand, and dispatches agents.

**Agent**: A single-purpose worker in `plugins/methodsmith/agents/method-*.md` that runs in an isolated context and returns a result without conversing with the user.

**Reference**: A file inside one skill's directory, read on demand. Skills never reference files outside their own directory.

**Router**: A skill whose job is to pick one reference or skill for a task (for example `method-fabric`) and state the route in one handoff line.

**Skill Value**: The short block at the top of each skill: problem solved, output, when to ask, what not to do. When to use a skill is stated in its `description`.

## Research

**Estimand**: The precisely defined quantity a study or model targets (population, treatment or exposure, outcome, summary measure, handling of intercurrent events). Declared before analysis code.

**Index time (time zero)**: The moment follow-up starts for a unit of analysis. Predictors must be knowable at or before it.

**Analysis plan (SAP / prereg)**: The committed statement of estimand, methods, and decisions, written before results are seen. `method-plan` holds the canonical plan; `method-sap` and `method-prereg` deepen it.

**Reporting guideline**: A published checklist (CONSORT, STROBE, TRIPOD, and others) encoded as a checklist file plus a registry entry. Only the newest version is loadable.

**Guideline registry**: `plugins/methodsmith/skills/method-review/references/guideline-registry.yaml`. Records source, verification date, aliases, and supersession for every checklist.

**Number registry**: `analysis/numbers/registry.json`, written by the analysis. Manuscripts cite numbers as `{{num:<id>}}`, and a fail-closed gate traces each to its SAP output, script commit, and source hash (`method-numbers`).

## Safety

**Stack profile**: The project's recorded data layer, languages, and tools, kept in `.methodsmith/config.local.yaml` by `method-setup`.

**Data boundary**: The line between restricted data (patient-level, PHI, credentials) and anything that leaves the machine: web, MCP tools, exports, commits. Enforced by skill rules on every platform. In Claude Code, the `data-boundary-guard.py` hook adds checks for the tools its matcher covers (not `Write`); other platforms rely on skill rules alone.

**Write boundary**: The declared set of targets a task may modify. `unknown` means no write is authorized.

**Fail-loud**: On a missing source, failed assertion, or inaccessible resource, stop and report the failed boundary. Never substitute samples, synthetic data, silent coercions, or hidden fallbacks.

**Persisted output**: Anything saved from analysis (exports, caches, thumbnails, notebooks with outputs). Carries provenance and validation evidence, and counts as publication when shared.

## Delivery

**Target**: A coding-agent platform other than Claude Code (Codex, OpenCode, Pi, Gemini, Kiro) that the CLI converts the plugin for. A **Converter** maps a parsed plugin to one target's form; a **Writer** emits it to disk.

**Install ownership ledger**: A SHA-256 record of exactly which files an install wrote, so later installs and cleanup distinguish plugin-owned files from the user's own.

**Description fingerprint**: A short hash of every shipped `description:`, used by upgrades to recognize files an older release wrote.

**Behavioral eval**: A versioned case under `evals/methodsmith/cases/` scored against hard gates from a live run. Distinct from the **skill-creator eval set**, which holds realistic prompts and trigger queries per skill.

**Linked versions**: The `cli` and `methodsmith` release components always share one version.
