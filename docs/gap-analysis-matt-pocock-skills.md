# Gap analysis: Methodsmith vs mattpocock/skills

Date: 2026-12-14

Companion to [`docs/gap-analysis-openscientist.md`](gap-analysis-openscientist.md). Source: read-only clone at `mattpocock-skills-readonly/` ([mattpocock/skills](https://github.com/mattpocock/skills), **MIT License**, Copyright (c) 2026 Matt Pocock).

## What the collection is

Matt Pocock's "Skills for Real Engineers" are agent skills for software delivery: TDD, code review, spec writing, implementation, domain modeling, grilling, and writing-for-agents mechanics. They ship with `.agents/invocation.md` (user-invoked vs model-invoked), ADRs, and a Claude Code plugin layout—overlapping in *shape* with methodsmith but aimed at product engineering rather than biostatistics.

## Adopted into methodsmith (this PR)

| Source skill | Methodsmith integration | Files |
|--------------|-------------------------|-------|
| `tdd` | Seam agreement, vertical slices, red-green rules for analysis code | `method-work/references/tdd-seams.md`, `method-work/CREDITS.md`; wired in `method-work/SKILL.md`, `testing-checks.md` |
| `to-spec` (Testing Decisions) | Plan-time **testing seam** field for implementation units | `method-plan/references/testing-seams.md`, `method-plan/CREDITS.md`; Phase 3 pointer in `method-plan/SKILL.md` |
| `code-review` (two axes) | Separate **Spec alignment** from **Standards** when a plan/SAP exists | `method-review/references/spec-standards-axes.md`, `method-review/CREDITS.md`; synthesis note in `method-review/SKILL.md` |

Attribution follows the `method-grill/CREDITS.md` pattern; prose and scientific guardrails are rewritten for methodsmith.

## Skipped (and why)

| Skill / pattern | Reason |
|-----------------|--------|
| `implement`, `implement-spec`, `wizard`, `software-factory` | methodsmith already has `method-work` + sprint/SAP gates; duplicating implementation routers would fork the lifecycle |
| `to-tickets`, `triage`, `pr` | Issue-tracker-centric; methodsmith uses `method-review` tracker defer and cloud-agent PR tools instead |
| `domain-modeling`, `codebase-design` | Valuable for app repos; methodsmith's domain is estimands, cohorts, and SAP outputs—not TypeScript module depth |
| `ask-matt`, `setup-matt-pocock-skills` | Personal/router skills; no place in the methodsmith plugin inventory |
| `writing-for-agents` wholesale | methodsmith already encodes skill authoring in `plugins/methodsmith/AGENTS.md`; we borrowed **seam** vocabulary only |
| `grilling` / `grill-me` | methodsmith's `method-grill` already credits and extends this pattern for study design |
| `research` (engineering) | Overlaps `method-pubmed` / `method-evidence-map` with weaker biomedical gates |
| `retro`, `prototype`, `handoff` | Partial overlap with `method-compound`, `method-signoff`, `method-handoff`—no net gain |
| In-progress skills | Unstable; not suitable for a methods plugin |

## Fit with the data-science lifecycle

| Lifecycle stage | Matt Pocock idea | methodsmith home |
|-----------------|------------------|------------------|
| Plan | Testing seams + user stories discipline | `method-plan` (implementation mode) |
| Work | TDD vertical slices at public boundaries | `method-work` + `tdd-seams.md` |
| Review | Standards vs Spec axes | `method-review` + existing personas |
| Explore | (not primary in MP collection) | `method-research-state` (OpenScientist-inspired) |

## Follow-ups closed in this PR

1. **User-invocation audit** — `tests/user-invocation-skills.test.ts` locks `disable-model-invocation: true` on the user-only skill registry (`method-setup`, `method-update`, `method-clean-branches`, `method-release-notes`, `method-report-bug`), per Matt's `.agents/invocation.md`.
2. **Plan Testing seam field** — `method-plan/references/plan-structure.md` §3.5 now requires `**Testing seam**` for feature-bearing units (points at `testing-seams.md`).
3. **Spec done-check in review output** — `method-review/references/review-output-template.md` includes a `### Spec alignment` subsection when a plan/SAP was found.
4. **Setup links** — `docs/setup.md` links both gap analyses and documents `/method-update` version stamping into `stack_profile.methodsmith_version`.
5. **Version stamp seam (TDD)** — `method-update/scripts/stamp_methodsmith_version.py` + `tests/stamp-methodsmith-version.test.ts`; wired in `method-update/SKILL.md` §4.

## Still deferred

1. Fowler smell baseline as an optional appendix in `method-review` for pure software plans (risk of noise on R/Python analysis repos).