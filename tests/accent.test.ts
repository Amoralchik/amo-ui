import { expect, test } from "vitest";
import { accentStyle, accentTokens, contrast } from "amo-ui";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const colors = ["#c8ec2c", "#ff2f8e", "#7d97ff", "#000000", "#ffffff", "#ffff00", "#0000ff", "#808080", "#8b0000"];

test.each(colors)("%s gives readable text and focus colors in both themes", (color) => {
  const t = accentTokens(color);
  expect(contrast(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
  const papers = [["#ffffff", "#efefec"], ["#0d0d10", "#16161a"]] as const;
  for (const theme of [0, 1] as const) {
    for (const paper of papers[theme]) expect(contrast(t.text[theme], paper)).toBeGreaterThanOrEqual(4.5);
    for (const paper of papers[theme]) expect(contrast(t.focus[theme], paper)).toBeGreaterThanOrEqual(3);
  }
});

test.each(colors)("%s is readable on an app's own surfaces", (color) => {
  const surfaces = { light: ["#d8d8d0", "#ffffff"], dark: ["#0a0a0b", "#2c2c34"] };
  const t = accentTokens(color, {}, surfaces);
  for (const [theme, papers] of [surfaces.light, surfaces.dark].entries()) {
    for (const paper of papers) {
      expect(contrast(t.text[theme]!, paper)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.focus[theme]!, paper)).toBeGreaterThanOrEqual(3);
    }
  }
  // One theme's surfaces leave the other at its default.
  expect(accentTokens(color, {}, { light: surfaces.light }).text[1]).toBe(accentTokens(color).text[1]);
  expect(accentStyle(color, {}, surfaces)).toMatchObject({ "--amo-accent-text": `light-dark(${t.text.join(", ")})` });
});

test("the contrast script checks surfaces you pass", () => {
  const run = (...args: string[]) => spawnSync(process.execPath, ["scripts/contrast.mjs", ...args], { encoding: "utf8" });
  expect(run("--light", "#f6f6f4,#ffffff", "--dark", "#0a0a0b,#101113")).toMatchObject({ status: 0 });
  const bad = run("--light", "#999999");
  expect(bad.status).toBe(1);
  expect(bad.stdout).toContain("ink-3 on #999999");
  expect(run("--dark", "black").status).toBe(1);
});

test("takes short hex, applies overrides, and rejects anything else", () => {
  expect(accentTokens("#F0A").accent).toBe("#ff00aa");
  expect(accentTokens("#f0a", { onAccent: "#123456" }).onAccent).toBe("#123456");
  for (const bad of ["red", "#12", "rgb(0,0,0)", "#zzzzzz"]) expect(() => accentTokens(bad), bad).toThrow(/not a hex color/);
});

// accent.ts repeats these so it can run without the CSS.
test("the paper and ink constants match tokens.json", () => {
  const source = readFileSync("src/accent.ts", "utf8");
  const tokens = readFileSync("tokens/tokens.json", "utf8");
  const hexes = source.slice(0, source.indexOf("function parse")).match(/#[0-9a-f]{6}/g)!;
  for (const hex of hexes) expect(tokens, hex).toContain(hex);
});
