/// <reference types="vitest/config" />
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import { defineConfig } from "vite"

const proxy = {
  "/api": process.env.API_PROXY_TARGET ?? "http://localhost:3050",
}

export default defineConfig(({ mode }) => ({
  // tanstackRouter must precede react(): it generates src/routeTree.gen.ts.
  // Unit tests skip it and Tailwind; they import components directly.
  plugins: [
    mode !== "test" &&
      tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    mode !== "test" && tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  // Same origin in dev and preview, so the refresh cookie (path /api/v1/auth) just works.
  server: { port: 5193, proxy },
  preview: { port: 4193, proxy },
  test: {
    environment: "happy-dom",
    // e2e/ is Playwright, run with `pnpm e2e`.
    include: ["src/**/*.test.{ts,tsx}"],
  },
}))
