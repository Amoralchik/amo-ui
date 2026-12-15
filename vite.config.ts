// Docs site: `npm run dev` serves docs/ with the library source aliased in.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { amoDocs } from "./docs/build/plugin";
import { themeOptions } from "./docs/src/theme";
import { themeScript } from "./src/theme-script";

export default defineConfig({
  root: "docs",
  base: "./",
  plugins: [
    react(),
    amoDocs(),
    { name: "theme-script", transformIndexHtml: () => [{ tag: "script", children: themeScript(themeOptions), injectTo: "head" }] },
  ],
  resolve: {
    alias: [
      { find: /^amo-ui$/, replacement: fileURLToPath(new URL("./src/index.ts", import.meta.url)) },
      { find: /^amo-ui\/theme-script$/, replacement: fileURLToPath(new URL("./src/theme-script.ts", import.meta.url)) },
      { find: /^amo-ui\/locales\//, replacement: fileURLToPath(new URL("./src/locales/", import.meta.url)) },
    ],
  },
  server: { port: 5318, strictPort: true },
  build: {
    outDir: "../docs-dist",
    emptyOutDir: true,
    // The first browsers with light-dark(). For older ones Vite rewrites it to variables that are
    // fixed on :root, and nested dark or light scopes stop working.
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5", "ios17.5"],
  },
});
