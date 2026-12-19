# Skill standard audit, 2026-12-19

All 75 shipped skills checked against the writing standard in `.agents/skills/writing-methodsmith-skills`.

## How to read this

The checks are text heuristics run by `scripts/maintenance/skill-standard-audit.py`. A flag marks a place to look. It is not a finding, and no skill was rewritten on the strength of a flag.

Four flagged skills were read by hand to see how well the flags hold:

| Flag | What the spot check showed |
|---|---|
| Steps without a done line | Weak. `method-checklist` ended on a "Completion check" the first pattern missed, and the steps of `method-cohort`, `method-question` and `method-worktree` each end by writing a named file or signal. The flag means "no explicit done line", which is not the same as "no way to tell it is finished" |
| Nested references | Mostly intended. `method-review`'s routing file points at the checklist files by design. Of 239 pointers from one reference to another, 52 lead to a file `SKILL.md` never names; those 52 are the ones worth reading |
| Dated text | Mostly version strings given as examples, not text that will go stale |
| No opening idea | Holds better: these skills go from the title to the Skill Value block to the first step with no sentence saying what the skill is for |

The standard says to change a skill only after watching an agent fail with it. That has not been done for any skill listed here, so this audit ends in a worklist, not in edits.

## Worklist, in the order I would take it

1. **Skills within 10% of the 16,000-byte cap** (11). They cannot take another sentence, so any future fix forces a trim. Reading each for lines that fail the admission test is the most useful next step.
2. **Prohibition-heavy skills** (12, at 12 or more prohibitions per 1,000 words). For each, decide per rule whether the failure is a skipped discipline, where a prohibition is right, or an output-shape problem, where a positive recipe works better.
3. **Skills with no opening idea** (14). One sentence each, after a baseline run shows the agent misreads the skill's purpose.
4. **The 52 reference files reachable only through another reference.** Check that an agent actually reaches them.

Each change needs the baseline, the tests that read the skill, and an eval case, as the repository rules require.

## Fixed in this change

`method-small-area`, written before the standard was refined, was rechecked against it:

- one reference pointed at another reference; it now relies on the body's own step;
- two thresholds written from general knowledge (the "about 20 events" rule and the silhouette-width cut points) are now labelled as conventions to source before citing.

Its other gap cannot be fixed after the fact: no baseline run was recorded before it was written.

## Results

Skills audited: 75

## Flag counts

| Flag | Skills |
|---|---|
| steps without a done line | 26 |
| nested references | 18 |
| no opening idea | 14 |
| prohibition-heavy | 12 |
| near byte cap | 11 |
| dated text | 5 |
| exception clauses | 3 |
| effort words | 1 |
| no flags | 17 |

## Per skill

