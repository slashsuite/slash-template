/**
 * What a product made by init must look like, as a list of failures (empty when it is right). The
 * template's tests and its CI's init matrix both run it, so a broken init fails the gate.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { jsonField, listFiles } from "./files.ts";
import { type Options, PLACEHOLDER, licenceId, nameForms } from "./options.ts";
import { PART_PATHS } from "./product.ts";

type Check = { root: string; options: Options; fail: (message: string) => void };

function checkLeftovers({ root, fail }: Check): void {
  for (const path of listFiles(root)) {
    if (path.toLowerCase().includes(PLACEHOLDER.lower))
      fail(`${path}: the placeholder is in its path`);
    const text = readFileSync(join(root, path), "utf8");
    if (text.toLowerCase().includes(PLACEHOLDER.lower))
      fail(`${path}: the placeholder is left in it`);
    if (/template:(begin|end)/.test(text)) fail(`${path}: a template marker is left in it`);
  }
  for (const path of PART_PATHS["self-test"] ?? []) {
    if (existsSync(join(root, path))) fail(`${path} is still there`);
  }
  const ci = readFileSync(join(root, ".github/workflows/ci.yml"), "utf8");
  if (ci.includes("scripts/init.ts")) fail("ci.yml still has the template's self-test job");
}

function checkAudit({ root, fail }: Check): void {
  const audit = ".github/workflows/audit.yml";
  if (
    !existsSync(join(root, audit)) ||
    !readFileSync(join(root, audit)).equals(readFileSync(join(import.meta.dirname, "../..", audit)))
  )
    fail("audit.yml must match the template verbatim");
  for (const path of [".github/workflows/ci.yml", "gate.json"]) {
    if (/\bbun\s+(?:run\s+)?audit\b/.test(readFileSync(join(root, path), "utf8")))
      fail(path + " still runs audit");
  }
}

function licenceFields(root: string): { path: string; value: string | undefined }[] {
  return listFiles(root)
    .filter((path) => path.endsWith("package.json"))
    .map((path) => {
      const value = jsonField(readFileSync(join(root, path), "utf8"), "license");
      return { path, value: typeof value === "string" ? value : undefined };
    });
}

function checkLicence({ root, options, fail }: Check): void {
  const licence = readFileSync(join(root, "LICENSE"), "utf8");
  if (options.licence === "mit" && !licence.startsWith("MIT License")) {
    fail("LICENSE does not start with MIT License");
  }
  if (options.licence === "elastic" && !licence.includes("Elastic License 2.0")) {
    fail("LICENSE does not hold the Elastic License 2.0");
  }
  const id = licenceId(options.licence);
  for (const { path, value } of licenceFields(root)) {
    if (value !== id) fail(`${path}: license is ${value ?? "missing"}, not ${id}`);
  }
}

function expectPath(check: Check, path: string, present: boolean): void {
  if (existsSync(join(check.root, path)) !== present) {
    check.fail(`${path} should ${present ? "exist" : "not exist"}`);
  }
}

function checkWeb(check: Check): void {
  const { web } = check.options;
  expectPath(check, "apps/web", web);
  for (const role of ["api", "ui"]) expectPath(check, `domains/greetings/${role}`, web);
  expectPath(check, ".github/workflows/ui-review.yml", web);
  const ci = readFileSync(join(check.root, ".github/workflows/ci.yml"), "utf8");
  if (web !== ci.includes("bunx pixelslash upload"))
    check.fail(`ci.yml ${web ? "lacks" : "has"} the PixelSlash upload step`);
  if (!web && ci.toLowerCase().includes("pixelslash")) check.fail("ci.yml mentions PixelSlash");
  expectPath(check, "apps/web/wrangler.jsonc", false);
  expectPath(check, "apps/web/cloudflare.config.ts", web);
  if (web !== ci.includes("bunx cf deploy --dry-run --prebuilt"))
    check.fail("CI must dry-run the prebuilt Worker only for web products");
  if (web) checkWebDependencies(check);
}

function checkWebDependencies(check: Check): void {
  const config = readFileSync(join(check.root, "apps/web/cloudflare.config.ts"), "utf8");
  const worker = nameForms(check.options.name).lower + "-web";
  if (!config.includes(`name: "${worker}"`)) check.fail(`Expected Worker ${worker}`);
  const engine = `@slashsuite/${nameForms(check.options.name).lower}-greetings`;
  const pkg = readFileSync(join(check.root, "apps/web/package.json"), "utf8");
  for (const role of ["api", "ui"]) {
    if (jsonField(pkg, "dependencies", `${engine}-${role}`) !== "workspace:*")
      check.fail(`apps/web does not depend on ${engine}-${role}`);
  }
}

/** The moon projects a product should have, by id. */
export function expectedProjects(root: string, options: Options): string[] {
  const ids = ["cli", "greetings-engine", "scripts"];
  for (const path of new Bun.Glob("domains/*/*/moon.yml").scanSync({ cwd: root })) {
    const [, name, role] = path.split("/");
    if (name !== "greetings") ids.push(name + "-" + role);
  }
  if (options.web) ids.push("greetings-api", "greetings-ui", "web");
  return ids.toSorted();
}

function checkWorkspace(check: Check): void {
  const product = `@slashsuite/${nameForms(check.options.name).lower}`;
  const packages = new Map([
    ["apps/cli", product],
    ["domains/greetings/engine", product + "-greetings"],
  ]);
  if (check.options.web) {
    packages.set("apps/web", product + "-web");
    packages.set("domains/greetings/api", product + "-greetings-api");
    packages.set("domains/greetings/ui", product + "-greetings-ui");
  }
  for (const [path, expected] of packages) {
    const manifest = readFileSync(join(check.root, path, "package.json"), "utf8");
    if (jsonField(manifest, "name") !== expected) check.fail(`${path} must be named ${expected}`);
  }

  const workspace: unknown = Bun.YAML.parse(
    readFileSync(join(check.root, ".moon/workspace.yml"), "utf8"),
  );
  const projects =
    typeof workspace === "object" && workspace !== null && "projects" in workspace
      ? Object.keys(workspace.projects ?? {})
      : [];
  const got = projects.toSorted().join(", ");
  const want = expectedProjects(check.root, check.options).join(", ");
  if (got !== want) check.fail(`.moon/workspace.yml lists ${got}, not ${want}`);
}

export function checkProduct(root: string, options: Options): string[] {
  const failures: string[] = [];
  const check: Check = { root, options, fail: (message) => failures.push(message) };
  for (const path of [
    ".claude/skills/monorepo/SKILL.md",
    "ARCHITECTURE.md",
    "domains/greetings/engine/package.json",
    "apps/cli/package.json",
    ".github/workflows/release.yml",
    "docs/decisions/README.md",
  ]) {
    expectPath(check, path, true);
  }
  for (const step of [checkLeftovers, checkAudit, checkLicence, checkWeb, checkWorkspace]) {
    step(check);
  }
  return failures;
}
