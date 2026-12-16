import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Expected a mapping");
  return value as Record<string, unknown>;
}

function commands(job: Record<string, unknown>) {
  if (!Array.isArray(job.steps)) throw new Error("Expected steps");
  return job.steps
    .map(record)
    .flatMap((step) => (typeof step.run === "string" ? [{ run: step.run.trim(), step }] : []));
}

// Stub one command's exit code at a time. A tolerated failure leaves the job green.
function exitCode(job: Record<string, unknown>, failures: Map<string, number>) {
  for (const { run, step } of commands(job)) {
    const code = failures.get(run) ?? 0;
    if (code && !step["continue-on-error"] && !job["continue-on-error"]) return code;
  }
  return 0;
}

export function checkGates(root: string) {
  const read = (path: string) => readFileSync(join(root, path), "utf8");
  const workflow = (name: string) =>
    record(Bun.YAML.parse(read(".github/workflows/" + name + ".yml")));
  const jobs = record(workflow("ci").jobs);
  const gate = record(jobs.gate);
  const local = record(JSON.parse(read("gate.json")));
  const runs = commands(gate).filter(({ run }) => run !== "rustup toolchain install");
  for (const { step } of runs) expect(step["working-directory"]).toBeUndefined();
  expect(commands(local).map((s) => s.run)).toEqual(runs.map((s) => s.run));

  const auditFailure = new Map([
    ["bun run audit", 1],
    ["bun audit", 1],
  ]);
  const blocking = [gate, local];
  // template:begin self-test
  if (existsSync(join(root, "scripts/init.ts"))) blocking.push(record(jobs.init));
  // template:end self-test
  for (const job of blocking) {
    for (const { run } of commands(job)) expect(run).not.toMatch(/\bbun\s+(?:run\s+)?audit\b/);
    expect(exitCode(job, auditFailure)).toBe(0);
    expect(exitCode(job, new Map([["bun run test", 1]]))).toBe(1);
    if (existsSync(join(root, "deny.toml")))
      expect(exitCode(job, new Map([["cargo deny --locked check", 1]]))).toBe(1);
  }

  const report = workflow("audit");
  expect(report.on).toEqual({ schedule: [{ cron: "37 5 * * *" }], workflow_dispatch: null });
  expect(report.permissions).toEqual({ contents: "read" });
  const audit = record(record(report.jobs).audit);
  expect(audit.if).toBe("github.ref == 'refs/heads/main'");
  for (const { step } of commands(audit)) expect(step.if).toBeUndefined();
  expect(commands(audit).map((s) => s.run)).toEqual([
    "bun install --frozen-lockfile",
    "bun run audit",
  ]);
  expect(commands(audit)[1]?.step.name).toBe("audit");
  expect(exitCode(audit, auditFailure)).toBe(1);
}
