# Contributing to Methodsmith

Thanks for helping improve Methodsmith. Please open an issue before a
substantial change so its scope can be agreed before implementation.

## Safety and scope

Changes are judged against the bar in [SCOPE.md](SCOPE.md); shared terms are defined in [CONCEPTS.md](CONCEPTS.md).

- Use synthetic or seeded data in tests and examples. Never commit patient-level
  data, PHI, credentials, or private research material.
- Keep reporting-guideline source documents out of the repository. Add their
  verified requirements to the appropriate checklist and registry instead.
- Change install or first-run behavior in `docs/setup.md` only. The root and
  plugin READMEs stay short landing pages that link to the setup guide. When install command syntax changes, also update the short install
  commands in the root and plugin READMEs so they keep matching `docs/setup.md`.
- Follow the repository's `AGENTS.md` instructions, including release and
  versioning policy. Do not hand-bump release-owned versions.

## Local checks

```bash
bun install
bun test
bun run release:validate
bun run eval:validate
```

Run the narrowest relevant checks while developing, then run the full set
before opening a pull request. Add tests or evaluation cases when behavior
changes.

## Pull requests

Use a conventional pull-request title such as `fix(hooks): check web egress`.
Describe the change, the evidence that validates it, and any merge risk. Keep
unrelated changes separate and explain any skipped validation.

## Issues and PRs written with AI

Agents are welcome to help, but whoever posts owns the result:

- **One problem per issue or PR.** Several findings from one session are several items, or none.
- **Short, repro first.** The steps that show the problem come before any analysis. If it does not fit on one screen, cut it.
- **No pasted plans or rewritten `SKILL.md` files** in issues. Describe the problem and the evidence; the fix is designed in review.
- **Observed or verified.** Say what ran and what happened, or cite the primary source for a guideline or vendor claim.
