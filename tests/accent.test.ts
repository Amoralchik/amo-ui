import { expect, test } from "vitest";
import { accentTokens, contrast } from "amo-ui";
import { readFileSync } from "node:fs";

const colors = ["#c8ec2c", "#ff2f8e", "#7d97ff", "#000000", "#ffffff", "#ffff00", "#0000ff", "#808080", "#8b0000"];

test.each(colors)("%s gives readable text and focus colors in both themes", (color) => {
  const t = accentTokens(color);
  expect(contrast(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
  const papers = [["#ffffff", "#efefec"], ["#0d0d10", "#16161a"]] as const;
  for (const theme of [0, 1] as const) {
    for (const paper of papers[theme]) expect(contrast(t.text[theme], paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.focus[theme], papers[theme][0])).toBeGreaterThanOrEqual(3);
  }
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
