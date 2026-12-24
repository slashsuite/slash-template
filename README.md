<!-- template:begin self-test -->
# slash-template

Start with a TypeScript greetings domain and a working command line. Add the
optional web app to expose the domain through a page and an HTTP API.
Everything below the line is the README the product starts with.

> **Status: alpha.** A product made from it is alpha too: anything may break.

## Create a product

```bash
gh repo create slashsuite/<name> --private --template slashsuite/slash-template --clone
cd <name>
bun scripts/init.ts --name <Name> --licence mit|elastic [--web]
bun install                      # writes bun.lock for the parts you kept
bun run typecheck && bun run lint && bun run format:check && bun run test && bun run build
git add -A && git commit -m "chore(repo): start <name>"
```

- `--name`: the product's name in PascalCase (`TaskSlash`). It replaces `SlashProduct` everywhere,
  in each spelling, file and directory names included. The npm scope stays `@slashsuite`. Choose a name
  that is free in that scope. Init rejects known published names before editing files.
- `--licence mit` writes the MIT License, `--licence elastic` the Elastic License 2.0, into
  `LICENSE`, `NOTICE` and the `license` field of every `package.json`.
- `--web` adds `domains/greetings/api`, `domains/greetings/ui`, the app in `apps/web`
  and the UI review workflow.

Every product keeps `domains/greetings/engine`, the npm CLI in `apps/cli` and
`release.yml` for trusted publishing. Init removes unselected parts and itself.

## Add a domain or package later

Follow the [monorepo skill](.claude/skills/monorepo/SKILL.md) to add, register and check a domain or package.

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
| `domains/greetings/engine` | greeting rules in TypeScript |
| `apps/cli` | the `slashproduct` command (npm) |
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
