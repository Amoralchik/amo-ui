// Wide things scroll inside their own frame. The page itself never scrolls sideways.
import { expect, test } from "@playwright/test";
import { openDocs, visit } from "./docs";
import { PAGE_GROUPS } from "./pages";

test.use({ viewport: { width: 390, height: 844 } });

for (const { name, slugs } of PAGE_GROUPS) {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`${name} pages fit a phone, ${dir}`, async ({ page }) => {
      await openDocs(page, slugs[0]!, { dir });
      for (const slug of slugs) {
        await visit(page, slug);
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBe(390);
      }
    });
  }
}
