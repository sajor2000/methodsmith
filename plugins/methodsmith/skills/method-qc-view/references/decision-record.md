# Decision record

## Options to offer

Offer at most four per issue, worded as what the person wants to happen. Pick the set that fits the issue; the first option is the recommendation when you have one.

| Option label | Meaning | Follow-up |
|---|---|---|
| Fix at the source and re-extract | The problem is upstream; request a corrected extract | Data owner; new wave via `method-data-qa` |
| Apply a documented rule | Exclude, recode, or impute by a rule written down before analysis | `method-work` implements; add the rule to the SAP or data notes |
| Accept as is and record a limitation | The issue is real but does not change the answer | PI accepts through `method-signoff`; limitation goes in the report |
| Not decided yet | Keep the finding open and the gate as it is | Owner and date to revisit |

Rules: the user chooses; a decision here never edits data, never locks a wave, and never clears a `block` finding. Accepting a `warn` is a human sign-off recorded in the ledger, not something this skill grants.

## Template: `reports/data-qa/<extract_id>-decisions.md`

```markdown
# Data QC decisions: <extract_id>

Mode: <approved | schema-only>. QA report: <path>. Date: <YYYY-MM-DD>.

| # | QA check | Variable | Evidence | Decision | Decided by | Follow-up owner | Status |
|---|---|---|---|---|---|---|---|
| 1 | QA-5 | <key> | <figure or table path> | <chosen option and rule> | <name> | <name> | decided |
| 2 | QA-7 | <var> | <path> | pending | - | - | pending |

## Notes

- <rule wording, limitation text, or data-owner request, one line each>
```

Keep one row per issue. Evidence paths point to saved aggregate figures or tables only; no row-level values appear in this file.
