import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "slashproduct-web",
    compatibilityDate: "2025-09-02",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./src/server.ts",
    // The Vite plugin emits Worker source maps when observability is enabled.
    observability: { enabled: true },
  },
});
