---
name: writing-methodsmith-skills
description: Writes or edits a methodsmith skill. Use when adding a skill under plugins/methodsmith/skills, changing a SKILL.md or its references, or reviewing a skill change.
---

# Writing Methodsmith Skills

A skill is read by an agent in the middle of a task, on every run. A good one makes the agent follow the same process each time, in the fewest words that still change what it does.

Words sit in three places, and each has its own price:

- The **pointer** is the `description`. Every user pays for it in every session, whether or not the skill fires.
- The **body** is `SKILL.md`. It is paid for on each run of the skill.
- **Disclosed** material lives in `references/` and `scripts/`. It costs nothing until the body sends the agent there.

Most of the craft is putting each sentence in the cheapest place that still works, then deleting the sentences that change nothing.

## Good and bad

| Part | Good | Bad |
|---|---|---|
| Pointer | What it does, then when to use it; one trigger per distinct case | Restates the body; three synonyms for one case |
| Opening | One paragraph giving the idea the whole skill serves | Starts with a list of rules |
| Instructions | Imperative, with the reason attached | `MUST` and `NEVER` with no reason |
| End of a step | A "Done when" line someone could check | "Understand the data" |
| Steering | States the behaviour wanted | A list of things not to do |
| Vocabulary | Two or three bolded words, reused each time the idea returns | The same idea spelled out differently in each section |
| Detail | In `references/`, behind a pointer that says when to read it | All inline; or "see references" with no condition |
| Wording rules | A BAD and a GOOD example | Abstract advice about tone |
| Repeatable work | A tested script in `scripts/` | Formulas the agent re-derives each run |
| Every sentence | Changes behaviour against the default | "Be thorough", "ensure quality" |
| Facts | Read at the source, with the level read stated | Thresholds and package names recalled from memory |
| Sub-agents | Fresh context, handed everything they need | Assumed to see the conversation |

BAD

> **Do not** report unstable estimates. **Never** rank areas without checking. Always be rigorous about uncertainty.

GOOD

> An area below 5,000 person-years gives an **unstable** estimate, so pool more years or merge areas before ranking it. Done when each estimate has an interval, or a written reason it has none.

The good version names the condition, gives the reason, says what to do, and ends on something checkable. It is also shorter.

## 1. Decide whether it should exist

Search the catalog for the behaviour first. Prefer, in order: a sentence in an existing skill, a new reference file in an existing skill, a new skill. A new skill spends the shared pointer budget and needs every registration in step 6, so it has to cover work no current skill reaches.

Done when you can name the nearest existing skill and say why it cannot hold this.

## 2. Read before writing

Read one methodsmith skill of the same shape (a script-backed one, a router, a reviewer) and `plugins/methodsmith/AGENTS.md`. Read `references/lessons.md` in this skill: it holds what broke the last time and why.

## 3. Write the body

Write in this order: the opening idea, the `## Skill Value` block the tests require, the steps, the hand-offs to other skills.

- Give each step its reason and its "Done when" line.
- Put when-to-use in the pointer only. In the body it cannot trigger anything.
- Call another skill as "load the `method-x` skill".
- When a step starts a sub-agent, say it starts with a fresh context window, and list what to pass it. It cannot see the conversation, including safety boundaries already resolved.

Done when a reader who has never seen the skill could run each step and tell when it is finished.

## 4. Disclose the rest

Move anything only some runs need into `references/`, one topic per file. The pointer in the body says when to read it ("Read `references/<topic>.md` in full before clustering"). A skill that cites literature copies the shared evidence-access block and adds its own sources below it.

Put arithmetic and file handling in `scripts/` with a test, and have the body run it through an absolute `SKILL_DIR` path, because the shell starts in the user's project.

Done when the body holds only what every run needs.

## 5. Write the pointer last

Now that the body exists, write the `description`: a third-person verb, what the skill does, then "Use when" with one trigger per distinct case. Aim for under 180 characters; the whole catalog shares one budget.

## 6. Register and prune

For a new skill, read `references/registration.md` and work through it. For an edit, run the tests that read the skill, since many pin exact phrases.

Then prune. Read the body one sentence at a time and ask whether the agent would behave differently without it. Delete the ones that fail, whole. Aim for 3 to 7 KB.

Done when `bun test`, `bun run typecheck`, `bun run release:validate`, and `bun run eval:validate` pass, and you have reread the body once after the last edit.

## 7. Say what you did not check

In the pull request, list what was not run or not read: eval sets written but not executed, sources matched by citation only, package names not confirmed. A reviewer can only weigh the gaps they are told about.
