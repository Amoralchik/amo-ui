// `npm run contrast` checks token pairs. This checks the colors that end up on screen, and target sizes too.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { AxeResults } from "axe-core";
import { openDocs, visit, type Look } from "./docs";
import { PAGE_GROUPS } from "./pages";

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

const LOOKS: Look[] = [
  { density: "compact" },
  ...(["light", "dark"] as const).flatMap((theme) => (["acid", "signal", "cobalt"] as const).map((accent) => ({ theme, accent }))),
];
for (const { name, slugs } of PAGE_GROUPS) {
  for (const look of LOOKS) {
    test(`${name} ${Object.values(look).join(" ")}`, async ({ page }) => {
      test.slow();
      await openDocs(page, slugs[0]!, look);
      for (const slug of slugs) {
        await visit(page, slug);
        expect.soft(await violations(page), slug).toEqual([]);
      }
    });
  }
}
