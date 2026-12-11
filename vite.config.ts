// Docs site: `npm run dev` serves docs/ with the library source aliased in.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: "docs",
  base: "./",
  plugins: [react()],
  resolve: {
    alias: { "amo-ui": fileURLToPath(new URL("./src/index.ts", import.meta.url)) },
  },
  server: { port: 5318, strictPort: true },
  build: { outDir: "../docs-dist", emptyOutDir: true },
});
