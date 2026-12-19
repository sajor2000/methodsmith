# Lessons from earlier skill work

Read before writing or editing a skill. Each entry is something that went wrong, why, and what to do instead.

## Writing

- **A rule list reads as noise.** The first draft of a multi-step skill was 8.5 KB of bullets and prohibitions. Rewritten with an opening idea, reasons, and "Done when" lines, it was 6.8 KB and said more. Start from the idea.
- **"When to use" in the body is dead weight.** The skill has already loaded by the time the body is read. The line was removed from every skill; the test now rejects it.
- **One phrase for one action.** Skills reached each other with "use", "run", "invoke", "route to", and "hand off to". One phrase, "load the `method-x` skill", is now enforced for loadable skills. User-only skills are the exception: tell the user to run them.
- **A fresh sub-agent knows nothing.** Adding "start with a fresh context window" to a dispatch removed everything the sub-agent used to inherit. Review then found, round after round, what was missing from the hand-off: the data boundary, the no-commit rule, the user's test-first request, domain guardrails, the path of a required runner, and what to do when blocked. When you isolate a sub-agent, list everything it must be told in the same edit.
- **A stop rule belongs with the loop.** A task loop with no limit on failed attempts will retry or weaken the test. State the limit, the status to report, and that the test is not to be changed.

## Evidence

- **Measure before proposing.** Counts from a quick text search suggested most skills lacked loop limits and that descriptions were bloated. Reading the skills showed limits already present and descriptions already short. Label a heuristic as a heuristic, and read before recommending a rewrite.
- **Read the source before quoting it.** A checklist's items were quoted only after its open-access text was read, and reading it showed a scope limit that changed the advice: the guideline was not written for the case first assumed.
- **Say which facts are recalled.** Package and function names, and conventional cut points, were written from memory. They are marked unverified, and the skill tells the agent to confirm each in the installed version.
- **Verify platform claims on the platform.** Whether Codex honours a metadata file was settled by installing the plugin into an isolated Codex home and rendering the model-visible prompt, on `main` and on the branch.

## Tests and tools

- **Tests pin phrases.** Shortening a sentence in `method-work` broke a contract test that matches its wording. After any edit, run the tests that read that skill: `grep -rl "<skill-name>" tests | sed 's|^|./|' | xargs bun test`.
- **The byte cap bites at the margin.** A skill at exactly 16,000 bytes has no room for one more sentence. Trim nearby wording in the same change, and recheck with `wc -c`.
- **The description budget is shared.** Adding a skill can fail because the catalog's total is full. Shorten user-only descriptions to make room.
- **A module-level `afterAll` covers one file.** Bun evaluates a shared test helper once, so its cleanup ran for the first test file only and the rest leaked temp directories until the disk ran out of inodes. Register cleanup from each test file.
- **Skip conditions must name every dependency.** Tests that needed pandoc checked only for an R package, and failed instead of skipping where pandoc was absent.
- **A date rule can force a false record.** A test required every registry entry to carry the date of the last full pass. A later entry needs its own date; the rule now allows that.

## Review

- **Review bots find follow-ons of your last fix.** Each round on one pull request raised gaps opened by the previous round's edit. Fix what is valid, say what you fixed in the thread, and expect another round.
- **Check the claim, not the label.** A finding marked "major" can be a nit, and one marked "minor" can be a real privacy gap. Read the code it points at before acting.
- **Report the checks you ran, with numbers.** "Full suite: 2143 pass, 0 fail" and "eval set written, not run" let a reviewer decide. "Tests pass" does not.
