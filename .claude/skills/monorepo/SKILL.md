---
name: monorepo
description: Use when adding a workspace project, running checks, or changing moon tasks and project boundaries.
---

# Work in the SlashProduct monorepo

## Find and run a task

From the repository root, run `bun install --frozen-lockfile` on a fresh checkout.
Use `bunx moon query projects --affected` as a starting point for local edits.
A clean checkout can return no projects, and consumers of a changed library can
be missing. Check the project map and run the full gate before landing.

Look up the project ID
in `.moon/workspace.yml`, then read its `moon.yml` and the matching files in
`.moon/tasks/`. Run `bunx moon run <project>:<task>`, for example
`bunx moon run scripts:test`. Append `--force` to bypass the cache.

Use moon for verification, even for a single test suite or lint pass. Before opening a PR,
run the complete gate in [AGENTS.md](../../../AGENTS.md). The root scripts also run
check-dashes, knip and the oxfmt format check outside moon. The workflow check
(check-workflows) runs separately.
<!-- template:begin rust -->
Cargo deny also runs outside moon.
<!-- template:end rust -->

## Register a project

Choose a short unique ID. Add an explicit ID-to-directory entry under `projects` in
`.moon/workspace.yml` and create `moon.yml` in that directory. Put applications in
`apps/` and shared TypeScript libraries in `packages/`. Update the tables in
AGENTS.md and README.md and describe the dependency direction in ARCHITECTURE.md.
Record boundary changes in [docs/decisions/](../../../docs/decisions/README.md) in the same PR.
<!-- template:begin web -->
The web job already watches apps/, packages/ and shared configuration on pull requests.
<!-- template:end web -->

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
<!-- template:begin engine -->
   Use `packages/engine/` as a model and replace both lint paths and the tsconfig path.
<!-- template:end engine -->
4. Run `bun install` and commit bun.lock. Run the project's typecheck, lint, test
   and any build through moon, then the full gate.

<!-- template:begin rust -->
### Add a crate

1. Create `crates/parser/Cargo.toml` and `src/lib.rs` inside the crate, including
   a unit test. The root Cargo.toml already includes `crates/*`. Follow
   `crates/slashproduct-core/Cargo.toml` for the licence, publish setting and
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
scripts and upstream sources. Exclude generated output from inputs. Change an
input and rerun without forcing to verify the cache invalidates. Wire the task
into a root gate script so CI and local runs use the same implementation.
If adding a gate step, update both gate.json and .github/workflows/ci.yml.

<!-- template:begin self-test -->
## Keep template choices independent

Update `expectedProjects` in scripts/template/check.ts for the choices that keep
the project. Put optional directories in `PART_PATHS` in scripts/template/product.ts
and wrap conditional lines in shared files with the matching template markers.
Run `bunx moon run scripts:test --force` to exercise all 12 init combinations.
The CI init matrix also runs each generated product's gate.
<!-- template:end self-test -->
