import { bindings, defineConfig } from "cf/config";

import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "termdeck",
    entrypoint,
    compatibilityDate: "2026-10-23",
    observability: { enabled: true },
    env: {
      DB: bindings.d1({ name: "termdeck" }),
    },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
  },
});
