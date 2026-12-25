// Heights as the browser lays them out: content or padding can push a control past its token.
import { expect, test, type Page } from "@playwright/test";
import { openDocs, visit } from "./docs";
import { PAGE_GROUPS } from "./pages";

/** Height of the first match inside the `density` half of the demo on the Skins page. */
const height = (page: Page, density: string, selector: string) => page
  .locator(`#density [data-density="${density}"] ${selector}`).first()
  .evaluate((el) => Math.round(el.getBoundingClientRect().height));

const SIZES = {
  ".amo-btn--xs": [28, 24], ".amo-btn--sm": [36, 32], ".amo-btn:not([class*='amo-btn--'])": [48, 36], ".amo-btn--lg": [60, 40],
  ".amo-icon-btn": [48, 36], ".amo-icon-btn.amo-btn--xs": [28, 24], ".amo-input": [48, 36], ".amo-select > select": [48, 36],
} as const;

test("controls have the documented heights", async ({ page }) => {
  await openDocs(page, "skins");
  for (const [selector, [comfortable, compact]] of Object.entries(SIZES)) {
    expect([selector, await height(page, "comfortable", selector), await height(page, "compact", selector)]).toEqual([selector, comfortable, compact]);
  }
});

test("the two header rows of the shell line up", async ({ page }) => {
  for (const density of ["comfortable", "compact"] as const) {
    await openDocs(page, "components/app-shell");
    await page.evaluate((d) => { document.documentElement.dataset.density = d; }, density);
    const bottoms = await page.locator("#example :is(.amo-sidebar__header, .amo-shell__header)").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().bottom)));
    expect(bottoms).toHaveLength(2);
    expect(bottoms[0]).toBe(bottoms[1]);
  }
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("comfortable keeps its sizes", async ({ page }) => {
    await openDocs(page, "skins");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const [selector, [comfortable]] of Object.entries(SIZES)) expect(await height(page, "comfortable", selector)).toBe(comfortable);
  });

  const targets = (page: Page) => page.evaluate(() => {
    // Inline links, rows that open on a tap and slider tracks follow their text or their own drawing.
    const controls = document.querySelectorAll<HTMLElement>(`#main :is(
      .amo-btn, .amo-input, .amo-select > select, .amo-select-trigger, .amo-check, .amo-radio, .amo-switch, .amo-range,
      .amo-segmented > label, .amo-toggle, .amo-tab, .amo-page, .amo-navlink, .amo-sidebar__link, .amo-menubar__trigger,
      .amo-navmenu__trigger, .amo-calendar__nav, .amo-listbox__option, .amo-menu__item):not([data-density="comfortable"] *)`);
    return [...controls].flatMap((el) => {
      const { width, height } = el.getBoundingClientRect();
      const problems = width && height < 43.5 ? [`${el.className || el.tagName} is ${Math.round(height)}px tall`] : [];
      const font = parseFloat(getComputedStyle(el).fontSize);
      if (width && el.matches(":is(.amo-input, .amo-select > select)") && font < 16) problems.push(`${el.className || el.tagName} has ${font}px text`);
      return problems;
    });
  });
  for (const { name, slugs } of PAGE_GROUPS.filter((g) => g.name !== "site")) {
    test(`compact targets on the ${name} pages`, async ({ page }) => {
      await openDocs(page, slugs[0]!, { density: "compact" });
      for (const slug of slugs) {
        await visit(page, slug);
        expect.soft([...new Set(await targets(page))], slug).toEqual([]);
      }
    });
  }
});
