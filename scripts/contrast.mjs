// AMO/UI contrast check — WCAG 2.2 ratios for every skin x theme x accent.
// Exits 1 if any required pair fails. Run: npm run contrast
// With your own surfaces instead of the skins':
//   npm run contrast -- --light "#f6f6f4,#ffffff" --dark "#0a0a0b,#101113"
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const t = JSON.parse(await readFile(join(root, "tokens", "tokens.json"), "utf8"));

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const pick = (v, mode) => (Array.isArray(v) ? v[mode === "light" ? 0 : 1] : v);

// [label, fg, bg, minimum]  4.5 = body text, 3 = large text / UI parts
const rows = [];
let failed = 0;
const check = (label, fg, bg, min) => {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed++;
  rows.push([ok ? "ok  " : "FAIL", label.padEnd(44), r.toFixed(2).padStart(6), `>= ${min}`, `${fg} on ${bg}`]);
};

// A skin as { token: value | [light, dark] }: the default look, and each shipped file on top of it.
const skins = { "": {} };
for (const file of await readdir(join(root, "src", "styles", "skins"))) {
  const css = await readFile(join(root, "src", "styles", "skins", file), "utf8");
  const own = (skins[`${file.replace(".css", "")} `] = {});
  for (const [, key, value] of css.matchAll(/--amo-([\w-]+):\s*([^;]+);/g)) {
    const pair = value.match(/^light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)$/);
    if (pair) own[key] = [pair[1], pair[2]];
    else if (/^(#[0-9a-f]{6}|[\d.]+)$/.test(value)) own[key] = value;
    else if (key in t.color && !key.startsWith("code") && key !== "scrim") throw new Error(`${file}: write --amo-${key} as light-dark(#rrggbb, #rrggbb)`);
  }
}
/** a over b, `share` of a. */
const mix = (a, b, share) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, "0")).join("")}`;

// The accent ramp of the heatmap: [share of accent-text], steps 1 to 5.
const chartCss = await readFile(join(root, "src", "styles", "components", "chart.css"), "utf8");
const ramp = [...chartCss.matchAll(/--amo-heat-\d: color-mix\(in srgb, var\(--amo-accent-text\) (\d+)%/g)].map(([, share]) => share / 100).concat(1);
if (ramp.length !== 5) throw new Error("contrast: the accent ramp in chart.css is written differently now");
/** Steps have to differ from each other and from an empty cell, and the top two from the surface. */
const checkRamp = (at, text, surface, empty) => {
  const steps = ramp.map((share) => mix(text, surface, share));
  steps.forEach((step, i) => check(`${at}: heat ${i + 1} next to ${i || "empty"}`, step, i ? steps[i - 1] : empty, 1.2));
  for (const i of [3, 4]) check(`${at}: heat ${i + 1} on the surface (UI)`, steps[i], surface, 3);
};

const { values: custom } = parseArgs({ options: { light: { type: "string" }, dark: { type: "string" } } });
for (const mode of ["light", "dark"]) {
  if (custom[mode] === undefined) continue;
  const c = Object.fromEntries(Object.entries(t.color).map(([k, v]) => [k, pick(v, mode)]));
  for (const bg of custom[mode].split(",").map((s) => s.trim().toLowerCase())) {
    if (!/^#[0-9a-f]{6}$/.test(bg)) throw new Error(`contrast: write --${mode} as "#rrggbb,#rrggbb", not "${bg}"`);
    for (const fg of ["ink", "ink-2", "ink-3", "ok", "warn", "fault"]) check(`${mode}: ${fg} on ${bg}`, c[fg], bg, 4.5);
    check(`${mode}: line-strong on ${bg} (UI)`, c["line-strong"], bg, 3);
    for (const [name, a] of Object.entries(t.accent)) {
      if (name.startsWith("$")) continue;
      check(`${mode}/${name}: accent-text on ${bg}`, pick(a["accent-text"], mode), bg, 4.5);
      check(`${mode}/${name}: focus ring on ${bg} (UI)`, pick(a.focus, mode), bg, 3);
      checkRamp(`${mode}/${name} on ${bg}`, pick(a["accent-text"], mode), bg, c["paper-2"]);
    }
  }
}

if (!custom.light && !custom.dark) for (const [skin, own] of Object.entries(skins)) {
  for (const mode of ["light", "dark"]) {
    const at = `${skin}${mode}`;
    const c = Object.fromEntries(Object.entries({ ...t.color, ...own }).map(([k, v]) => [k, pick(v, mode)]));
    c.surface ??= c.paper;
    c["surface-raised"] ??= c.paper;
    c["control-border-color"] ??= c["line-strong"];
    // Surfaces that just repeat paper need no rows of their own.
    const raised = ["surface", "surface-raised"].filter((k) => c[k] !== c.paper);
    for (const bg of ["paper", "paper-2", "paper-3", ...raised]) {
      check(`${at}: ink on ${bg}`, c.ink, c[bg], 4.5);
      check(`${at}: ink-2 on ${bg}`, c["ink-2"], c[bg], 4.5);
      check(`${at}: ink-3 on ${bg}`, c["ink-3"], c[bg], bg === "paper-3" ? 3 : 4.5);
    }
    for (const bg of ["paper", ...raised]) {
      check(`${at}: line-strong on ${bg} (UI)`, c["line-strong"], c[bg], 3);
      if (c["control-border-color"] !== c["line-strong"]) check(`${at}: control border on ${bg} (UI)`, c["control-border-color"], c[bg], 3);
    }
    for (const status of ["fault", "ok", "warn"]) {
      for (const bg of ["paper", "paper-2", ...raised]) check(`${at}: ${status} on ${bg}`, c[status], c[bg], 4.5);
      check(`${at}: on-status on ${status}`, c["on-status"], c[status], 4.5);
    }
    // A partial --amo-hover-invert mixes text and fill. 0 and 1 are pairs checked already.
    const invert = Number(own["hover-invert"] ?? 0);
    // A soft button: ink on a paper-2 fill, and swapped on hover: as far as the skin goes, or fully (data-amo-hover="invert").
    check(`${at}: soft button`, c.ink, c["paper-2"], 4.5);
    check(`${at}: hovered soft button`, mix(c["paper-2"], c.ink, invert || 1), mix(c.ink, c["paper-2"], invert || 1), 4.5);
    if (invert > 0 && invert < 1) {
      for (const bg of ["paper", ...raised]) {
        for (const [label, fg, to] of [["button", c.ink, c.paper], ["danger button", c.fault, c["on-status"]]]) {
          check(`${at}: hovered ${label} on ${bg}`, mix(to, fg, invert), mix(fg, c[bg], invert), 4.5);
        }
      }
    }

    for (const [name, a] of Object.entries(t.accent)) {
      if (name.startsWith("$")) continue;
      check(`${at}/${name}: on-accent on accent`, a["on-accent"], a.accent, 4.5);
      if (invert > 0 && invert < 1) check(`${at}/${name}: hovered accent button`, mix(a.accent, a["on-accent"], invert), mix(a["on-accent"], a.accent, invert), 4.5);
      for (const bg of ["paper", "paper-2", ...raised]) check(`${at}/${name}: accent-text on ${bg}`, pick(a["accent-text"], mode), c[bg], 4.5);
      for (const bg of ["paper", ...raised]) check(`${at}/${name}: focus ring on ${bg} (UI)`, pick(a.focus, mode), c[bg], 3);
      checkRamp(`${at}/${name}`, pick(a["accent-text"], mode), c.surface, c["paper-2"]);
    }
  }
}

for (const r of rows) console.log(r.join("  "));
console.log(failed ? `\n${failed} pair(s) below minimum.` : `\nAll ${rows.length} pairs pass.`);
process.exit(failed ? 1 : 0);
