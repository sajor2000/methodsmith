---
name: method-qc-view
description: "Shows data-QC issues as tables and figures, explains each, and records the decision. Use when a data-QA run flags issues."
argument-hint: "[extract_id or data file path, optional --report reports/data-qa/<extract_id>.md]"
---

# Data QC Viewer

## Skill Value

- **Problem it solves:** A QA report lists findings, but a person cannot judge a data problem or choose what to do about it without seeing it.
- **Use when:** The user wants to look at data-quality issues, understand what a finding means for the study, or decide how to handle it.
- **Output:** One evidence table or figure per issue, a plain-language issue card with decision options, and a recorded decision file.
- **Ask only if:** The data file, the extract id, or the person's choice for an issue cannot be inferred.
- **Do not do:** Do not change, clean, or lock data, pick the decision for the user, or draw publication figures.
- **Interaction:** Check repo/config/chat evidence first. Ask one decision at a time; use the current harness's blocking question UI when available, otherwise present numbered choices and wait.

Turn each data-QC finding into something a person can see, understand, and decide on. This skill is read-only: it shows evidence and records choices; the fixes belong to the analysis workflow.

## Workflow

1. **Collect the issues.** Read the QA report (`reports/data-qa/<extract_id>.md`, or `--report`) and list each `block` and `warn` finding with its check, variable, and bucket. With no report, offer to run the `method-data-qa` skill first, or profile the named file with the views below and treat each view's anomalies as the issue list. *Done when* you can state the issue count and the data file each issue points to.
2. **Resolve the data boundary before reading data.** Read `phi_environment.mode` in `.methodsmith/config.local.yaml` (worktree, then main checkout; legacy `compliant: true` = `approved`, `compliant: false` = `schema-only`, `sensitive_data: false` = `no-sensitive-data`; any schema-only signal wins; unreadable or unset in a headless run = `schema-only`). `approved` or `no-sensitive-data`: proceed silently. `schema-only`: aggregates only, counts under 11 suppressed, no minimum, maximum, or example values. If unset in an interactive run, ask once (`Approved endpoint: full access`, `Not approved or unsure: schema-only`, `No sensitive data: public or synthetic`). *Done when* the mode is known; pass it to every view as `--mode approved` or `--mode schema-only` (both `approved` and `no-sensitive-data` map to `approved`).
3. **Show the evidence, one issue at a time**, blocks first, then warns; info findings only on request. Pick the display from `references/issue-displays.md`, then run the bundled view. The shell starts in the project root, so anchor the script and check it exists:

   ```bash
   SKILL_DIR="<absolute path of the directory containing this SKILL.md>";
   python3 "$SKILL_DIR/scripts/qc_views.py" missingness data/extract.parquet --mode schema-only --figure reports/data-qa/figures/<extract_id>/missingness.png
   ```

   Views: `missingness`, `values`, `range`, `duplicates`, `sentinels`, `dates` (options in `--help`). For `values`, pass `--col-class categorical|identifier|free-text` from the data dictionary; in `schema-only` mode only `categorical` is displayed, and identifier-like names or values are hidden in every mode. Use the first interpreter found among `python3`, `python`, `py`. If pandas is missing or no view fits, build the display in the project's own stack from the recipe in `references/issue-displays.md`. In `schema-only` mode with the guard active, run it as `method-safe-run -- <command>` (path in the guard's deny message), or hand the command to the user to run in their own terminal and read their pasted output.
   - **Terminal:** paste the markdown table from stdout into the reply. In `approved` mode only, a short row-level data frame (at most 10 rows, identifier and free-text columns masked) may be printed in the terminal to show an issue; never write rows into a saved file.
   - **IDE:** save each figure under `reports/data-qa/figures/<extract_id>/` and embed it in the reply with markdown image syntax and its absolute path so the IDE renders it. Link the report and decision file by absolute path.
   - *Done when* each issue has one table or figure on screen. A suppressed cell (`<11`) is stated as suppressed, never estimated.
4. **Explain it in plain language** as an issue card, in this order: what the display shows (numbers from the output only), why it matters for this study (name the variable's role in the SAP when a SAP exists, otherwise say the role is unknown), and the options with the consequence of each. Recommend one option and say why; do not hide the alternatives. Do not claim a cause the data cannot show; say what check would find it.
5. **Get the decision.** Ask with the blocking question tool, one issue per question, using the options in `references/decision-record.md` (labels self-contained, at most four). The user decides. A decision never edits data, lifts a NO-GO, or approves a warning on a PI's behalf.
6. **Record it.** Write or update `reports/data-qa/<extract_id>-decisions.md` from the template in `references/decision-record.md`: issue, evidence file, decision, who decided, date, and the follow-up owner. Leave an undecided issue as `pending`. Warnings that need PI acceptance go to the project sign-off ledger through the `method-signoff` skill, by a human.
7. **Hand off.** State the counts and the next step (re-extract, apply the documented rule in `method-work`, or re-run `method-data-qa` after changes), then emit:

   ```
   __CE_QC_VIEW__ wave=<id> issues=<n> decided=<n> pending=<n> decisions=<path> figures=<dir>
   ```

## Rules

- Exploratory QC figures use plain defaults and a colorblind-safe palette; for a figure that will appear in a paper, hand off to the `method-figure` skill.
- Never print identifiers, free text, dates of birth, or the values of a single record in `schema-only` mode, and never save row-level values to any file in any mode.
- Show what the data shows; do not run models or tests here.
- When the user wants an interactive view, offer the `method-marimo` skill for a notebook with the same views.

## References

- `references/issue-displays.md`: the display to use for each QA check (read at step 3).
- `references/decision-record.md`: decision options and the decisions-file template (read at steps 5 and 6).
