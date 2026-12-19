# What works, and where the sources disagree

Read when a rule in `SKILL.md` is questioned, or before changing the standard. Repository figures were read on 2026-12-19 and will drift; the practices are the point.

## Contents

- Sources
- Where they agree
- Where they disagree, and what this standard takes
- What methodsmith adds

## Sources

| Source | What it is known for | `SKILL.md` size: median (range of the middle half) |
|---|---|---|
| Anthropic, `anthropics/skills` and the skill authoring best-practices guide | Progressive disclosure, descriptions as discovery, evaluation before documentation | 8.7 KB (3.9 to 15.8) |
| Matt Pocock, `mattpocock/skills`, `writing-for-agents` | Context pointers, completion criteria, leading words, pruning no-ops | 4.1 KB (2.5 to 6.4) |
| Jesse Vincent, `obra/superpowers`, `writing-skills` | Skills written test-first against a no-skill baseline; matching the form of guidance to the failure | 9.5 KB (6.1 to 16.8) |
| Every, the Compound Engineering plugin and its repository-local skill for skill work | Skills as goals with a done condition; conditions over cases; provenance before deletion | 7.6 KB (3.1 to 7.8) |
| Theo, `t3dotgg/tstack` | Very short skills, plain imperatives, BAD and GOOD examples, explicit budgets | 2.3 KB (1.9 to 2.8) |
| `andrej-karpathy-skills` | Four behavioural rules, each with a one-line test and a "step, then verify" plan | 2.5 KB (one skill) |
| Garry Tan, `gstack` | Large workflow skills | 11.3 KB (8.9 to 26.6) |

Sizes range widely among well-regarded repositories, so this standard sets no size target. The admission test decides length.

## Where they agree

- **The description decides whether the skill is used.** Third person, what it is for and when, specific terms a user would say.
- **Start from an observed failure.** Anthropic: build evaluations first and measure the baseline without the skill. Superpowers: if the no-guidance control does not fail, do not write the guidance.
- **Assume a capable reader.** Add only what the agent lacks. Anthropic asks whether each paragraph justifies its cost; Matt Pocock calls the failures no-ops; Every admits a line only for a checkable constraint, a countered default, or a fact that cannot be derived.
- **Keep the body for what every run needs.** Push the rest into files one level down, each reached by a pointer that says when.
- **Say when the work is done.** Completion criteria (Pocock), one done bar per skill (Every), "step, then verify" (Karpathy).
- **One term per idea.** Anthropic's consistent terminology and Pocock's leading words are the same advice.
- **One default, not a menu.** Offer the tool to use and name the case that needs another.
- **One good example beats several.** Real, short, and paired where wording matters.
- **Put repeatable work in a script** that handles its own errors.
- **Leave out stories and dates.** A skill describes a technique, not the session that found it.

## Where they disagree, and what this standard takes

| Question | Positions | This standard |
|---|---|---|
| Prohibitions | Pocock: state the positive; a ban brings the banned thing to mind. Anthropic: avoid capitalised musts and explain. Superpowers: for rules agents skip under pressure, a firm prohibition with the excuses answered works, while for output-shape problems a prohibition produced more of the unwanted output than a positive recipe | Match the form to the failure (the table in `SKILL.md`) |
| Reasons | Anthropic and Pocock: explain why. Every: a reason after an instruction that stands alone does not earn its place | Give the reason when it lets the agent handle a case the rule did not name |
| What a description holds | Anthropic: what it does and when. Superpowers: only when, because agents act on a workflow summary and skip the body. Every: the distinctive mechanism first, then triggers | What it is for, then triggers; never the steps |
| Exceptions | Superpowers: "unless it matters" clauses made a working rule noisy, and exemptions did not limit a rule's reach | Write an exception as its own observable condition |
| Length | Anthropic: under 500 lines. Every: an 8,000-byte body budget for Codex, and "shorter" is not a goal. Theo: a few hundred words | No target; methodsmith's tests set the caps |
| Rules or goals | Superpowers and Karpathy use firm rules for discipline. Every hands the agent a goal, a done condition, and the facts it cannot derive | Goal and done condition by default; a firm rule where the failure is a skipped discipline |

## What methodsmith adds

These come from this plugin's own subject and tests, not from the sources above.

- **A required `## Skill Value` block** (problem, output, when to ask, non-goals), checked by `tests/skill-value-contract.test.ts`.
- **Evidence rules.** A statistical threshold or a reporting item is quoted only after the source is read, and the level read is recorded.
- **A sensitive-data boundary.** Anything a skill hands to a sub-agent or a script must carry the boundary with it.
- **Tests that pin wording.** Many contract tests match exact phrases, so an edit runs the tests that read the skill.
