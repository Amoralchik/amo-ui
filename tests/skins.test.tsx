// The skin contract: what a skin may touch, and that the library really reads it.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Button, Theme } from "amo-ui";
import contract from "../tokens/contract.json";

// From disk: Vitest empties imported stylesheets.
const STYLES = "src/styles";
const read = (path: string) => readFileSync(join(STYLES, path), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const files = readdirSync(STYLES, { recursive: true, encoding: "utf8" }).map((f) => f.replaceAll("\\", "/")).filter((f) => f.endsWith(".css"));
const skins = files.filter((f) => f.startsWith("skins/")).sort().map((f) => [f.slice(6, -4), read(f)] as const);
const library = files.filter((f) => !f.startsWith("skins/")).map(read).join("\n");
const tokensCss = read("tokens.css");

const groups = Object.entries(contract).filter(([name]) => !name.startsWith("$")) as [string, Record<string, unknown>][];
const tokens = groups.flatMap(([, list]) => Object.entries(list));
const settable = groups.filter(([name]) => name !== "accent").flatMap(([, list]) => Object.keys(list));

test("both skins ship", () => expect(skins.map(([name]) => name)).toEqual(["editorial", "workspace"]));

test.each(skins)("%s sets only contract tokens, on its own attribute", (name, css) => {
  expect([...css.matchAll(/([^{};]+)\{/g)].map((m) => m[1]!.trim())).toEqual(["@layer amo.skins", `[data-amo-skin="${name}"]`]);
  const set = [...css.matchAll(/([\w-]+)\s*:\s*[^;]+;/g)].map((m) => m[1]!.replace("--amo-", ""));
  expect(set.filter((token) => !settable.includes(token))).toEqual([]);
});

test("editorial covers the whole contract, so it resets any other skin", () => {
  const css = skins.find(([name]) => name === "editorial")![1];
  expect(settable.filter((token) => !css.includes(`--amo-${token}:`))).toEqual([]);
});

test.each(tokens)("--amo-%s is used, and has the default the contract names", (token, entry) => {
  expect(library).toContain(`var(--amo-${token}${typeof entry === "string" ? ")" : ","}`);
  if (typeof entry === "string") expect(tokensCss).toContain(`--amo-${token}:`);
  // Declared on :root, it would stop following a nested theme or accent block.
  else expect(tokensCss).not.toContain(`--amo-${token}:`);
});

test("Theme puts the skin and the hover mode on its element", () => {
  render(<Theme skin="workspace" hover="invert" data-testid="scope"><Button>Go</Button></Theme>);
  expect(screen.getByTestId("scope")).toHaveProperty("dataset.amoSkin", "workspace");
  expect(screen.getByTestId("scope")).toHaveProperty("dataset.amoHover", "invert");
});
