// AMO/UI CSS build — zero dependencies.
// 1. tokens/tokens.json  -> src/styles/tokens.css   (generated, committed)
// 2. src/styles/*.css (order and layers from src/styles/index.css) -> dist/styles.css
//    and dist/core.css, the same without the amo.reset layer
// 3. src/styles/fonts.css -> dist/fonts.css
// 4. tokens/contract.json (+ defaults from src/styles/chart-colors.css) -> src/styles/skins/editorial.css
//    (generated, committed: the default look as a skin),
//    then src/styles/skins/*.css -> dist/skins/
// 5. tokens/contract.json -> src/styles/tailwind.css (generated, committed: the tokens as Tailwind 4 utilities) -> dist/
import { readFile, readdir, writeFile, mkdir, copyFile } from "node:fs/promises";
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
  if (isMeta(group) || group === "density") continue;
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

// ---------- density: compact remaps some tokens, comfortable puts the defaults back ----------
const defaults = new Map(rootLines.filter((l) => l.startsWith("  --")).map((l) => l.trim().slice(0, -1).split(/: (.*)/s)));
const { compact, touch } = tokens.density;
for (const key of Object.keys({ ...compact, ...touch })) {
  if (!defaults.has(`--amo-${key}`)) throw new Error(`tokens.json: density sets --amo-${key}, which has no default`);
}
const declare = (entries) => entries.map(([k, v]) => `  --amo-${k}: ${v};`).join("\n");
const densityCss = `[data-density="comfortable"] {
${declare(Object.keys(compact).map((k) => [k, defaults.get(`--amo-${k}`)]))}
}

[data-density="compact"] {
${declare(Object.entries(compact))}
}
@media (pointer: coarse) {
[data-density="compact"] {
${declare(Object.entries(touch))}
}
}`;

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

${densityCss}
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
// ---------- skins ----------
const contract = JSON.parse(await readFile(p("tokens", "contract.json"), "utf8"));
// The chart tokens are written by hand in chart-colors.css: their first declaration is the default.
const chartCss = (await readFile(styles("chart-colors.css"), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
const skinDefaults = new Map(defaults);
for (const [, key, value] of chartCss.matchAll(/^\s*(--amo-[\w-]+):\s*([^;]+);/gm)) if (!skinDefaults.has(key)) skinDefaults.set(key, value.trim());
const editorial = Object.entries(contract)
  .filter(([group]) => !isMeta(group) && group !== "accent")
  .flatMap(([, list]) => Object.keys(list))
  .map((key) => `    --amo-${key}: ${skinDefaults.get(`--amo-${key}`) ?? "initial"};`);
await writeFile(styles("skins", "editorial.css"), `/* ============================================================
   editorial: the default look, as a skin — GENERATED from tokens/.
   Only needed to get back to it inside another skin.
   ============================================================ */
@layer amo.skins {
  [data-amo-skin="editorial"] {
${editorial.join("\n")}
  }
}
`);

// ---------- Tailwind ----------
// `inline` writes the token itself into each utility, so bg-paper follows a nested theme or accent.
// Tailwind has a font-mono and shadcn projects an accent of their own: those names get a prefix.
const utility = (key) => {
  if (key === "font-mono") return "font-amo-mono";
  if (key.startsWith("font-")) return key;
  return `color-${/^(accent|focus)/.test(key) ? `amo-${key}` : key}`;
};
const bridged = ["surfaces", "ink", "status", "accent", "type"]
  .flatMap((group) => Object.entries(contract[group]).map(([key, entry]) => ({ group, key, entry })))
  .filter(({ group, key }) => group !== "type" || key.startsWith("font-"))
  .map(({ key, entry }) => `  --${utility(key)}: var(--amo-${key}${entry.default ? `, var(--amo-${entry.default})` : ""});`);
await writeFile(styles("tailwind.css"), `/* ============================================================
   Tailwind 4 utilities for the AMO/UI tokens — GENERATED from tokens/.
   bg-paper, text-ink, border-line, bg-amo-accent, font-display…
   Import it into the stylesheet that imports "tailwindcss".
   ============================================================ */
@theme inline {
${bridged.join("\n")}
}
`);

const bundle = (list) => `${banner}${order}\n\n${list.map((x) => x.css).join("\n")}`;
await mkdir(p("dist"), { recursive: true });
await writeFile(p("dist", "styles.css"), bundle(parts));
await writeFile(p("dist", "core.css"), bundle(parts.filter((x) => x.layer !== "amo.reset")));
await writeFile(p("dist", "tailwind.css"), banner + await readFile(styles("tailwind.css"), "utf8"));
await copyFile(styles("fonts.css"), p("dist", "fonts.css"));

await mkdir(p("dist", "skins"), { recursive: true });
const skins = (await readdir(styles("skins"))).filter((f) => f.endsWith(".css"));
// The order statement comes along, so a skin works whether it loads before or after styles.css.
for (const f of skins) await writeFile(p("dist", "skins", f), `${banner}${order}\n\n${await readFile(styles("skins", f), "utf8")}`);

console.log(`css: tokens.css + dist/styles.css + dist/core.css (${files.length} files), ${skins.length} skins`);
