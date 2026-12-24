<!-- template:begin self-test -->
# slash-template

Start with a working greetings domain. Choose TypeScript, Rust or both for its
rules. Add the optional web app to expose the domain through a page and an HTTP
API. Everything below the line is the README the product starts with.

> **Status: alpha.** A product made from it is alpha too: anything may break.

## Create a product

```bash
gh repo create slashsuite/<name> --private --template slashsuite/slash-template --clone
cd <name>
bun scripts/init.ts --name <Name> --licence mit|elastic --engine ts|rust [--engine ...] [--web]
bun install                      # writes bun.lock for the parts you kept
bun run typecheck && bun run lint && bun run format:check && bun run test && bun run build
git add -A && git commit -m "chore(repo): start <name>"
```

- `--name`: the product's name in PascalCase (`TaskSlash`). It replaces `SlashProduct` everywhere,
  in each spelling, file and directory names included.
- `--licence mit` writes the MIT License, `--licence elastic` the Elastic License 2.0, into
  `LICENSE`, `NOTICE` and the `license` field of every `package.json` and `Cargo.toml`.
- `--engine ts` adds `domains/greetings/engine/ts` and the npm CLI in `apps/cli`.
- `--engine rust` adds `domains/greetings/engine/rust` and the binary in `crates/<name>`.
- Select both to keep both libraries and use the Rust binary as the CLI.
- `--web` adds `domains/greetings/api`, `domains/greetings/ui`, the app in `apps/web`
  and the UI review workflow. Both domain interfaces use the TypeScript library,
  so a Rust product with web also keeps that library.

init removes what you did not choose, the template's own tests and CI job, and itself.

**A product whose CLI is the Rust binary has no release workflow yet.** Only the npm CLI
(`--engine ts` alone) ships with `release.yml`.

## Add a package or crate later

Follow the [monorepo skill](.claude/skills/monorepo/SKILL.md) to add, register and check a package or crate.

For another language, pin the toolchain in `.tool-versions` and define shared tasks in
`.moon/tasks/<language>.yml` with `inheritedBy: { tags: [<language>] }`. Give the project
the matching tag in its `moon.yml` and register it in `.moon/workspace.yml`.

---
<!-- template:end self-test -->
# SlashProduct

<!-- template:begin mit -->
SlashProduct, under the MIT License.
<!-- template:end mit -->
<!-- template:begin elastic -->
Source-available SlashProduct you can run yourself, under the Elastic License 2.0.
<!-- template:end elastic -->

> **Status: alpha.** Changing fast. Expect breaking changes between versions.

## Layout

Start a feature in its own directory under `domains/`. See the [project map](ARCHITECTURE.md)
for dependency rules and the [monorepo skill](.claude/skills/monorepo/SKILL.md) for registration.

| Path | What it is |
| --- | --- |
<!-- template:begin engine -->
| `domains/greetings/engine/ts` | greeting rules in TypeScript |
<!-- template:end engine -->
<!-- template:begin cli -->
| `apps/cli` | the `slashproduct` command (npm) |
<!-- template:end cli -->
<!-- template:begin rust -->
| `domains/greetings/engine/rust` | greeting rules in Rust |
| `crates/slashproduct` | the `slashproduct` command (the Rust binary) |
<!-- template:end rust -->
<!-- template:begin web -->
| `domains/greetings/api` | greeting request handler |
| `domains/greetings/ui` | greeting page |
| `apps/web` | the web app: TanStack Start on Cloudflare Workers |
<!-- template:end web -->
| `packages/` | shared utilities independent of apps and domains |
| `scripts` | the repo checks |

## Develop

```bash
bun install
bun run slashproduct --version
bun run slashproduct greet Ada
bun run typecheck && bun run lint && bun run format:check && bun run test && bun run build
<!-- template:begin web -->
bun run test:e2e
<!-- template:end web -->
```

<!-- template:begin rust -->
The Rust crates need [rustup](https://rustup.rs): `rust-toolchain.toml` pins the toolchain, and
`rustup toolchain install` installs it, once per machine. There is no release workflow for the
binary yet.

<!-- template:end rust -->
<!-- template:begin web -->
## Visual check

CI's `apps` job uploads the web app's PixelSlash shots (taken by the e2e) on every pull request,
which gets a PixelSlash status, and on every push to `main`, which becomes the baseline. To turn it
on, create a project on your PixelSlash server, issue its CI token, and add two repository secrets:
`PIXELSLASH_SERVER` (the server's URL) and `PIXELSLASH_TOKEN` (the token). Until then the step
skips with a notice and passes.

<!-- template:end web -->
See [`AGENTS.md`](AGENTS.md) for the full gate and [`CONTRIBUTING.md`](CONTRIBUTING.md) for how to
send a change. [`GLOSSARY.md`](GLOSSARY.md) defines the domain words.

## Licence

<!-- template:begin self-test -->
The template is MIT, see [`LICENSE`](LICENSE). A product carries the licence chosen at creation.
<!-- template:end self-test -->
<!-- template:begin mit -->
MIT, see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
<!-- template:end mit -->
<!-- template:begin elastic -->
Elastic License 2.0, see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). SlashProduct is a name of
Jacobus Langner; the licence does not grant it.
<!-- template:end elastic -->
