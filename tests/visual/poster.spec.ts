// The Poster page has every component group on it, so one picture per look covers the library.
import { expect, test } from "@playwright/test";
import { openDocs } from "./docs";

for (const theme of ["light", "dark"] as const) {
  for (const accent of ["acid", "signal", "cobalt"] as const) {
    for (const dir of ["ltr", "rtl"] as const) {
      test(`${theme} ${accent} ${dir}`, async ({ page }) => {
        await openDocs(page, "poster", { theme, accent, dir });
        await expect(page).toHaveScreenshot(`poster-${theme}-${accent}-${dir}.png`, { fullPage: true });
      });
    }
  }
}

test("phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDocs(page, "poster");
  await expect(page).toHaveScreenshot("poster-phone.png", { fullPage: true });
});
