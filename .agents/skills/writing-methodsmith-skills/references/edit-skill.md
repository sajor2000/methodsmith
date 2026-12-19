# Changing a methodsmith skill

Read before editing a `SKILL.md`, a reference, or a bundled script's instructions.

## Find what the line protects before you touch it

A line that looks like padding may be holding something up. For the block you are changing, look for:

- a test that matches its wording: `grep -rl "<skill-name>" tests | sed 's|^|./|' | xargs bun test`;
- a `docs/solutions/` entry that records why it was added;
- the commit that added it: `git log -S "<phrase>" -- <file>`.

Found: keep the line unless what it protected is gone, and say what it protects. Not found: apply the admission test in `SKILL.md`. For each "must" you remove, name what now decides that step. If the answer is "the agent, if it feels like it", the line was a gate and stays.

## Make the change

1. **Reproduce the gap** on the current skill and keep the transcript or output.
2. **Remove before adding.** Clear what fails the admission test in the block first; the fix is often a deletion.
3. **State the condition.** When you are about to write "and also when X", name what X is a case of and write that once.
4. **Change it in one place.** If the same meaning lives in two files, move it to the one that owns it and point from the other.
5. **Check nothing contradicts it.** Search the skill and its references for the old behaviour.

## Limits that bite at the margin

- `SKILL.md` has a byte cap. A skill sitting at the cap needs nearby wording tightened in the same change; recheck with `wc -c`.
- Changing a `description` needs `bun run legacy:fingerprints`, and the catalog's total description budget may already be full.
- Isolating a sub-agent removes everything it used to inherit. In the same edit, list what it must now be told.

## Check

Run the tests that read the skill, then the full suite. A change to what the skill makes an agent do needs its eval case added or updated and run twice in fresh contexts through `/skill-creator`. If you cannot run it, say so in the report; do not describe an unrun eval as passing.

Done when the touched block meets the standard, nothing your change contradicts remains, and the tests that read the skill pass.
