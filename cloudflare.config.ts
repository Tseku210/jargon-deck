import { bindings, defineConfig } from "cf/config";

import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "jargon-deck",
    entrypoint,
    compatibilityDate: "2026-10-23",
    domains: ["vocab.tseku.dev"],
    observability: { enabled: true },
    env: {
      DB: bindings.d1({ name: "jargon-deck" }),
    },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
  },
});
