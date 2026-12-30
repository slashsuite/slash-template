# SlashProduct: repo conventions

<!-- template:begin self-test -->
Run `scripts/init.ts` in a copy of the template. Guard optional content (`web`, `mit`, `elastic`, `self-test`) with paired template markers or `PART_PATHS` in `scripts/template/product.ts`. Edit optional root package scripts through init. Use `SlashProduct`, `slashproduct` and `SLASHPRODUCT` as placeholders, including in paths. Run `bunx moon run scripts:test` to check all four generated variants. CI also runs each variant's gate.
<!-- template:end self-test -->

## Working across projects

Follow the [monorepo skill](.claude/skills/monorepo/SKILL.md) to register projects and run tasks. Start in the owning domain. Apps compose domain exports. Shared packages cannot depend on domains or apps. Update [ARCHITECTURE.md](ARCHITECTURE.md) when project boundaries change. Record boundary changes and decisions that constrain future work in [docs/decisions/](docs/decisions/README.md) in the same PR.

| Project | Path |
| --- | --- |
| `greetings-engine` | `domains/greetings/engine` |
| `cli` | `apps/cli` |
<!-- template:begin web -->
| `greetings-api` | `domains/greetings/api` |
| `greetings-ui` | `domains/greetings/ui` |
| `web` | `apps/web` |
<!-- template:end web -->
| `scripts` | `scripts` |

## The gate

Run [gate.json](gate.json) from the worktree root with its environment settings, in CI order.

```bash
bun scripts/check-workflows.ts .github/workflows/*.yml
bun install --frozen-lockfile
bun run typecheck
bun run lint
bun run format:check
bun run test
bun run build
```

Run project checks through Moon. Add checks as Moon tasks with accurate inputs and keep workflows for orchestration. Keep Moon on system tools without a toolchain file and with `pipeline.installDependencies: false`. Fix lint failures without disabling rules. The lint gate rejects em and en dashes. Declare dependencies in the importing package. Exclude generated files from formatting.

<!-- template:begin web -->
For app, domain, package or shared configuration changes, run `bunx moon run web:test-e2e`, then `bunx moon run web:build --force`, then `(cd apps/web && bunx cf deploy --dry-run --prebuilt)`. Install `chromium-headless-shell` with Playwright if needed. For web UI changes, follow the [visual check](README.md#visual-check) and pass [UI review](.github/workflows/ui-review.yml).
<!-- template:end web -->

Run `bun run audit` for local advisory checks. The [scheduled audit](.github/workflows/audit.yml) runs on main without blocking PRs.

## Landing

Branch from main, pass the gate, rebase on `origin/main`, push the branch and open a PR. Never push directly to main. Use a Conventional Commit subject (`<type>(<scope>): <subject>`) for commits and the squash. Use a type from `feat fix docs chore refactor test perf build ci style revert`. Stage by path or with `git add -A`. Never use `git commit -am`. Omit AI attribution and `Co-Authored-By` from commits and PRs.

The [release workflow](.github/workflows/release.yml) publishes the CLI after CI on a `v*` tag matching the package version, using npm trusted publishing with provenance.

## Invariants

- CLI exits 0 on success, 1 on other failures and 2 on usage errors.
- TypeScript writes through `process.stdout` and `process.stderr`. The console ban applies outside `scripts/`.
- Read secrets from the environment and keep them out of the tree.
- Use `$TMPDIR` for scratch and `scripts/test-tmp-scope.ts` as global setup for new test projects.
<!-- template:begin web -->
- Compose the UI from `@slashsuite/ui-react`. File reusable gaps upstream and keep the Catppuccin credit in each `styles.css`.
<!-- template:end web -->
