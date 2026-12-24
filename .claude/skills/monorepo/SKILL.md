---
name: monorepo
description: Use when adding a workspace project, running checks, or changing moon tasks and project boundaries.
---

# Work in the SlashProduct monorepo

## Find and run a task

From the repository root, run `bun install --frozen-lockfile` on a fresh checkout.
Use `bunx moon query projects --affected` as a starting point for local edits.
A clean checkout can return no projects, and consumers of a changed library can
be missing. Use [ARCHITECTURE.md](../../../ARCHITECTURE.md) to find consumers.
Run tasks for each changed project and its consumers.

Look up the project ID in `.moon/workspace.yml`, then read its `moon.yml` and the matching files in
`.moon/tasks/`. Run `bunx moon run <project>:<task>`, for example
`bunx moon run scripts:test`. Append `--force` to bypass the cache.

Use moon for verification, even for one test suite or lint pass. Run the full
[gate](../../../AGENTS.md) before opening a PR. The root scripts include check-dashes,
knip and the oxfmt format check outside moon. The workflow check runs separately.
<!-- template:begin rust -->
Cargo deny also runs outside moon.
<!-- template:end rust -->

```bash
bun scripts/check-workflows.ts .github/workflows/*.yml
bun install --frozen-lockfile
# template:begin rust
cargo deny --locked check
# template:end rust
bun run typecheck
bun run lint
bun run format:check
bun run test
bun run build
```

## Add a domain

Name the capability first, for example `domains/orders/`. Give each part its own
project ID, such as `orders-ts`. Keep rules in the domain's engine. Create only
the parts you need. Use the greetings domain as a working example.

- For TypeScript rules use `domains/orders/engine/ts`. Follow the package steps
  below, using `../../../../` for paths back to the root.
<!-- template:begin rust -->
- For Rust rules use `domains/orders/engine/rust`. The Cargo workspace includes
  this pattern. Follow the crate steps below.
<!-- template:end rust -->
<!-- template:begin web -->
- Add request handlers in `domains/orders/api` and pages in `domains/orders/ui`.
  Use the TypeScript package steps with `../../../` for paths back to the root.
  Declare the rules package in each consumer. Follow greetings-ui for JSX and
  React dependencies. Register routes in apps/web using the API and UI exports.
  The web CI filter watches domain paths. It does not register or run a new
  project's tasks for you.
<!-- template:end web -->

## Register each project

Add its ID and directory under `projects` in `.moon/workspace.yml` and create a
`moon.yml` there. Put application entry points in `apps/`. Reserve `packages/`
for TypeScript libraries that do not depend on any domain or app.
<!-- template:begin rust -->
Put shared Rust libraries and binary crates in `crates/`.
<!-- template:end rust -->
Update the AGENTS.md and README.md tables and the dependency map in ARCHITECTURE.md.
Record boundary changes and choices that constrain future work in
[docs/decisions/](../../../docs/decisions/README.md) in the same PR.

### Add a TypeScript package

1. Create `packages/parser/package.json` with a unique name, version, repository
   licence, `private: true`, module type and an export for `./src/index.ts`.
   Declare imports locally, including Vitest and Bun types as `catalog:` dev dependencies.
   The root package.json already includes `packages/*`. Consumers declare the package
   as `workspace:*`.
2. Write `src/index.ts` and `test/parser.test.ts`. In `tsconfig.json` extend
   `../../tsconfig.base.json` and include src, test and vitest.config.ts.
   In `vitest.config.ts` use the threads pool, node environment, `test/**/*.test.ts`
   and `globalSetup: ["../../scripts/test-tmp-scope.ts"]` under `test`.
3. Set `tags: ["ts"]` in moon.yml. Only test is inherited. Define typecheck
   (tsc with the package tsconfig) and lint (type-aware oxlint with warnings denied,
   then scripts/check-slop.ts) with package paths and `runFromWorkspaceRoot: true`
   under each task's options. Define build locally if the package emits artifacts.
   Copy the typecheck and lint tasks from `scripts/moon.yml`, replacing the
   tsconfig path and both lint targets. Keep the check-slop script path unchanged.
   Leave out the scripts project's test override.
4. Run `bun install` and commit bun.lock. Run the project's typecheck, lint, test
   and any build through moon, then the full gate.

<!-- template:begin rust -->
### Add a crate

1. Create `crates/parser/Cargo.toml` and `src/lib.rs` inside the crate, including
   a unit test. The root Cargo.toml already includes `crates/*`. Follow
   `domains/greetings/engine/rust/Cargo.toml` for the licence, publish setting and
   workspace version, edition and rust-version. Give the package a unique name
   and set `workspace = true` under `[lints]`. Declare path dependencies in consumers.
2. Set `tags: ["rust"]` in the crate's moon.yml. This supplies build, test, lint
   and format-check.
3. Run `cargo update --workspace` at the root and review Cargo.lock for unrelated
   updates before committing it. Run all four tasks through moon and the full gate.

<!-- template:end rust -->
## Add a check

Define a task in the project's moon.yml or share it by tag in `.moon/tasks/`.
Include the files it reads in the task inputs, including shared configuration,
scripts and upstream sources. Exclude generated output from inputs.

Run a cacheable task twice and confirm the second run hits the cache. Change one
input, rerun without forcing and confirm the task executes. Revert the probe edit.

If an existing root script already runs the task (for example `:lint`), no wiring
change is needed. For a new gate step, add a root package.json script that runs
the moon task, list it in gate.json and add a matching step in .github/workflows/ci.yml
that only calls the script.

<!-- template:begin self-test -->
## Keep template choices independent

Update `expectedProjects` in scripts/template/check.ts for the choices that keep
the project. Put optional directories in `PART_PATHS` in scripts/template/product.ts
and wrap conditional lines in shared files with the matching template markers.
Run `bunx moon run scripts:test --force` to exercise all 12 init combinations.
The CI init matrix also runs each generated product's gate.
<!-- template:end self-test -->
