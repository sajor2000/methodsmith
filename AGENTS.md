# Agent Instructions

This repository houses the `methodsmith` plugin (rigorous methods for statistics, machine learning, and meta-analysis), its Bun/TypeScript cross-platform converter CLI (`src/`), three marketplace catalogs (`.claude-plugin/`, `.cursor-plugin/`, `.agents/`), behavioral and skill-creator evals (`evals/`), and marketing/brand sources (`website/`, `docs/brand/`).

`AGENTS.md` is the canonical repo instruction file. Root `CLAUDE.md` only imports it — edit `AGENTS.md`, never `CLAUDE.md`.
When editing `plugins/methodsmith/`, also read `plugins/methodsmith/AGENTS.md` for skill/agent authoring rules.
When writing or editing a skill, load the `writing-methodsmith-skills` contributor skill (`.claude/skills/`, linked from `.agents/skills/`). It is not shipped in the plugin.

## Quick Start

```bash
bun install
bun test                  # full test suite
bun run typecheck         # tsc --noEmit
bun run release:validate  # plugin/marketplace manifest parity
bun run plugin:validate   # claude plugin validate (needs claude CLI)
bun run eval:validate     # behavioral eval case schema/digest checks
```

`docs/setup.md` is the single source of truth for install, first-run, safety-boundary, update, and migration instructions. The root `README.md` and `plugins/methodsmith/README.md` are landing pages (pitch, short install, inventory) that link into it; do not copy setup sections back into either.

## Working Agreement

