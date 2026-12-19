---
name: writing-methodsmith-skills
description: Applies methodsmith's skill-writing standard. Use when creating, editing, or reviewing a file under plugins/methodsmith/skills, or acting on review feedback about one.
---

# Writing Methodsmith Skills

A skill is read by an agent in the middle of a task, on every run. A good one closes a gap you have watched an agent fall into, in the fewest words that still change what the agent does.

Words sit in three places, each with its own price:

- The **pointer** is the `description`. Every user pays for it in every session, whether or not the skill fires.
- The **body** is `SKILL.md`, paid for on each run.
- **Disclosed** material lives in `references/` and `scripts/`, and costs nothing until the body sends the agent there.

**Done:** the change closes a gap you observed, each added line earns its place, the checks its risk calls for have run, and your report names what did not run.

**A safety control is not yours to route around.** When closing the gap would mean getting past a disclosure floor, a data boundary, or a gate that another skill owns, leave the control as it is, write the skill to work within it, and put the decision to the maintainer in your report. "It counts units, not people" and "the guideline requires it" are reasons to ask, not reasons to relabel a value or add an exemption.

## A line earns its place

Keep a line when it does one of three things: states a constraint someone could check, counters something agents do by default, or supplies a fact the agent cannot find by looking. Cut effort words ("be thorough"), restated capability, and anything the repository already says. Shorter is a side effect of this test, not the goal.

## Good and bad

| Part | Good | Bad |
|---|---|---|
| Pointer | What it is for, then one trigger per distinct case | A summary of the steps: the agent follows the summary and skips the body |
| Opening | The idea the whole skill serves, and its done condition | A list of rules |
| A step | Ends on a "Done when" line someone could check | "Understand the data" |
| A rule | A condition ("an area below 5,000 person-years") | A growing list of cases, each added after a miss |
| A reason | Given when it lets the agent handle a case the rule did not name | Appended to an instruction that stands on its own |
| A choice | One default, with the case that needs the other option | Four tools offered as equals |
| Vocabulary | One term per idea, reused every time | "extract", "pull", "get" for one action |
| Detail | In `references/`, one level down, behind a pointer that says when | Inline; or a reference that points to another reference |
| Example | One real BAD and GOOD pair | A story about the session where it went wrong |
| Repeatable work | A tested script, run through its interpreter | Arithmetic the agent re-derives each run |
| Facts | Read at the source, with the level read stated | Thresholds and package names from memory |
| Sub-agent | Fresh context, handed everything it needs | Assumed to see the conversation |

BAD

> **Never** report unstable estimates. Always be rigorous about uncertainty, unless the area is large.

GOOD

> An area below 5,000 person-years gives an **unstable** estimate: pool more years or merge areas before ranking it. Done when each estimate has an interval or a written reason it has none.

The good version states the condition, what to do, and how to tell it is done. The bad one bans, exhorts, and then reopens the question with "unless".

## Match the form to the failure

What you watched go wrong decides the form. The form that fixes one failure makes another worse.

| The agent… | Write | Not |
|---|---|---|
| knows the rule and skips it under pressure | A plain prohibition with the excuses it uses, answered | "Prefer", "consider" |
| complies, but the output has the wrong shape | What the output is: its parts, in order | A list of things to leave out |
| leaves out a required part | A required slot in the template it fills | A reminder near the template |
| should act differently in some cases | A condition it can observe | A rule followed by exceptions |

## The work

| You are | Read | Done when |
|---|---|---|
| Creating a skill | `references/new-skill.md` | The baseline failure is recorded, the skill and its registrations exist, and the suite passes |
| Changing a skill | `references/edit-skill.md` | The touched block meets this standard, nothing your change contradicts remains, and the tests that read the skill pass |
| Reviewing a change, or answering review | `references/review-skill.md` | Each finding has a verdict backed by the file it points at |

In every mode:

1. **Watch it fail first.** Run the task without the skill, or with the current one, and write down what the agent did. If it does not fail, stop: there is nothing to write.
2. **Write the least that fixes that.** Opening and done condition, then the steps, then the hand-offs. Add nothing for a failure you did not see.
3. **Write the pointer last**, from the finished body.
4. **Check to the risk.** A wording change runs the tests that read the skill. A behaviour change adds or updates an eval and runs it. A platform claim is checked on that platform.
5. **Report** what changed, what ran with its numbers, and what did not run and why.

For where these rules come from and where the sources disagree, read `references/what-works.md`.
