// Wide things scroll inside their own frame. The page itself never scrolls sideways.
import { expect, test } from "@playwright/test";
import { openDocs } from "./docs";
import { PAGES } from "./pages";

test.use({ viewport: { width: 390, height: 844 } });

for (const slug of PAGES) {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`${slug || "foundations"} fits a phone, ${dir}`, async ({ page }) => {
      await openDocs(page, slug, { dir });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    });
  }
}
