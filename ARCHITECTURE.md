# SlashProduct project boundaries

Keep product rules in libraries. Entry points translate external input into library
calls and present the result. Libraries must work without their callers.

<!-- template:begin engine -->
- `engine` (`packages/engine`) exposes the TypeScript API through its package exports.
<!-- template:end engine -->
<!-- template:begin cli -->
- `cli` (`packages/cli`) calls `engine` and owns argument parsing, terminal output and exit codes.
<!-- template:end cli -->
<!-- template:begin web -->
- `web` (`apps/web`) consumes `engine` through its public API and owns routes and rendering.
<!-- template:end web -->
<!-- template:begin rust -->
- `core` (`crates/slashproduct-core`) exposes the Rust library API.
- `bin` (`crates/slashproduct`) calls `core` and owns arguments, terminal output and exit codes.
<!-- template:end rust -->
- `scripts` (`scripts/`) owns repository checks and test setup. Keep it out of runtime imports.

When a dependency direction or responsibility changes, update this map and add a
[decision record](docs/decisions/README.md) in the same PR.
