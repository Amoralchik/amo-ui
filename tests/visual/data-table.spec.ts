// Cards, sideways scrolling and the keyboard need real layout and real accessibility roles.
import { expect, test, type Page } from "@playwright/test";
import { openDocs } from "./docs";

const demo = (page: Page, n: number) => page.locator("#main .amo-datatable").nth(n);

test.describe("360px", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`the server table shows cards and doesn't widen the page, ${dir}`, async ({ page }) => {
      await openDocs(page, "components/data-table", { dir });
      const table = demo(page, 1);
      await expect(table.getByRole("rowheader")).toHaveCount(5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
      expect(await table.locator(".amo-table-scroll").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      const card = table.getByRole("row").filter({ has: page.getByRole("rowheader") }).first();
      const tops = await card.locator("> *").evaluateAll((cells) => cells.map((c) => c.getBoundingClientRect().top));
      expect(tops).toEqual([...tops].sort((a, b) => a - b)); // the title first, then one pair per line
      expect(new Set(tops).size).toBe(4);
      await expect(card.getByRole("cell")).toHaveCount(3);
    });
  }

  test("it sorts, searches and pages from the keyboard", async ({ page }) => {
    await openDocs(page, "components/data-table");
    const table = demo(page, 1);
    const status = table.getByRole("status");
    const title = table.getByRole("rowheader").first();
    await expect(status).toHaveText("1–5 of 48");
    await table.getByRole("searchbox").focus();
    await page.keyboard.type("fox");
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("1–5 of 8");
    await table.getByRole("button", { name: /^Sort/ }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter"); // the first item: Member
    await expect(table.getByRole("button", { name: "Sort: Member" })).toBeFocused();
    await expect(title).toHaveText(/^Cobalt/);
    const next = table.getByRole("button", { name: "Next page" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("6–8 of 8");
  });

  test("a pinned column leaves room for the others", async ({ page }) => {
    await openDocs(page, "components/data-table");
    const pins = await demo(page, 0).locator("thead [data-pin]").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
    expect(Math.max(...pins)).toBeLessThanOrEqual(360 * 0.44 + 1);
  });
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`a shade marks the side with more columns, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 900 });
    await openDocs(page, "components/data-table", { dir });
    const frame = demo(page, 0).locator(".amo-table-wrap");
    const scroll = (by: number) => frame.locator(".amo-table-scroll").evaluate((el, x) => { el.scrollLeft = x; }, dir === "rtl" ? -by : by);
    const sides = () => frame.evaluate((el) => [el.hasAttribute("data-more-start"), el.hasAttribute("data-more-end")]);
    await expect.poll(sides).toEqual([false, true]);
    await scroll(60);
    await expect.poll(sides).toEqual([true, true]);
    await scroll(5000);
    await expect.poll(sides).toEqual([true, false]);
    // It starts where the pinned columns end.
    expect(await frame.evaluate((el, rtl) => {
      const pin = [...el.querySelectorAll("thead [data-pin]")].at(-1)!.getBoundingClientRect();
      const box = el.querySelector(".amo-table-scroll")!.getBoundingClientRect();
      return Math.abs(parseFloat(el.style.getPropertyValue("--_pin")) - (rtl ? box.right - pin.left : pin.right - box.left));
    }, dir === "rtl")).toBeLessThan(1);
  });
}
