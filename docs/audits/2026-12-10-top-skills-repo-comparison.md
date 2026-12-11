# Comparison with leading skill repositories

Date: 2026-12-10. Compared at shallow clones of `mattpocock/skills`, `EveryInc/compound-engineering-plugin`, `t3dotgg/tstack`, and Cursor's `pstack` plugin, against this repo at the PR #180 branch.

## Measured

| Repo | Skills | Median SKILL.md lines | Total SKILL.md lines | Median description chars | Agents | Root README lines |
|---|---|---|---|---|---|---|
| mattpocock/skills | 40 | 76 | 2,908 | 131 | 0 | 258 |
| compound-engineering | 39 | 61 | 2,426 | 255 | 0 | 490 |
| tstack | 10 | 72 | 841 | 50 | 0 | 54 |
| pstack | 63 | 22 | 2,971 | 196 | 2 | n/a |
| methodsmith | 70 | 120 | 8,775 | 171 | 53 | 1,270 |

## What the leaders do that this repo did not

1. **A written scope bar.** Mattpocock has `SCOPE.md` plus `.out-of-scope/` (observed failure plus fit with the design; new skills closed unless they cannot compose). Added: `SCOPE.md`.
2. **A glossary.** Mattpocock has `GLOSSARY.md`, Every has `CONCEPTS.md`. Terms here (fail-loud, data boundary, write boundary, estimand, persisted output) were defined only inside skills. Added: `CONCEPTS.md`.
3. **AI-authored issue rules.** Mattpocock's `CONTRIBUTING.md` limits agent-written issues (one problem, repro first, no pasted rewrites). Added to `CONTRIBUTING.md`.
4. **Specialists as skill-local assets, not agents.** Every's `CONCEPTS.md` says most specialist behavior is no longer standalone agents; skills seed generic subagents with their own prompt files. This repo ships 53 agents. Already retired two single-caller agents (PR #179); the rest is open work.
5. **Short skills with progressive disclosure.** Leaders keep a typical skill near 60-75 lines and push detail into references. Here the median is 120 and nineteen skills exceed 170 lines.
6. **A short README.** Leaders keep the README at 54-490 lines and send setup elsewhere. Here the root README is 1,270 lines, `docs/setup.md` 1,198, and the plugin README 1,037, with the same install material kept in sync across all three by rule.
7. **Small descriptions.** Matt's median is 131 characters and tstack's 50. This repo is near the 12,000-character listing budget with no headroom (the budget test failed twice during PR #180).

## Where this repo is ahead

- Behavioral evals with hard gates, plus a skill-creator eval set per skill (none of the four compared repos ships per-skill behavioral eval sets that I found).
- Fail-closed data-boundary hook and install-ownership ledger.
- Reporting-guideline registry with supersession enforcement.
- Multi-target conversion with tests per target.

## Done in this change

- Removed dead code found by `knip`: `src/utils/secrets.ts#hasPotentialSecrets`, `resolveCommandPath` (files.ts), the unused `cleanupRemovedPiAgents` alias, and narrowed six exports that were only used in their own file.
- Added `SCOPE.md`, `CONCEPTS.md`, and the AI-issue rules.

## Recommended next, in order of payoff

1. **Cut the README to roughly 250 lines** and make `docs/setup.md` the single detailed guide; drop the third copy in `plugins/methodsmith/README.md` to inventory plus a link. Requires revisiting the README sync rule and the ~15 tests that read README text.
2. **Collapse single-caller agents into skill references** (Every's pattern), starting with agents named by exactly one skill. Each removal needs the two legacy-cleanup registries and a fingerprint refresh.
3. **Split the nineteen skills over 170 lines, longest first** (`method-setup`, `method-compound`, `method-sessions`, `method-optimize`, `method-debug`, and others over 170 lines) so SKILL.md holds the decision flow and branch detail loads on demand.
4. **Decide whether the `Skill Value` block stays in every skill.** It repeats the description's "use when" and costs roughly 8 lines per skill. If kept, note that the platform-specific question-tool enumeration appears in four skill files (longest line 497 characters), while the shorter `Interaction` line is repeated in 47; tests pin the enumeration text.
5. **Shorten descriptions** toward 130-170 characters to restore listing-budget headroom.
