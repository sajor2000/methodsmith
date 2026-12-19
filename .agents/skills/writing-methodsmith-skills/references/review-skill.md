# Reviewing a skill change, or answering review

Read when judging someone's change to a skill, or acting on findings from a person or a review bot.

## Reviewing

Give each finding one class, with the evidence that class needs:

| Class | Use for | Evidence |
|---|---|---|
| **Change** | The skill will make an agent do the wrong thing, or leaves out something it needs | The line, and the run or reasoning that shows the failure |
| **Verify** | A claim you could not check: a threshold, a package function, a platform behaviour | What to run or read to settle it |
| **Consider** | A cheaper place for a line, a clearer word | One sentence; the author may decline |

Look for, in this order:

1. **Was a failure observed?** A change with no baseline is a guess.
2. **Does every added line earn its place?**
3. **Does the form match the failure?** A prohibition written for a shape problem, or soft guidance for a discipline problem.
4. **Is anything stated twice,** or pointed at through two levels of reference?
5. **Can each step's "Done when" be checked?**
6. **Are the facts sourced,** and are recalled ones marked?
7. **Did the checks its risk needs run,** and does the report say what did not?

Review the files, not the summary of them.

## Answering review

1. **Read the code the finding points at** before deciding. A "major" label can sit on a nit, and a "minor" one on a real privacy gap.
2. **Give each finding a verdict:** fix, decline with a reason, or cannot verify.
3. **Fix at the layer that owns the problem.** If two findings come from one cause, make one change.
4. **Expect follow-ons.** A fix that isolates, moves, or removes something opens the next gap. After fixing, reread the block as a fresh reader and list what it now lacks before the reviewer does.
5. **Reply in the thread** with what changed and the commit, then resolve it.

Done when each finding has a verdict backed by the file it points at, and no block was patched twice for the same cause.
