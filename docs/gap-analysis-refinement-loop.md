# Gap analysis refinement loop (PR #184)

Iterative audit of all 72 methodsmith skills against OpenScientist, Matt Pocock's skills, and clinical research workflow practice. Each round: scan, fix top gaps, verify, commit.

## Round 1 (2026-12-14)

### Gaps found (ranked)

1. **Snippet-vs-abstract gate lived only in `method-research-state`** — manuscript and citation-ledger workflows had identifier integrity (`verify_references.py audit`) but no shared offline check that quoted text appears in cached abstracts. High impact for citation honesty.
2. **Sprint open lacked plugin version stamp** — reproducibility gap vs OpenScientist-style provenance; reviewers could not tie a sprint to the Methodsmith build in use.
3. **`docs/setup.md` did not distinguish exploratory vs confirmatory paths** — clinical researchers could open sprints or SAP work without understanding when `research-state.yaml` vs locked SAP applies.
4. **Rename table in setup.md missing the research-state command row** — drift vs `rebrand-mapping.json` (caught by `migration-docs.test.ts`).
5. **Deferred: automatic `methodsmith_version` at setup without user-provided manifest** — marketplace installs do not expose a stable path inside the study repo; setup documents recording version when known but does not shell out to Claude marketplace APIs.

### Fixes

- `method-citations`: `audit-snippets` subcommand on `--ledger` and `--research-state`; SKILL §5; eval expectation in skill-creator set.
- `method-sprint`: `methodsmith_version` on open from config or methodsmith dev tree; schema + test.
- `method-setup`: `stack_profile.methodsmith_version` template and save guidance.
- `docs/setup.md`: exploratory vs confirmatory table and handoff prose; rename table row for research-state.
- Tests: `verify-references.test.ts`, `sprint-signoff.test.ts` (open stamp).

### Verification

- `bun test` on touched tests; `bun run typecheck`; `bun run release:validate`; `bun run eval:validate` (including updated `method-citations` evals).

## Round 2 (2026-12-14)

### Gaps found

1. **Handoff prose** — `method-research-state` validated snippets locally but did not point to `method-citations` `audit-snippets` before manuscript delivery.
2. **`method-sprint` SKILL** — open step listed `commit_open` only; script already stamps `methodsmith_version`.

### Fixes

- Cross-links in `method-research-state/SKILL.md` and `method-sprint/SKILL.md` (documentation only).

### Deferred

- **Hosted autonomous discovery loop** — explicitly out of scope per maintainer direction.
- **Unified literature handoff artifact** between `method-pubmed`, `method-lit-search`, and `method-evidence-map`** — overlaps are documented in `method-research-state/references/evidence-access.md`; a single CSV handoff would be a larger CLI/converter change.
- **Behavioral eval cases for snippet audit** — seam covered by `verify-references.test.ts` and research-state validator tests; no new `evals/methodsmith/cases/` entry this round.

## Round 3 (2026-12-14)

### Gaps found (ranked)

1. **Submission and pre-submit gates never ran `audit-snippets`** — Round 1 added the seam; clinicians hit `method-presubmit` / `method-submission-package` without a snippet mismatch blocker.
2. **`method-workflow` detected research-state but still pushed confirmatory cards** — pilots with draft SAP got sprint/work advice too early.
3. **`method-research-state` PHI/MCP egress thinner than lit siblings** — no completion check before READY; YAML fields could hold row text.
4. **`method-evidence-map` overlapped ambiguous paper hunts** — no reverse handoff to `method-lit-search`.
5. **CI: `method-review` SKILL.md over 16000 bytes** after linking `spec-standards-axes.md`.

### Fixes

- `method-presubmit` / `method-submission-package` (+ journal checklist): blocking `audit-snippets` step; skill-creator expectations.
- `method-workflow` Phase 2 + `state-detection.md`: exploratory-track banner when research-state present and SAP not locked; workflow eval updated.
- `method-research-state`: MCP egress + completion check; eval expectations for snippets and PHI.
- `method-evidence-map` Skill Value: route ambiguous paper hunts to `method-lit-search`.
- Trimmed `method-review` SKILL.md under 16000 bytes while keeping the Spec-axis link.

### Deferred

- Auto `methodsmith_version` from marketplace (needs J.C.).
- `--strict` as default at submission (needs J.C.).
- Hosted autonomous discovery loop (out of scope).
- Unified pubmed/lit-search/evidence-map CSV handoff (larger converter change).

## Post-loop CI fix (2026-12-14)

After the first CI run on `994ef70d`, six tests failed on `method-research-state` landing without full rename/sync:

- Regenerated `method-update/references/renamed-commands.md`; exploratory `lifecycle-paths` now orders `method-model-choice` before `method-plan`.
- `method-review/SKILL.md` links `spec-standards-axes.md`; gap log avoids rebrand residue; validator drops stale `pip install pyyaml` wording.

Commit: `3414c80c`. `rename.ts --check` clean.

## Round 4 — Matt seams finish (2026-12-14)

Closed remaining Matt Pocock follow-ups with TDD at the seams:

1. **`method-update` stamps version** — `stamp_methodsmith_version.py` writes `stack_profile.methodsmith_version` (preserves unrelated keys); skill §4; seam tests.
2. **Plan Testing seam** — required field in `plan-structure.md` §3.5 for feature-bearing units.
3. **Review Spec alignment** — output template subsection when plan/SAP found.
4. **User-invocation audit** — registry test for `disable-model-invocation` on user-only skills.
5. **Setup links** — gap analyses + post-update stamp guidance in `docs/setup.md`.

## Remaining gaps (ranked for J.C.)

| Rank | Gap | Why deferred |
| --- | --- | --- |
| 1 | Auto-detect marketplace version inside `method-setup` without user confirm | Harness-specific cache paths; `/method-update` stamp covers the post-install path. |
| 2 | Behavioral eval case: citation snippet gate end-to-end | Script tests suffice for CI; live eval needs PubMed-free synthetic ledger fixture in `evals/methodsmith/cases/`. |
| 3 | Trigger disambiguation: `method-lit-search` vs `method-pubmed` vs `method-evidence-map` | Partially addressed in research-state evidence-access; fuller trigger matrix is a 72-skill editorial pass. |
| 4 | OpenScientist-style autonomous iteration in-repo | Rejected by design; human-led exploratory loop only. |
| 5 | Fowler smell appendix in `method-review` | Optional; noise risk on R/Python analysis repos. |

## Decisions for J.C.

1. **Snippet strictness** — Should `audit-snippets` default to `--strict` (fail on unchecked) for submission-package gates, or keep mismatch-only as the hard fail?
2. ~~**Version stamping policy**~~ — Closed: `/method-update` stamps when the installed version is known; setup still records it when known at interview.