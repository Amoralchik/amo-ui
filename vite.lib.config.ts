// Library build: src/index.ts -> dist/index.js and src/enhance.ts -> dist/enhance.js,
// src/test-setup.ts -> dist/test-setup.js, src/theme-script.ts -> dist/theme-script.js, src/locales/*.ts -> dist/locales/*.js (ESM).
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
      fileName: (_format, name) => `${name}.js`,
    },
    rollupOptions: {
      external: ["react", "react-dom", "react/jsx-runtime"],
      output: {
        // Components use state and effects: lets server-component frameworks (Next.js) import them as is.
        banner: (chunk) => (chunk.name === "index" ? '"use client";' : ""),
      },
    },
  },
});
