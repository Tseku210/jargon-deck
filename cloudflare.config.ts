import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    "name": "termdeck",
    "compatibilityDate": "2026-10-23",
    "observability": {
      "enabled": true
    },
    "assets": {
      "notFoundHandling": "single-page-application"
    }
  }
});
