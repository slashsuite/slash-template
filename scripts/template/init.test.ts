import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkGates } from "../test/gates.ts";
import { checkProduct } from "./check.ts";
import { jsonField, listDirs, listFiles } from "./files.ts";
import { type Licence, parseOptions } from "./options.ts";

const templateRoot = join(import.meta.dirname, "..", "..");

/** A copy of the template's tracked files, as `gh repo create --template` would give. */
function copyTemplate(): string {
  const dest = mkdtempSync(join(tmpdir(), "init-"));
  const tracked = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    {
      cwd: templateRoot,
      encoding: "utf8",
    },
  );
  for (const path of tracked.split("\0").filter(Boolean)) {
    mkdirSync(join(dest, dirname(path)), { recursive: true });
    cpSync(join(templateRoot, path), join(dest, path));
  }
  return dest;
}

function init(dest: string, flags: string[]) {
  return Bun.spawnSync(["bun", "scripts/init.ts", ...flags], { cwd: dest });
}

const combinations: { licence: Licence; web: boolean }[] = [];
for (const licence of ["mit", "elastic"] as const)
  for (const web of [true, false]) combinations.push({ licence, web });

/** Every file under `dir` with its contents, to show a run changed nothing. */
function snapshot(dir: string): Record<string, string> {
  return Object.fromEntries(
    listFiles(dir).map((path) => [path, readFileSync(join(dir, path), "utf8")]),
  );
}

describe("init", () => {
  it.each(combinations)("makes a right product for %o", ({ licence, web }) => {
    const flags = ["--name", "TaskSlash", "--licence", licence];
    if (web) flags.push("--web");
    const dest = copyTemplate();
    const run = init(dest, flags);
    expect(run.stderr.toString()).toBe("");
    expect(run.exitCode).toBe(0);
    expect(checkProduct(dest, parseOptions(flags))).toEqual([]);
    checkGates(dest);
  });

  it("keeps the CLI shortcut and drops the browser task without web", () => {
    const dest = copyTemplate();
    expect(init(dest, ["--name", "Acme", "--licence", "mit"]).exitCode).toBe(0);
    const pkg = readFileSync(join(dest, "package.json"), "utf8");
    expect(jsonField(pkg, "scripts", "acme")).toBe("bun apps/cli/src/index.ts");
    expect(jsonField(pkg, "scripts", "test:e2e")).toBeUndefined();
  });

  it("refuses a usage error with exit 2 and changes nothing", () => {
    const dest = copyTemplate();
    const before = snapshot(dest);
    const run = init(dest, ["--name", "taskslash", "--licence", "mit"]);
    expect(run.exitCode).toBe(2);
    expect(run.stderr.toString()).toContain("PascalCase");
    expect(snapshot(dest)).toEqual(before);
  });
});

describe("parseOptions", () => {
  it("rejects published package names regardless of case", () => {
    expect(() => parseOptions(["--name", "THEMES", "--licence", "mit"])).toThrow(
      "@slashsuite/themes already exists",
    );
  });

  it("refuses an unknown licence", () => {
    expect(() => parseOptions(["--name", "A", "--licence", "gpl"])).toThrow("unknown licence: gpl");
  });

  it("refuses the placeholder as a name", () => {
    expect(() => parseOptions(["--name", "SlashProduct", "--licence", "mit"])).toThrow(
      "pick a name of your own",
    );
  });
});

it("refuses invalid names and directory, package or moon collisions without edits", () => {
  const root = copyTemplate();
  mkdirSync(join(root, "domains/taken"));
  const workspace = join(root, ".moon/workspace.yml");
  const text = readFileSync(workspace, "utf8").replace("  cli:", "  occupied-engine:");
  writeFileSync(workspace, text);
  const before = snapshot(root);
  const directories = listDirs(root);
  for (const name of ["../bad", "Upper", "bad_name", "", "taken", "greetings-api", "occupied"]) {
    const result = Bun.spawnSync(["bun", "scripts/new-domain.ts", name], { cwd: root });
    expect(result.exitCode).toBe(1);
    expect(result.stderr.toString()).toContain(
      ["taken", "greetings-api", "occupied"].includes(name)
        ? "already exists"
        : "Use lowercase letters",
    );
    expect(snapshot(root)).toEqual(before);
    expect(listDirs(root)).toEqual(directories);
  }
});
