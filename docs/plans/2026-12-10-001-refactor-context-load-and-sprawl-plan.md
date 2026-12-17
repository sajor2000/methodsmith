---
title: "refactor: close the sprawl gaps found against leading skill repos"
type: refactor
status: in-progress
date: 2026-12-10
origin: docs/audits/2026-12-10-top-skills-repo-comparison.md
---

# Close the sprawl gaps

Planned with the Matt Pocock skills: `writing-for-agents` (context load, progressive disclosure, single source of truth, sprawl, sediment), `codebase-design` (deletion test, one adapter means a hypothetical seam), and `grilling` (decision tree, recommended answers). No user was available to answer the grilling rounds, so each decision below records the recommended answer taken and why. Re-open any of them by objection.

## Decision tree

| # | Decision | Recommended answer taken | Why |
|---|---|---|---|
| 1 | Which copy of setup material is the single source of truth? | `docs/setup.md` | It was already the canonical copy; two other copies were only caches (documentation that restates a lookup). |
| 2 | Do the root and plugin READMEs keep setup sections? | No. Landing page plus link table | Three copies of ~1,000 lines each paid maintenance load on every change and 15 tests to hold them identical. |
| 3 | Should skills with 170+ lines be split? | No | Checked the five longest (`method-setup`, `method-compound`, `method-sessions`, `method-optimize`, `method-debug`): they already push branch detail behind backtick pointers; what remains is the ordered steps, the in-file primary tier. Splitting by sequence would expose later steps less, but those skills are run end to end. Sprawl is not the failure here. |
| 4 | Collapse the 11 single-caller agents into skill references? | No, not now | Deletion test: removing one only moves its prompt into a reference file, since the work it does stays. Complexity does not vanish, so it is not a pass-through. The real saving is always-loaded agent descriptions (about 200 characters each), 11 of 53. The cost is rewriting dispatch in skills for eight converter targets, two legacy registries, fingerprints, and displayed counts per agent. The four with zero test coupling (`git-history-analyzer`, `spec-flow-analyzer`, `issue-intelligence-analyst`, `pr-comment-resolver`) are software-engineering ports, so retire them as a separate, evidence-led PR if usage logs show they never fire. |
| 5 | Remove the `Skill Value` block? | No | `tests/skill-value-contract.test.ts` enforces it as the repo's design contract; the "ask only if" and "do not do" bullets are not restated by the description. Revisit only the "Use when" bullet, which does duplicate the description. |
| 6 | Compact the repeated question-tool text (the long platform enumeration in four skill files, the short `Interaction` line in 47)? | No | Duplicated on purpose: a skill must be self-contained and converters copy each skill alone. Tests pin the platform names. Cost lands only when the skill loads, not on every turn. |
| 7 | Shorten descriptions for headroom? | Defer | 27 agent descriptions open with the same three words, a real front-loading miss, but `tests/review-skill-contract.test.ts` pins "Conditional code-review persona". Needs a contract change first. |

## Done in this PR

- Root `README.md`: 1,270 -> 312 lines.
- `plugins/methodsmith/README.md`: 1,037 -> 418 lines. Keeps the pitch, short install, Components, Platform Support, upstream-port notes, and the skills and agents inventories (tests require every public skill listed there).
- Doc-contract tests assert against `docs/setup.md` instead of three identical copies.
- Sync policy in `AGENTS.md`, `CONTRIBUTING.md`, `plugins/methodsmith/AGENTS.md`.

## Left open, with the next step

1. Agent description openers: change the contract in `tests/review-skill-contract.test.ts` to check the selection rule rather than the exact phrase, then front-load the distinguishing words across the 27 agents (about 25% fewer characters).
2. Single-caller agents: measure real dispatch frequency before deleting any.
3. `plugins/methodsmith/README.md` upstream-port table (about 40 lines) is changelog material; move to GitHub Releases or docs when next touched.
