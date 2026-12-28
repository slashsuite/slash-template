/** Check the actual prebuilt Worker in both web variants of the init matrix. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { jsonField } from "./files.ts";

const worker = "apps/web/.cloudflare/output/v1/workers/default";
const config = readFileSync(join(worker, "worker.config.json"), "utf8");
assert.equal(jsonField(config, "name"), "demoslash-web");
assert.equal(jsonField(config, "compatibilityDate"), "2025-09-02");
assert.deepEqual(jsonField(config, "compatibilityFlags"), ["nodejs_compat"]);
assert.equal(jsonField(config, "observability", "enabled"), true);
const main = jsonField(config, "manifest", "mainModule");
assert(typeof main === "string");
const entry = join(worker, "bundle", main);
const map = readFileSync(entry + ".map", "utf8");
assert.equal(jsonField(map, "version"), 3);
const mappings = jsonField(map, "mappings");
assert(typeof mappings === "string" && mappings.length > 0);
const sources = jsonField(map, "sources");
assert(
  Array.isArray(sources) &&
    sources.some((path: unknown) => typeof path === "string" && path.endsWith("/src/server.ts")),
);
