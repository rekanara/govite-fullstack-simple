import { defineConfig, devices } from "@playwright/test"

// The API runs outside Playwright (see scripts/e2e.sh): API_PROXY_TARGET points
// the preview server at it, so the browser sees one origin like production.
const api = process.env.API_PROXY_TARGET ?? "http://localhost:3060"

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:4193",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm exec vite preview --strictPort",
    url: "http://localhost:4193",
    env: { API_PROXY_TARGET: api },
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