- **Branching & merges:** Use a feature branch for non-trivial changes; keep using the current task branch unless asked otherwise. All changes to `main` go through PRs with passing CI (`test` + `release:validate`). Never direct-push or direct-merge `main`.
- **Safety:** Do not delete or overwrite user data. Avoid destructive commands.
- **Release versioning:** Release-please owns versions and release notes (`cli`, `methodsmith`, `marketplace`). Never hand-bump plugin/marketplace versions or hand-add release entries to `CHANGELOG.md` in routine PRs. Linked versions (`cli` + `methodsmith`) intentionally bump together — do not flag synced bumps as unnecessary. If `release:validate` reports drift, follow `docs/solutions/workflow/release-please-version-drift-recovery.md`.
- **Commit conventions:** Use conventional prefixes by *intent*, not file extension (`plugins/` Markdown/JSON is product code; reserve `docs:` for documentation-only changes). When `fix:` and `feat:` both seem plausible, default to `fix:`. Include the narrowest component scope (e.g., `cli`, `review`, `converters`, skill/agent name — never `methodsmith`). Never use `!` or `BREAKING CHANGE:` without explicit user confirmation.
- **Output paths:** Keep OpenCode output at `opencode.json` (deep-merged, never overwritten wholesale) and `.opencode/{agents,skills,plugins}`, with commands under `~/.config/opencode/commands/<name>.md`. Preserve stable generated output paths across targets.
- **Scratch space:** Default to OS temp (`mktemp -d -t <prefix>-XXXXXX` for per-run throwaway; `/tmp/methodsmith/<skill-name>/<run-id>/` for cross-invocation reusable scratch so macOS users aren't buried in `$TMPDIR`). Use `.context/methodsmith/<workflow>/` only when the artifact is CWD-repo-bound AND user-curated, repo+branch-inseparable, or core UX. Durable outputs belong in `docs/`.
- **Character encoding:** ASCII only for identifiers (filenames, agent/command/skill names). Pipe-delimited Markdown tables (`| col | col |`), never box-drawing characters. Prefer ASCII arrows (`->`, `<-`) in code blocks and terminal examples.

## Repo Surfaces & Maintenance

Check which surfaces a change affects before finishing:

- **CLI (`src/`, `package.json`):** Prefer explicit mappings over implicit magic; keep target-specific logic inside dedicated converters/writers; update fixtures and tests alongside behavior changes. Never import files outside `package.json`'s `"files"` list (`tests/npm-publish-readiness.test.ts`).
- **Plugin (`plugins/methodsmith/`):** Follow `plugins/methodsmith/AGENTS.md` and [`docs/solutions/skill-design/predictable-skill-authoring.md`](docs/solutions/skill-design/predictable-skill-authoring.md) (maintainer guidance only — runtime skills must remain self-contained).
  - After editing any skill or agent `description:`, run `bun run legacy:fingerprints` and commit `src/data/shipped-description-fingerprints.json` (`tests/description-fingerprints.test.ts`).
  - When removing a skill, agent, or command, register it in both `STALE_*` (`src/utils/legacy-cleanup.ts`) and `EXTRA_LEGACY_ARTIFACTS_BY_PLUGIN["methodsmith"]` (`src/data/plugin-legacy-artifacts.ts`) (`tests/legacy-registry-coverage.test.ts`).
  - **Reporting guidelines:** Never commit guideline source documents (PDFs/Word/supplements; enforced by `tests/source-document-guard.test.ts`). Encode rules in `plugins/methodsmith/skills/method-review/references/<name>-checklist.md` with official item IDs and source/licence header (verbatim only from CC BY/CC0; otherwise paraphrase) and verify in `guideline-registry.yaml`. **Newest guideline version only:** replace the old checklist in the same PR (delete old `<name>-checklist.md` and registry entry, add old name as an alias of the successor, record `supersedes` note; enforced by `tests/newest-guideline-version.test.ts`). Regenerate `docs/guideline-sources.md` (`bun run docs:guideline-sources`) and `THIRD-PARTY-NOTICES.md` (`bun run docs:third-party-notices`) — never hand-edit them.
  - **Style reference:** Consult [`multica-ai/andrej-karpathy-skills`](https://github.com/multica-ai/andrej-karpathy-skills) as external guidance for concise, surgical slash-command skills.
- **Displayed inventory counts (`README.md`, `docs/`, `website/`, `docs/brand/`):** Enforced by `tests/displayed-counts.test.ts` and `bun run release:validate`.
- **Behavioral & skill-creator evals (`evals/`):**
  - Material skill/agent behavior changes must update affected cases under `evals/methodsmith/cases/` and skill-creator sets under `evals/methodsmith/skill-creator/<skill>/` (`tests/skill-creator-evals.test.ts`).
  - Test prose behavior changes through `/skill-creator` (not cached in-session typed-agent or `Skill` tool dispatch — plugin definitions cache at session start; never edit `~/.claude/plugins/` to bypass cache). Run affected behavioral cases twice in fresh contexts, save live runs under `/tmp/methodsmith/behavioral-evals/<run-id>/`, record digests in `run.json`, and score with `bun run eval:score --case <id> --run-dir <path>`. Keep model calls and PHI out of CI and git. See [`docs/solutions/skill-design/behavioral-evaluation.md`](docs/solutions/skill-design/behavioral-evaluation.md).

## Adding a New Target Provider

Add a provider only when its format is stable and documented:
1. Register in `src/targets/index.ts` (`implemented: false` until complete) with a dedicated writer under `src/targets/`.
2. Add types under `src/types/` and converter under `src/converters/` with explicit tool/permission/hook/model mappings.
3. Wire `--to <provider>` and `--also` in `src/commands/run-targets.ts`.
4. Add fixture, converter, writer, and CLI test coverage, and update install docs.

## Repository Docs Convention

- `docs/brainstorms/`, `docs/ideation/` — requirements and ideation
- `docs/plans/` — implementation plans
- `docs/audits/` — recorded review passes
- `docs/solutions/` — durable decisions/patterns categorized from the **end user's** perspective: `integrations/` (target platform/OS/converter issues), `workflow/` and `skill-design/` (plugin design/workflow), `developer-experience/` (repo contributor ergonomics only).
