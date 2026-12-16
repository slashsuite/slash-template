import { join } from "node:path";
import { test } from "vitest";
import { checkGates } from "./gates.ts";

test("gate.json matches CI and only the separate audit job fails on advisories", () => {
  checkGates(join(import.meta.dirname, "../.."));
});
