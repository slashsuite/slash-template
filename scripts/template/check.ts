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
    .filter((path) => path.endsWith("package.json") || path.endsWith("Cargo.toml"))
    .flatMap((path) => {
      const text = readFileSync(join(root, path), "utf8");
      if (path.endsWith("package.json")) {
        const value = jsonField(text, "license");
        return [{ path, value: typeof value === "string" ? value : undefined }];
      }
      // The workspace root Cargo.toml has no [package] and no licence of its own.
      if (!text.includes("[package]")) return [];
      return [{ path, value: /^license = "([^"]*)"$/m.exec(text)?.[1] }];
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

function checkEngines(check: Check): void {
  const { engines, web, name } = check.options;
  const lower = nameForms(name).lower;
  const rust = engines.has("rust");
  const ts = engines.has("ts");
  for (const path of ["Cargo.toml", "crates", `crates/${lower}`, "domains/greetings/engine/rust"]) {
    expectPath(check, path, rust);
  }
  expectPath(check, "domains/greetings/engine/ts", ts || web);
  expectPath(check, "apps/cli", ts && !rust);
  expectPath(check, ".github/workflows/release.yml", ts && !rust);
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
  if (web) checkWebDependencies(check);
}

function checkWebDependencies(check: Check): void {
  const engine = `@hackcove/${nameForms(check.options.name).lower}-greetings`;
  const pkg = readFileSync(join(check.root, "apps/web/package.json"), "utf8");
  if (jsonField(pkg, "dependencies", engine) !== undefined)
    check.fail("apps/web must use the domain UI and API");
  for (const role of ["api", "ui"]) {
    if (jsonField(pkg, "dependencies", `${engine}-${role}`) !== "workspace:*")
      check.fail(`apps/web does not depend on ${engine}-${role}`);
    const manifest = join(check.root, `domains/greetings/${role}/package.json`);
    if (
      !existsSync(manifest) ||
      jsonField(readFileSync(manifest, "utf8"), "dependencies", engine) !== "workspace:*"
    )
      check.fail(`greetings ${role} must depend on ${engine}`);
  }
}

/** The moon projects a product should have, by id. */
export function expectedProjects(options: Options): string[] {
  const ts = options.engines.has("ts");
  const rust = options.engines.has("rust");
  const ids = ["scripts"];
  if (ts || options.web) ids.push("greetings-ts");
  if (ts && !rust) ids.push("cli");
  if (rust) ids.push("greetings-rust", "bin");
  if (options.web) ids.push("greetings-api", "greetings-ui", "web");
  return ids.toSorted();
}

function checkWorkspace(check: Check): void {
  const workspace: unknown = Bun.YAML.parse(
    readFileSync(join(check.root, ".moon/workspace.yml"), "utf8"),
  );
  const projects =
    typeof workspace === "object" && workspace !== null && "projects" in workspace
      ? Object.keys(workspace.projects ?? {})
      : [];
  const got = projects.toSorted().join(", ");
  const want = expectedProjects(check.options).join(", ");
  if (got !== want) check.fail(`.moon/workspace.yml lists ${got}, not ${want}`);
}

function checkGateJson(check: Check): void {
  const gate: unknown = JSON.parse(readFileSync(join(check.root, "gate.json"), "utf8"));
  const steps: unknown =
    typeof gate === "object" && gate !== null && "steps" in gate ? gate.steps : [];
  const names = Array.isArray(steps)
    ? steps.map((step: unknown) =>
        typeof step === "object" && step !== null && "name" in step ? step.name : undefined,
      )
    : [];
  const rust = check.options.engines.has("rust");
  if (names.includes("deny") !== rust)
    check.fail(`gate.json ${rust ? "lacks" : "has"} the deny step`);
}

export function checkProduct(root: string, options: Options): string[] {
  const failures: string[] = [];
  const check: Check = { root, options, fail: (message) => failures.push(message) };
  for (const path of [
    ".claude/skills/monorepo/SKILL.md",
    "ARCHITECTURE.md",
    "docs/decisions/README.md",
  ]) {
    expectPath(check, path, true);
  }
  for (const step of [
    checkLeftovers,
    checkAudit,
    checkLicence,
    checkEngines,
    checkWeb,
    checkWorkspace,
    checkGateJson,
  ]) {
    step(check);
  }
  return failures;
}
