import { globSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { parseSync, Visitor } from "oxc-parser";
import { projects } from "./projects.ts";

function imports(file: string) {
  const names = new Set<string>();
  const { program, errors } = parseSync(file, readFileSync(file, "utf8"));
  if (errors.length) throw new Error(file + ": " + errors[0]?.message);
  new Visitor({
    TSImportType(node) {
      names.add(node.source.value);
    },
    ImportDeclaration(node) {
      names.add(node.source.value);
    },
    ExportNamedDeclaration(node) {
      if (node.source) names.add(node.source.value);
    },
    ExportAllDeclaration(node) {
      names.add(node.source.value);
    },
    ImportExpression({ source }) {
      if (source.type === "Literal" && typeof source.value === "string") names.add(source.value);
      if (source.type === "TemplateLiteral" && !source.expressions.length)
        names.add(source.quasis[0]?.value.cooked ?? "");
    },
    TSExternalModuleReference(node) {
      names.add(node.expression.value);
    },
    CallExpression({ callee, arguments: args }) {
      const arg = args[0];
      if (
        callee.type === "Identifier" &&
        callee.name === "require" &&
        arg?.type === "Literal" &&
        typeof arg.value === "string"
      )
        names.add(arg.value);
    },
  }).visit(program);
  return names;
}

function forbidden(from: string, to: string) {
  if (from === "scripts") return false;
  if (to === "scripts") return true;
  if (from.startsWith("packages/")) return /^(domains|apps)\//.test(to);
  if (from.startsWith("domains/"))
    return (
      to.startsWith("apps/") ||
      (from.endsWith("/engine") && /\/(api|ui)$/.test(to) && to.startsWith("domains/"))
    );
  return false;
}

function dependencies(manifest: Record<string, unknown>) {
  const names: string[] = [];
  for (const [key, value] of Object.entries(manifest)) {
    if (
      ![
        "dependencies",
        "devDependencies",
        "optionalDependencies",
        "peerDependencies",
        "bundleDependencies",
        "bundledDependencies",
      ].includes(key) ||
      !value ||
      typeof value !== "object"
    )
      continue;
    for (const name of Array.isArray(value) ? value : Object.keys(value))
      if (typeof name === "string") names.push(name);
  }
  return names;
}

export function checkDependencies(root: string) {
  const all = projects(root);
  const errors: string[] = [];
  for (const project of all) {
    function check(file: string, name: string) {
      if (/^\.{1,2}(\/|$)/.test(name)) {
        const path = relative(project.path, join(dirname(file), name));
        if (path === ".." || path.startsWith(".." + sep))
          errors.push(file + ": " + project.id + " -> " + name + " leaves the project");
        return;
      }
      const target = all.find((p) => name === p.name || name.startsWith(p.name + "/"));
      if (target && forbidden(project.path, target.path))
        errors.push(file + ": " + project.id + " -> " + name + " (" + target.id + ")");
    }
    for (const name of dependencies(project.manifest)) check(project.file, name);
    for (const path of globSync("**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}", {
      cwd: join(root, project.path),
      exclude: ["**/node_modules/**", "**/dist/**", "**/.wrangler/**", "**/.tanstack/**"],
    })) {
      const file = join(project.path, path);
      for (const name of imports(join(root, file))) check(file, name);
    }
  }
  return errors;
}
if (import.meta.main) {
  const errors = checkDependencies(".");
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  }
}
