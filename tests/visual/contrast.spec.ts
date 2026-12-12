// `npm run contrast` checks token pairs. This checks the colors that end up on screen, and target sizes too.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { AxeResults } from "axe-core";
import { openDocs } from "./docs";

const PAGES = ["", "primitives", "forms", "containers", "navigation", "feedback", "overlays", "display", "shell", "charts", "dates", "conversation", "data", "poster", "skins"];
// Accent letters at headline size. Hl has an ink outline in light mode, which axe doesn't see, and the
// footer wordmark is decoration.
const SKIP = [".amo-hl", ".amo-sitefoot__wordmark"];
const AXE = readFileSync("node_modules/axe-core/axe.min.js", "utf8");

const violations = async (page: Page) => {
  await page.evaluate(AXE);
  return page.evaluate(async (skip) => {
    const { axe } = window as unknown as { axe: { run: (el: object, o: object) => Promise<AxeResults> } };
    const { violations } = await axe.run({ include: ["#main"], exclude: skip }, { runOnly: ["color-contrast", "target-size"] });
    return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}\n    ${n.any[0]?.message ?? ""}`));
  }, SKIP);
};

for (const slug of PAGES) {
  test(`${slug || "foundations"} compact`, async ({ page }) => {
    await openDocs(page, slug, { density: "compact" });
    expect(await violations(page)).toEqual([]);
  });
  for (const theme of ["light", "dark"] as const) {
    for (const accent of ["acid", "signal", "cobalt"] as const) {
      test(`${slug || "foundations"} ${theme} ${accent}`, async ({ page }) => {
        await openDocs(page, slug, { theme, accent });
        expect(await violations(page)).toEqual([]);
      });
    }
  }
}