| Skill | KB | Steps | Done lines | Prohibitions per 1,000 words | Caps | Effort words | "unless" | Flags |
|---|---|---|---|---|---|---|---|---|
| `method-work` | 15.8 | 10 | 2 | 13.3 | 0 | 0 | 2 | no opening idea, prohibition-heavy, nested references, near byte cap |
| `method-brainstorm` | 15.2 | 13 | 0 | 6.0 | 1 | 0 | 3 | steps without a done line, nested references, near byte cap |
| `method-compound-refresh` | 15.8 | 8 | 0 | 8.0 | 0 | 1 | 1 | no opening idea, steps without a done line, near byte cap |
| `method-ideate` | 15.8 | 9 | 0 | 7.8 | 0 | 0 | 3 | steps without a done line, nested references, near byte cap |
| `method-marimo` | 6.0 | 0 | 0 | 14.0 | 0 | 0 | 1 | no opening idea, prohibition-heavy, nested references |
| `method-optimize` | 15.9 | 19 | 4 | 5.6 | 0 | 0 | 1 | no opening idea, nested references, near byte cap |
| `method-review` | 15.8 | 0 | 0 | 10.0 | 0 | 0 | 1 | no opening idea, nested references, near byte cap |
| `method-adversarial-review` | 6.4 | 5 | 0 | 12.5 | 0 | 0 | 1 | steps without a done line, prohibition-heavy |
| `method-citations` | 15.0 | 5 | 0 | 11.7 | 0 | 0 | 0 | steps without a done line, near byte cap |
| `method-cohort` | 13.9 | 7 | 0 | 6.2 | 1 | 0 | 1 | steps without a done line, dated text |
| `method-compound` | 14.2 | 5 | 3 | 6.5 | 0 | 0 | 4 | exception clauses, nested references |
| `method-data-qa` | 14.5 | 7 | 0 | 5.0 | 0 | 0 | 3 | steps without a done line, near byte cap |
| `method-doc-review` | 13.8 | 3 | 0 | 4.3 | 0 | 0 | 0 | steps without a done line, nested references |
| `method-language-detect` | 3.2 | 4 | 0 | 17.0 | 0 | 0 | 0 | steps without a done line, prohibition-heavy |
| `method-meta-analysis` | 12.2 | 7 | 0 | 4.9 | 0 | 0 | 0 | steps without a done line, nested references |
| `method-plan` | 15.8 | 15 | 1 | 8.6 | 2 | 0 | 0 | nested references, near byte cap |
| `method-pr` | 15.5 | 8 | 2 | 8.2 | 0 | 0 | 1 | nested references, near byte cap |
| `method-prereg` | 10.6 | 4 | 0 | 6.0 | 0 | 0 | 0 | no opening idea, steps without a done line |
| `method-question` | 12.8 | 7 | 0 | 2.9 | 0 | 0 | 0 | steps without a done line, dated text |
| `method-r` | 4.6 | 0 | 0 | 9.5 | 0 | 0 | 0 | no opening idea, nested references |
| `method-research-state` | 4.7 | 5 | 0 | 13.2 | 0 | 0 | 0 | steps without a done line, prohibition-heavy |
| `method-sessions` | 11.8 | 7 | 0 | 8.1 | 0 | 0 | 1 | steps without a done line, dated text |
| `method-setup` | 13.3 | 5 | 0 | 9.8 | 0 | 0 | 4 | steps without a done line, exception clauses |
| `method-worktree` | 5.5 | 3 | 0 | 13.3 | 0 | 0 | 0 | steps without a done line, prohibition-heavy |
| `method-clean-branches` | 3.9 | 5 | 0 | 10.9 | 0 | 0 | 0 | steps without a done line |
| `method-clif` | 12.7 | 5 | 0 | 3.3 | 0 | 0 | 2 | steps without a done line |
| `method-clif-meta-analysis` | 5.8 | 0 | 1 | 6.6 | 0 | 0 | 0 | no opening idea |
| `method-clifpy` | 9.3 | 0 | 0 | 6.2 | 0 | 0 | 0 | dated text |
| `method-commit` | 7.2 | 7 | 0 | 8.2 | 0 | 0 | 1 | steps without a done line |
| `method-debug` | 15.8 | 10 | 6 | 7.6 | 0 | 0 | 2 | near byte cap |
| `method-fabric` | 4.6 | 0 | 0 | 10.8 | 0 | 0 | 0 | no opening idea |
| `method-figure` | 8.8 | 0 | 0 | 4.2 | 0 | 0 | 1 | nested references |
| `method-genome-build` | 6.8 | 4 | 0 | 5.6 | 0 | 0 | 0 | steps without a done line |
| `method-grill` | 9.7 | 0 | 0 | 10.8 | 0 | 0 | 1 | no opening idea |
| `method-handoff` | 1.9 | 0 | 1 | 12.2 | 0 | 0 | 0 | prohibition-heavy |
| `method-journal-select` | 5.1 | 0 | 0 | 11.2 | 0 | 0 | 0 | no opening idea |
| `method-lit-search` | 4.6 | 0 | 0 | 9.8 | 0 | 1 | 1 | no opening idea |
| `method-ml-track` | 10.6 | 6 | 0 | 7.5 | 0 | 0 | 1 | steps without a done line |
| `method-model-choice` | 10.0 | 0 | 0 | 8.2 | 0 | 0 | 0 | nested references |
| `method-notebook-standards` | 5.3 | 0 | 0 | 8.0 | 0 | 0 | 0 | no opening idea |
| `method-numbers` | 12.3 | 0 | 1 | 10.5 | 0 | 0 | 1 | no opening idea |
| `method-phenotype` | 13.5 | 8 | 1 | 8.1 | 0 | 0 | 4 | exception clauses |
| `method-pubmed` | 8.2 | 4 | 0 | 4.2 | 0 | 0 | 1 | steps without a done line |
| `method-qc-view` | 6.4 | 0 | 1 | 13.0 | 0 | 0 | 0 | prohibition-heavy |
| `method-release-notes` | 9.0 | 8 | 0 | 9.5 | 0 | 0 | 0 | steps without a done line |
| `method-report-bug` | 5.2 | 5 | 0 | 7.2 | 0 | 0 | 0 | steps without a done line |
| `method-resolve-feedback` | 4.7 | 0 | 0 | 9.3 | 0 | 0 | 0 | nested references |
| `method-revision` | 4.2 | 0 | 0 | 14.2 | 0 | 0 | 1 | prohibition-heavy |
| `method-sap` | 12.8 | 0 | 0 | 5.7 | 0 | 1 | 0 | nested references |
| `method-sap-workbook` | 12.8 | 7 | 0 | 2.6 | 0 | 0 | 1 | steps without a done line |
| `method-sas-stata` | 3.4 | 0 | 0 | 15.9 | 0 | 0 | 0 | prohibition-heavy |
| `method-section-check` | 9.1 | 0 | 0 | 5.4 | 0 | 3 | 0 | effort words |
| `method-sprint` | 9.9 | 0 | 0 | 3.7 | 0 | 0 | 1 | dated text |
| `method-study` | 7.1 | 0 | 0 | 16.6 | 0 | 0 | 0 | prohibition-heavy |
| `method-table1` | 8.1 | 0 | 0 | 10.4 | 0 | 0 | 2 | nested references |
| `method-trial-design` | 11.0 | 6 | 5 | 9.1 | 0 | 0 | 2 | nested references |
| `method-update` | 9.5 | 5 | 0 | 8.3 | 0 | 0 | 0 | steps without a done line |
| `method-voice` | 7.2 | 0 | 0 | 12.5 | 0 | 2 | 1 | prohibition-heavy |
| `method-anti-slop` | 6.7 | 0 | 0 | 6.2 | 0 | 2 | 0 | - |
| `method-checklist` | 10.0 | 6 | 1 | 8.6 | 0 | 0 | 1 | - |
| `method-clif-audit` | 5.7 | 0 | 0 | 7.6 | 0 | 0 | 0 | - |
| `method-clif-template` | 5.2 | 0 | 0 | 10.9 | 0 | 0 | 0 | - |
| `method-evidence-map` | 8.8 | 5 | 1 | 6.8 | 0 | 0 | 1 | - |
| `method-extract` | 8.5 | 6 | 1 | 4.2 | 0 | 0 | 0 | - |
| `method-model-card` | 8.7 | 5 | 1 | 5.9 | 0 | 0 | 0 | - |
| `method-notebook-edit` | 4.6 | 0 | 0 | 10.9 | 0 | 0 | 0 | - |
| `method-omics-qc` | 7.1 | 6 | 1 | 6.3 | 0 | 0 | 0 | - |
| `method-power` | 13.8 | 6 | 1 | 3.5 | 0 | 0 | 0 | - |
| `method-presubmit` | 8.6 | 0 | 2 | 8.1 | 0 | 1 | 1 | - |
| `method-signoff` | 2.9 | 0 | 0 | 10.4 | 0 | 0 | 0 | - |
| `method-small-area` | 6.8 | 8 | 5 | 3.9 | 0 | 0 | 1 | - |
| `method-submission-package` | 6.9 | 0 | 2 | 6.2 | 0 | 0 | 0 | - |
| `method-verify` | 7.8 | 4 | 2 | 8.9 | 0 | 0 | 0 | - |
| `method-workflow` | 9.3 | 3 | 1 | 7.5 | 0 | 0 | 0 | - |
| `method-write` | 12.3 | 0 | 0 | 11.3 | 0 | 0 | 1 | - |
