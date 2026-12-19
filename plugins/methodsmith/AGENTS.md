# Plugin Instructions (`plugins/methodsmith/`)

Supplements repo-root `AGENTS.md`.

## Runtime vs Authoring Context

**This file is authoring context only — an installed plugin copy never loads it.** Skills run inside end-user projects against *their* `AGENTS.md`/`CLAUDE.md`. Keep the plugin free of a plugin-root `CLAUDE.md` (`claude plugin validate` rejects it). Put every runtime behavioral rule inside `skills/<name>/SKILL.md` or its `references/`; duplicate short shared rules across skills rather than pointing here.

## Directory & Naming

- `agents/method-*.md` — flat directory; topical grouping lives only in `README.md`.
- `skills/method-*/SKILL.md` — all skills and agents carry the `method-` prefix (commands were migrated to skills in v2.39.0).
- Reference plugin agents from skills with bare `method-<agent-name>` (e.g., `method-adversarial-reviewer`).
- When debugging a bug reported from `~/.claude/plugins/`, diff the installed copy against the repo first; stale installs need reinstall or `--plugin-dir`, while bugs present in both get fixed here.

## Skill Authoring Rules

### Frontmatter
- `name:` matches directory name (`^[a-z0-9-]+$`).
- `description:` states **what** it does and **when** to use it, <= 1024 chars, quoted if containing colons, and free of raw HTML-like `<tag>` tokens (backtick-wrap instead). Enforced by `tests/frontmatter.test.ts`.
- Set `disable-model-invocation: true` for user-only slash commands that agents or other skills must not auto-invoke (keeps always-loaded context lean). Pair it with `policy.allow_implicit_invocation: false` in the skill's `agents/openai.yaml` (Codex ignores the frontmatter key) and register the skill in `tests/user-invocation-skills.test.ts`.

### Self-Contained File & Reference Inclusion
- Reference only files inside the skill's own directory tree (`references/`, `assets/`, `scripts/`). Never use `../other-skill/...` or absolute paths — skills execute from the user's CWD and converters copy each skill independently.
- Never use markdown links (`[x](./references/x.md)`) for references; use backtick paths (`references/x.md`) so agents load them on demand.
- Reserve `@./references/...` (on its own line) strictly for small (<50–100 lines) structural schemas required on every branch. Disclose branch-specific templates, large references (>150 lines), and late-sequence steps behind backtick pointers. Never `@`-inline executable scripts.
- Anchor executed scripts with `SKILL_DIR` (never `${CLAUDE_PLUGIN_ROOT}` or unanchored `bash scripts/...`; enforced by `tests/plugin-content-portability.test.ts`):
  ```bash
  SKILL_DIR="<absolute path of the directory containing this SKILL.md>";
  bash "$SKILL_DIR/scripts/my-script" ARG
  ```
  For safety validators, verify the file exists, probe `python3`/`python`/`py`, and document a manual fallback.
- Use `!` load-time pre-resolution only for commands guaranteed to exit 0 (e.g., `` !`git rev-parse --show-toplevel 2>/dev/null || true` ``); gather fallible git/CLI context at runtime, one command per call.

### Prose & Tool Rules
- Write imperative, objective instructions. Keep only rationale that changes runtime behavior.
- **Native tools first:** Never instruct shell `find`, `ls`, `cat`, `head`, `tail`, `grep`, `rg`, `wc`, or `tree` for routine file/content inspection; describe tool classes with platform hints. Keep shell-only commands (`git`, `gh`, project CLIs) unchained except `if`/`while` guards and value-producing prep (`VAR=$(cmd1) && cmd2 "$VAR"`).
- **Cross-platform references:** Inside pass-through `SKILL.md` files, use one phrase for skill cross-references, "load the `method-doc-review` skill", not "use", "run", "invoke" or a bare name after the verb (`tests/skill-cross-reference-phrasing.test.ts`); reserve `/method-*` for user-facing commands. User-only skills cannot be loaded: tell the user to run them.
- **User questions:** Use the platform's blocking question tool (`AskUserQuestion` in Claude Code — load via `ToolSearch` `select:AskUserQuestion` if deferred — `request_user_input` in Codex, `AskUser` in Droid, `question` in OpenCode, `ask_user` in Gemini and Pi via `pi-ask-user`) with a numbered-list chat fallback. Keep <= 4 self-contained, user-intent, consistent-voice, third-person ("the agent") options with front-loaded distinguishing words and explicit artifact targets (no "still working" no-op options; teach first-time mechanics in the stem; use a numbered list only for 5+ irreducible options); keep matching routing blocks verbatim when renaming labels.
- **Task tracking:** Describe intent and name `TaskCreate`/`TaskUpdate`/`TaskList` (Claude Code) and `update_plan` (Codex); never reference `TodoWrite`/`TodoRead`.
- **Sub-agents:** Name `Agent`/`Task` (Claude Code), `spawn_agent` (Codex), `subagent` (Pi via `pi-subagents`), preferring parallel dispatch with sequential fallback and plugin `method-*` agents over platform built-ins. Pass file paths over contents (except small <50-line schemas). Omit `mode` unless a specific mode (e.g., `plan`) is required. In the file that owns each dispatch instruction (`SKILL.md` or the reference it points to), say to start the sub-agent with a fresh context window, not a fork: some harnesses (Codex) fork the parent conversation by default, and a fork inherits the context the sub-agent was meant to escape. Register that file in `tests/subagent-fresh-context.test.ts`.
- **Local config (`.methodsmith/config.local.yaml`):** Pre-resolve only repo root via `!` (`git rev-parse --show-toplevel`), read with the native file-read tool, fall back to the main checkout in linked worktrees, and use defaults when absent.

## Adding or Changing Components

This guide is for contributing to the plugin source repo. To make a personal skill, put it in your agent's own skills folder (`~/.claude/skills/<name>/` or `.claude/skills/<name>/` for Claude Code; `~/.agents/skills/` or `.agents/skills/` for Codex; `~/.qwen/skills/` or `.qwen/skills/` for Qwen Code). Never put it inside an installed copy of the plugin; updates replace that copy.

- **New skill/agent:** Create `skills/method-<name>/SKILL.md` or `agents/method-<name>.md`, add skill-creator evals (`evals/methodsmith/skill-creator/<skill>/`), update `plugins/methodsmith/README.md` tables and displayed counts across all `tests/displayed-counts.test.ts` surfaces, run `bun run legacy:fingerprints` and `bun run release:validate`.
- **Codex target:** Default `install --to codex` is an agents-only bridge for Codex native plugin installs (`CODEX_HOME`); `--include-skills` emits full standalone skills + managed `.codex/hooks.json` (preserve manual/other-plugin hooks and back up unparseable JSON before replacing).
- **Upstream CE sync:** Update root `README.md` (landing page and counts), `plugins/methodsmith/README.md`, `docs/setup.md` when install behavior changes, superseded plans/brainstorms, and `docs/solutions/workflow/upstream-ce-feature-curation.md` in the same PR.
- **Adding a new plugin:** Keep all three marketplaces (`.claude-plugin/`, `.cursor-plugin/`, `.agents/plugins/` — never hand-edit `.agents/plugins/marketplace.json` except to add/remove a plugin) and three plugin manifests (`.claude-plugin/`, `.cursor-plugin/`, `.codex-plugin/`) plus `.github/release-please-config.json`, `.github/.release-please-manifest.json`, and `src/release/metadata.ts` in parity (`bun run release:validate`).
- **Documented solutions:** Canonical `problem_type` enum lives in `skills/method-compound/references/schema.yaml`.
