import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "unit", include: ["src/**/*.test.ts"], environment: "node" } },
      {
        plugins: [cloudflareTest({ config: true })],
        test: { name: "worker", include: ["worker/**/*.test.ts"] },
      },
    ],
  },
});
