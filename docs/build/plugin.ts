// The API reference as a module for the docs (`virtual:amo-api`), and every component page as a Markdown file beside
// them: components/button.md, and llms.txt with the list.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { COMPONENTS, GROUPS } from "../src/components";
import { componentMarkdown, llmsIndex, type Library } from "../src/markdown";
import { readApi } from "./api";

const ID = "virtual:amo-api";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const src = join(root, "src");

export function readLibrary(): Library {
  return {
    version: JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version,
    api: readApi(src),
    groups: GROUPS,
    source: (demo) => readFileSync(join(root, "docs/src/examples", `${demo}.tsx`), "utf8").replaceAll("\r\n", "\n"),
  };
}

/** Path from the site's root → text. */
export function textFiles(lib: Library): Record<string, string> {
  return {
    "llms.txt": llmsIndex(lib),
    ...Object.fromEntries(COMPONENTS.map((c) => [`components/${c.slug}.md`, componentMarkdown(c, lib)])),
  };
}

export function amoDocs(): Plugin {
  return {
    name: "amo-docs",
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return;
      const { api } = readLibrary();
      // Only what some page shows.
      const shown = new Set(COMPONENTS.flatMap((c) => c.api));
      return `export default ${JSON.stringify(Object.fromEntries(Object.entries(api).filter(([name]) => shown.has(name))))}`;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? "").split("?")[0]!.slice(1);
        if (path !== "llms.txt" && !/^components\/[\w-]+\.md$/.test(path)) return next();
        const text = textFiles(readLibrary())[path];
        if (!text) return next();
        res.setHeader("content-type", "text/plain; charset=utf-8");
        res.end(text);
      });
    },
    // A changed prop or comment shows up after a reload.
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(src.replaceAll("\\", "/"))) return;
      const module = server.moduleGraph.getModuleById(`\0${ID}`);
      if (module) server.moduleGraph.invalidateModule(module);
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(textFiles(readLibrary()))) this.emitFile({ type: "asset", fileName, source });
    },
  };
}
