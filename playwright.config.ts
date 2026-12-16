import { defineConfig, devices } from "@playwright/test";

const PORT = 4322;

// Smoke tests run against the production build in dist/.
// Use `pnpm test:smoke` to build then test, or `pnpm test:e2e` to reuse an existing build.
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  reporter: "list",
  expect: {
    toHaveScreenshot: {
      // Per-pixel color tolerance (0-1). The default 0.2 misses subtle palette
      // changes (e.g. a different Shiki dark theme), so keep it strict.
      threshold: 0.05,
      // Tolerate tiny anti-aliasing differences between runs.
      maxDiffPixelRatio: 0.01,
      animations: "disabled",
    },
  },
  use: {
    baseURL: `http://localhost:${PORT}`,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // --ignore-lock: run a one-off foreground server. Without it, Astro 7
    // auto-backgrounds `astro preview` when it detects an AI agent, the command
    // exits immediately, and Playwright reports "webServer exited early".
    command: `pnpm astro preview --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
