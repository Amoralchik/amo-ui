// AMO/UI CSS build — zero dependencies.
// 1. tokens/tokens.json  -> src/styles/tokens.css   (generated, committed)
// 2. src/styles/*.css (order and layers from src/styles/index.css) -> dist/styles.css
//    and dist/core.css, the same without the amo.reset layer
// 3. src/styles/fonts.css -> dist/fonts.css
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const p = (...s) => join(root, ...s);
const styles = (...s) => p("src", "styles", ...s);
const pkg = JSON.parse(await readFile(p("package.json"), "utf8"));
const tokens = JSON.parse(await readFile(p("tokens", "tokens.json"), "utf8"));

const isMeta = (k) => k.startsWith("$");
const val = (v) => (Array.isArray(v) ? `light-dark(${v[0]}, ${v[1]})` : v);
const name = (group, key) => {
  const pre = tokens[group].$prefix ?? group;
  return `--amo-${pre ? pre + "-" : ""}${key}`;
};

// ---------- tokens.css ----------
const rootLines = [];
const accentBlocks = [];

for (const [group, entries] of Object.entries(tokens)) {
  if (isMeta(group)) continue;
  if (group === "accent") {
    const def = entries.$default;
    for (const [preset, vars] of Object.entries(entries)) {
      if (isMeta(preset)) continue;
      const lines = Object.entries(vars).map(([k, v]) => `  ${name(group, k)}: ${val(v)};`);
      if (preset === def) rootLines.push(`  /* accent: ${preset} (default) */`, ...lines);
      accentBlocks.push(`[data-accent="${preset}"] {\n${lines.join("\n")}\n}`);
    }
    continue;
  }
  rootLines.push(`  /* ${group} */`);
  for (const [k, v] of Object.entries(entries)) {
    if (isMeta(k)) continue;
    rootLines.push(`  ${name(group, k)}: ${val(v)};`);
  }
}

const tokensCss = `/* ============================================================
   AMO/UI tokens — GENERATED from tokens/tokens.json.
   Do not edit by hand: run \`npm run css\`.
   Theme colors use light-dark(): they follow the nearest
   color-scheme, so [data-theme] and .amo-inverse work on any subtree.
   ============================================================ */
:root {
${rootLines.join("\n")}
}

${accentBlocks.join("\n\n")}
`;
await writeFile(styles("tokens.css"), tokensCss);

// ---------- dist/styles.css, dist/core.css ----------
const index = await readFile(styles("index.css"), "utf8");
const order = index.match(/@layer [^;{]+;/)?.[0];
const files = [...index.matchAll(/@import\s+url\("\.\/([^"]+)"\)\s+layer\(([\w.]+)\);/g)].map(([, file, layer]) => ({ file, layer }));
const imports = index.match(/@import/g)?.length ?? 0;
if (!order || files.length !== imports) {
  throw new Error(`index.css: ${files.length} of ${imports} imports understood. Write each as @import url("./x.css") layer(amo.name);`);
}

const banner = `/*! ${pkg.name} v${pkg.version} | ${pkg.license} | ${pkg.homepage} */\n`;
const parts = await Promise.all(files.map(async ({ file, layer }) => ({
  layer,
  css: `/* ---- ${file} ---- */\n@layer ${layer} {\n${(await readFile(styles(file), "utf8")).trim()}\n}\n`,
})));
const bundle = (list) => `${banner}${order}\n\n${list.map((x) => x.css).join("\n")}`;
await mkdir(p("dist"), { recursive: true });
await writeFile(p("dist", "styles.css"), bundle(parts));
await writeFile(p("dist", "core.css"), bundle(parts.filter((x) => x.layer !== "amo.reset")));
await copyFile(styles("fonts.css"), p("dist", "fonts.css"));

console.log(`css: tokens.css + dist/styles.css + dist/core.css (${files.length} files)`);
