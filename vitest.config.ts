import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { amoDocs } from "./docs/build/plugin";

export default defineConfig({
  plugins: [react(), amoDocs()],
  resolve: {
    alias: [
      { find: /^amo-ui$/, replacement: fileURLToPath(new URL("./src/index.ts", import.meta.url)) },
      { find: /^amo-ui\/theme-script$/, replacement: fileURLToPath(new URL("./src/theme-script.ts", import.meta.url)) },
      { find: /^amo-ui\/locales\//, replacement: fileURLToPath(new URL("./src/locales/", import.meta.url)) },
    ],
  },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    env: { TZ: "UTC" },
  },
});
