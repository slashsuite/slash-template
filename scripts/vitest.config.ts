import { defineConfig } from "vitest/config";

// Run under the Bun runtime (`bun --bun vitest`): the tests use Bun APIs.
// threads, not forks: Bun's child_process lacks channel.unref, which the forks pool calls.
export default defineConfig({
  test: {
    pool: "threads",
    environment: "node",
    include: [
      "test/**/*.test.ts",
      // template:begin self-test
      "template/**/*.test.ts",
      // template:end self-test
    ],
    globalSetup: ["./test-tmp-scope.ts"],
    // template:begin self-test
    testTimeout: 30_000,
    // template:end self-test
  },
});
