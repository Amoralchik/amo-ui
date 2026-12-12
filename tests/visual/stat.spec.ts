// A dashboard row must not move when its data lands.
import { expect, test, type Page } from "@playwright/test";
import { openDocs } from "./docs";

const demo = (page: Page) => page.locator("#stat .d-demo").nth(1);
/** Place and size of every tile and every line in it, and of what follows the row. */
const layout = (page: Page) => demo(page).evaluate((el) =>
  [...el.querySelectorAll(".amo-stat, .amo-stat > *, .amo-stat__side > *, .amo-btn")].map((n) => {
    const { y, height } = n.getBoundingClientRect();
    return `${[...n.classList].find((c) => c !== "amo-sparkline")} ${(y - el.getBoundingClientRect().y).toFixed(2)} ${height.toFixed(2)}`;
  }));

// 470: where the two periods start to fit side by side.
for (const width of [390, 470, 1000, 1400]) {
  for (const density of ["comfortable", "compact"] as const) {
    test(`loading to loaded moves nothing, ${width}px, ${density}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openDocs(page, "containers/stat", { density });
      const loaded = await layout(page);
      expect(loaded.length).toBeGreaterThan(15);
      await demo(page).getByRole("button", { name: "Loading" }).click();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(200); // the button's hover lift
      await expect(demo(page).locator("[aria-busy]")).toHaveCount(4);
      expect(await layout(page)).toEqual(loaded);
    });
  }
}

test("a long value wraps inside its tile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openDocs(page, "containers/stat");
  expect(await page.locator("#stat .amo-stat").evaluateAll((tiles) => tiles.filter((t) => t.scrollWidth > t.clientWidth).length)).toBe(0);
});
