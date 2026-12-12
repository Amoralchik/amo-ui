// AMO/UI contrast check — WCAG 2.2 ratios for every theme x accent pair.
// Exits 1 if any required pair fails. Run: npm run contrast
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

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

for (const mode of ["light", "dark"]) {
  const c = Object.fromEntries(Object.entries(t.color).map(([k, v]) => [k, pick(v, mode)]));
  for (const bg of ["paper", "paper-2", "paper-3"]) {
    check(`${mode}: ink on ${bg}`, c.ink, c[bg], 4.5);
    check(`${mode}: ink-2 on ${bg}`, c["ink-2"], c[bg], 4.5);
    check(`${mode}: ink-3 on ${bg}`, c["ink-3"], c[bg], bg === "paper-3" ? 3 : 4.5);
  }
  check(`${mode}: line-strong on paper (UI)`, c["line-strong"], c.paper, 3);
  check(`${mode}: fault on paper`, c.fault, c.paper, 4.5);
  check(`${mode}: fault on paper-2`, c.fault, c["paper-2"], 4.5);
  check(`${mode}: ok on paper`, c.ok, c.paper, 4.5);
  check(`${mode}: ok on paper-2`, c.ok, c["paper-2"], 4.5);
  check(`${mode}: on-status on fault`, c["on-status"], c.fault, 4.5);
  check(`${mode}: on-status on ok`, c["on-status"], c.ok, 4.5);

  for (const [name, a] of Object.entries(t.accent)) {
    if (name.startsWith("$")) continue;
    check(`${mode}/${name}: on-accent on accent`, a["on-accent"], a.accent, 4.5);
    check(`${mode}/${name}: accent-text on paper`, pick(a["accent-text"], mode), c.paper, 4.5);
    check(`${mode}/${name}: accent-text on paper-2`, pick(a["accent-text"], mode), c["paper-2"], 4.5);
    check(`${mode}/${name}: focus ring on paper (UI)`, pick(a.focus, mode), c.paper, 3);
  }
}

for (const r of rows) console.log(r.join("  "));
console.log(failed ? `\n${failed} pair(s) below minimum.` : `\nAll ${rows.length} pairs pass.`);
process.exit(failed ? 1 : 0);
