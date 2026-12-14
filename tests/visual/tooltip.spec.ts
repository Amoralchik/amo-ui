// Tooltips need a real browser: the top layer, scrolling boxes, focus and touch.
import { expect, test, type Page } from "@playwright/test";
import { openDocs } from "./docs";

const shown = (page: Page) => page.locator(".amo-tooltip:popover-open");
/** Nothing covers the tip or cuts it off: its corners are what the browser finds there. */
async function expectFullyVisible(page: Page) {
  await expect(shown(page)).toHaveCount(1);
  expect(await shown(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    const points = [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2]] as const;
    return points.every(([x, y]) => el.contains(document.elementFromPoint(x, y)));
  })).toBe(true);
}

test("a tooltip in a low scrolling table with a pinned column is fully visible", async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await openDocs(page, "components/truncate");
  const table = page.locator("#example .amo-table-scroll");
  await table.evaluate((el) => { el.style.height = "90px"; el.style.overflow = "auto"; el.scrollLeft = 200; });
  await table.getByText("19:00").hover();
  await expectFullyVisible(page);
  await expect(shown(page)).toHaveText("Busiest hour, last 30 days");
  // The arrow touches the anchor's middle.
  const off = await page.evaluate(() => {
    const tip = document.querySelector(".amo-tooltip:popover-open")!;
    const anchor = [...document.querySelectorAll("#example td span")].find((s) => s.textContent === "19:00")!.getBoundingClientRect();
    return Math.abs(tip.getBoundingClientRect().left + parseFloat(getComputedStyle(tip, "::after").left) - anchor.left - anchor.width / 2);
  });
  expect(off).toBeLessThan(2);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`it flips at the top of the screen and stays inside it, ${dir}`, async ({ page }) => {
    await openDocs(page, "components/tooltip", { dir });
    const button = page.locator("#example").getByRole("button", { name: "Invite" });
    await button.evaluate((el) => { el.style.cssText = "position:fixed;top:0;left:0;z-index:9999"; });
    await button.hover();
    await expectFullyVisible(page);
    await expect(shown(page)).toHaveAttribute("data-side", "bottom");
    expect((await shown(page).boundingBox())!.x).toBeGreaterThanOrEqual(8);
  });
}

test("Tab opens it, a closing menu doesn't", async ({ page }) => {
  await openDocs(page, "components/tooltip");
  const more = page.locator("#example").getByRole("button", { name: "More" });
  await page.locator("#example").getByRole("button", { name: "Search" }).focus();
  await expect(shown(page)).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(more).toBeFocused();
  await expect(shown(page)).toHaveText("More actions");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(shown(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await page.waitForTimeout(400);
  await expect(shown(page)).toHaveCount(0);
});

test("cut text shows in full, text that fits has no tooltip", async ({ page }) => {
  await openDocs(page, "components/truncate");
  const cell = (text: string) => page.locator("#example .amo-truncate", { hasText: text });
  await expect(cell("Now playing.")).not.toHaveAttribute("tabindex");
  await cell("Now playing.").hover();
  await page.waitForTimeout(400);
  await expect(shown(page)).toHaveCount(0);
  await expect(cell("Say hello")).toHaveAttribute("tabindex", "0");
  await cell("Say hello").hover();
  await expect(shown(page)).toHaveText(/in their own channel\.$/);
  await expectFullyVisible(page);
});

test("lines keep that many, and what is cut can be measured", async ({ page }) => {
  await openDocs(page, "components/truncate");
  const measure = (text: string) => page.locator("#example .amo-truncate", { hasText: text }).evaluate((el) => {
    el.classList.add("amo-truncate--lines");
    el.style.setProperty("--_lines", "2");
    return { lines: el.clientHeight / parseFloat(getComputedStyle(el).lineHeight), cut: el.scrollHeight > el.clientHeight + 1 };
  });
  const long = await measure("Say hello");
  expect(Math.round(long.lines)).toBe(2);
  expect(long.cut).toBe(true);
  expect((await measure("Now playing.")).cut).toBe(false);
});

test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("a tap opens a hint on text and a tap elsewhere closes it", async ({ page }) => {
    await openDocs(page, "components/tooltip");
    const block = page.locator("#example");
    await block.getByText("19:00", { exact: true }).tap();
    await expectFullyVisible(page);
    await page.locator("#main").getByRole("heading").first().tap();
    await expect(shown(page)).toHaveCount(0);
    await block.getByRole("button", { name: "Invite" }).tap();
    await page.waitForTimeout(400);
    await expect(shown(page)).toHaveCount(0);
  });
});
