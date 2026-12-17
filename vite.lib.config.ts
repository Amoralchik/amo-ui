// Library build: one file per source module, under the same path: src/index.ts -> dist/index.js,
// src/components/Chart.tsx -> dist/components/Chart.js. An app that imports only a provider at its
// root then doesn't pull the chart code into its entry chunk, whatever its bundler does with one big file.
// The entries in package.json "exports": index, enhance, test-setup, theme-script, locales/uk, locales/ru (ESM).
// React stays external; enhance.js imports nothing.
// CSS is built separately by scripts/build-css.mjs into dist/styles.css.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    emptyOutDir: false,
    sourcemap: true,
    minify: false,
    lib: {
      entry: {
        index: "src/index.ts",
        enhance: "src/enhance.ts",
        "test-setup": "src/test-setup.ts",
        "theme-script": "src/theme-script.ts",
        "locales/uk": "src/locales/uk.ts",
        "locales/ru": "src/locales/ru.ts",
      },
      formats: ["es"],
    },
    rollupOptions: {
      external: ["react", "react-dom", "react/jsx-runtime"],
      output: {
        preserveModules: true,
        preserveModulesRoot: "src",
        entryFileNames: "[name].js",
        // Components use state and effects: lets server-component frameworks (Next.js) import them as is.
        // Only modules that import React get it, so themeScript(), the locales and enhance stay usable on the server.
        banner: (chunk) => (chunk.name === "index" || chunk.imports.some((id) => id === "react" || id.startsWith("react/")) ? '"use client";' : ""),
      },
    },
  },
});
