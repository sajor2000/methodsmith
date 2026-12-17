# Scope

Methodsmith is a curated plugin: rigorous methods for statistics, machine learning, and meta-analysis. Changes are judged against the bar below. Size is irrelevant: a one-word fix and a new skill face the same bar.

## The bar

A change or idea is accepted only if it clears **both** parts:

1. **Observed failure or verified gap.** It names something that went wrong in a real session (what ran, what the skill did, what was expected), or a checked gap against a primary source such as a published reporting guideline or the vendor's documentation. "It would be nicer if..." does not clear this part.
2. **Fits the design.** It does not duplicate behavior an existing skill already composes, and it is not a config option, a one-harness branch, or a tweak for one person's workflow. Those belong in your own `AGENTS.md`, `CLAUDE.md`, or a personal skill (see [Your own skills are safe](docs/setup.md)).

## New skills and agents

Prefer extending a reference file of an existing skill. A new skill needs all of:

- a distinct trigger that no current `description:` already covers (check the near-miss queries in `evals/methodsmith/skill-creator/`);
- behavior that does not compose from existing skills;
- skill-creator evals, a behavioral case where the behavior is covered, and the displayed-count updates listed in `plugins/methodsmith/AGENTS.md`.

A specialist that only one skill calls belongs as that skill's reference file, not as a standalone agent.

## Always out of scope

- Committing reporting-guideline source documents, patient-level data, PHI, or credentials.
- Keeping two versions of one reporting guideline loadable.
- Behavior that fabricates, imputes silently, or substitutes synthetic data for a failed real source in study work.
- Hand-bumping release-owned versions or hand-writing release notes.
- Vendoring another plugin's execution tooling (deployment, provisioning, infrastructure scripts). Document it as a companion install instead.

## Where requests go

| You have | Go to |
|---|---|
| A bug in a skill, with a repro | Bug issue |
| A change to an existing skill | Issue, one problem per issue |
| A question or "how do I...?" | Discussions or the setup guide |
| A guideline update | Issue citing the new official version and date |

Pull requests follow [CONTRIBUTING.md](CONTRIBUTING.md).
