// Gzipped size of what an app ships, as a Markdown table. Give it another checkout (built) to compare with:
// node scripts/size.mjs ../base
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

const here = fileURLToPath(new URL("..", import.meta.url));
const base = process.argv[2] && resolve(process.argv[2]);
const temp = mkdtempSync(join(tmpdir(), "amo-ui-size-"));
process.on("exit", () => rmSync(temp, { recursive: true, force: true }));
const gzip = (data) => gzipSync(data, { level: 9 }).length;

/** Size of an app that imports only `what`, with React left out. */
async function bundle(root, what) {
  const from = JSON.stringify(join(root, "dist/index.js").replaceAll("\\", "/"));
  const entry = join(temp, "app.js");
  writeFileSync(entry, `export ${what === "*" ? "*" : `{ ${what} }`} from ${from};`);
  const { 0: { output } } = await build({
    root: temp,
    configFile: false,
    logLevel: "silent",
    build: { write: false, minify: true, lib: { entry, formats: ["es"], fileName: "app" }, rollupOptions: { external: [/^react/] } },
  });
  return gzip(output[0].code);
}

const rows = [
  ["`styles.css`", (root) => gzip(readFileSync(join(root, "dist/styles.css")))],
  ["`core.css`", (root) => gzip(readFileSync(join(root, "dist/core.css")))],
  ["`Button`", (root) => bundle(root, "Button")],
  ["`Dialog`", (root) => bundle(root, "Dialog")],
  ["`DataTable`", (root) => bundle(root, "DataTable")],
  ["Everything", (root) => bundle(root, "*")],
];
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const measure = async (root, get) => { try { return await get(root); } catch { return null; } }; // not there in an older version

if (base && !existsSync(join(base, "dist"))) throw new Error(`size: ${base} has no dist/, build it first`);
console.log(base ? "| Gzipped | Size | Change |\n|---|--:|--:|" : "| Gzipped | Size |\n|---|--:|");
for (const [name, get] of rows) {
  const now = await get(here);
  if (!base) { console.log(`| ${name} | ${kb(now)} |`); continue; }
  const before = await measure(base, get);
  const diff = before === null ? "new" : now === before ? "—" : `${now > before ? "+" : "−"}${Math.abs(now - before)} B`;
  console.log(`| ${name} | ${kb(now)} | ${diff} |`);
}
