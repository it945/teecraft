import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": at("./src"),
      // Next.js supplies these while it builds. The tests stand in for them.
      "server-only": at("./tests/shared/empty.ts"),
      "next/font/google": at("./tests/shared/fonts.ts"),
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "unit", environment: "node", include: ["tests/unit/**/*.test.ts"] } },
      { extends: true, test: { name: "components", environment: "jsdom", include: ["tests/components/**/*.test.tsx"], setupFiles: ["tests/shared/dom.ts"] } },
      // Needs TEST_DATABASE_URL. GitHub runs it on MySQL and MariaDB for every change.
      { extends: true, test: { name: "database", environment: "node", include: ["tests/database/**/*.test.ts"], fileParallelism: false, testTimeout: 30_000, hookTimeout: 60_000 } },
    ],
  },
});
