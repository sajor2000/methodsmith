# Registering a methodsmith skill

Read when adding a new skill, renaming one, or changing a `description`. The tests name each missing piece, so run `bun test` early and fix what it reports. This file is the map; the tests are the source of truth for every number.

## Limits

| Limit | Value | Enforced by |
|---|---|---|
| `SKILL.md` size | 16,000 bytes | `tests/skill-best-practices.test.ts` |
| `SKILL.md` length | 500 lines | same |
| One description | under 300 characters, opens with a third-person verb | same |
| All descriptions together | 12,000 characters | same |
| A reference file | 24,000 bytes; table of contents when over 100 lines | same |
| Skill-creator evals | 3 per skill, each with at least 3 expectations | `tests/skill-creator-evals.test.ts` |
| Trigger queries | 20 per skill: 10 that should trigger, 10 that should not | same |

Check the remaining pointer budget before choosing a description:

```bash
bun test ./tests/skill-best-practices.test.ts
```

When the budget is short, shorten the descriptions of user-only skills first. Their descriptions never trigger anything.

## A new skill

1. `plugins/methodsmith/skills/method-<name>/SKILL.md` with `name` equal to the directory name.
2. The `## Skill Value` block: Problem it solves, Output, Ask only if, Do not do. No "Use when" line in the body (`tests/skill-value-contract.test.ts`).
3. `evals/methodsmith/skill-creator/method-<name>/evals.json` and `trigger-evals.json`. Keep prompts synthetic: invented places and people, no real identifiers.
4. A row in the right table of `plugins/methodsmith/README.md`.
5. Displayed skill counts in `README.md`, `plugins/methodsmith/README.md`, `website/src/pages/index.js`, and `website/static/brand/social-preview.svg` (`tests/displayed-counts.test.ts` lists every line).
6. `postRebrandSkills` in `src/data/rebrand-mapping.json`.
7. `bun run legacy:fingerprints`, and commit `src/data/shipped-description-fingerprints.json`. Rerun after any description change.

## Only when it applies

| The skill… | Also do |
|---|---|
| cites literature | Copy `method-checklist/references/evidence-access.md` to the top of its own, add a `**Look up here:**` line in the body, and add the skill to `EVIDENCE_SKILLS` in `tests/evidence-access-contract.test.ts` and `tests/duplicated-skill-files.test.ts` |
| is user-only (`disable-model-invocation: true`) | Add `agents/openai.yaml` with `policy.allow_implicit_invocation: false` and register it in `tests/user-invocation-skills.test.ts`. Codex ignores the frontmatter flag |
| starts sub-agents | Put the fresh-context line in the file that owns the dispatch and register that file in `tests/subagent-fresh-context.test.ts` |
| ships a script | Add a bun test that runs it on synthetic input and removes its temp directories |
| changes skill behaviour | Add or update a case under `evals/methodsmith/cases/`, then run it twice in fresh contexts through `/skill-creator` and score it |
| should be found by the router | Add a signal to `method-workflow` |

## A new reporting checklist

1. `method-review/references/<name>-checklist.md` with official item IDs and a source and licence header. Quote item text only from a CC BY or CC0 source that you have read; otherwise paraphrase.
2. An `evidence` line and a `guidelines` entry in `guideline-registry.yaml`, with the date you verified it.
3. A group in `scripts/docs/guideline-sources.ts`, a row in `guideline-routing.md`, and the entry counts in the two registry tests.
4. `bun run docs:guideline-sources` and `bun run docs:third-party-notices`.
5. Displayed checklist counts, as for skills.

## Commit and pull request

Use a conventional prefix by intent with the narrowest scope (`feat(small-area):`, `fix(work):`), never `methodsmith`. Changes to `main` go through a pull request with CI green. Release-please owns versions.
