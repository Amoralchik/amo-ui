// AMO/UI build — zero dependencies.
// 1. tokens/tokens.json  -> src/css/tokens.css
// 2. src/css/*.css (order from src/css/index.css) -> dist/amo-ui.css
// 3. src/css/fonts.css -> dist/fonts.css
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const p = (...s) => join(root, ...s);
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
   Do not edit by hand: run \`npm run build\`.
   Theme colors use light-dark(): they follow the nearest
   color-scheme, so [data-theme] and .amo-inverse work on any subtree.
   ============================================================ */
:root {
${rootLines.join("\n")}
}

${accentBlocks.join("\n\n")}
`;
await writeFile(p("src", "css", "tokens.css"), tokensCss);

// ---------- dist/amo-ui.css ----------
const index = await readFile(p("src", "css", "index.css"), "utf8");
const files = [...index.matchAll(/@import\s+url\(["']?\.\/([^"')]+)["']?\)/g)]
  .map((m) => m[1])
  .filter((f) => f !== "fonts.css");

const banner = `/*! ${pkg.name} v${pkg.version} | ${pkg.license} | ${pkg.homepage} */\n`;
const parts = await Promise.all(
  files.map(async (f) => `/* ---- ${f} ---- */\n${(await readFile(p("src", "css", f), "utf8")).trim()}\n`)
);
await mkdir(p("dist"), { recursive: true });
await writeFile(p("dist", "amo-ui.css"), banner + parts.join("\n"));
await copyFile(p("src", "css", "fonts.css"), p("dist", "fonts.css"));
await copyFile(p("src", "js", "amo-ui.js"), p("dist", "amo-ui.js"));

console.log(`built tokens.css + dist/amo-ui.css (${files.join(", ")})`);
