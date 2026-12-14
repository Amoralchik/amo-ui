// Corner brackets sit outside their box, where a scrolling parent could cut them off.
import { expect, test } from "@playwright/test";
import { openDocs } from "./docs";

for (const dir of ["ltr", "rtl"] as const) {
  test(`brackets stay whole around a table that scrolls sideways, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openDocs(page, "foundations/marks", { dir });
    const frame = page.locator("#marks .amo-table-wrap").first();
    const scroller = frame.locator(".amo-table-scroll");
    await frame.scrollIntoViewIfNeeded();
    expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth + 100)).toBe(true);
    const box = (await frame.boundingBox())!;
    // The strips of page above and beside the frame, where only brackets are drawn.
    const strips = [
      { x: box.x - 6, y: box.y - 6, width: box.width + 12, height: 5 },
      { x: box.x - 6, y: box.y - 6, width: 5, height: box.height + 12 },
      { x: box.x + box.width + 1, y: box.y - 6, width: 5, height: box.height + 12 },
    ];
    const shoot = () => Promise.all(strips.map((clip) => page.screenshot({ clip }).then((b) => b.toString("base64"))));
    const before = await shoot();
    await scroller.evaluate((el, sign) => { el.scrollLeft = 200 * sign; }, dir === "rtl" ? -1 : 1);
    expect(await scroller.evaluate((el) => Math.abs(el.scrollLeft))).toBe(200);
    expect(await shoot()).toEqual(before);
    await frame.evaluate((el) => el.classList.replace("amo-brackets", "amo-brackets-none"));
    const without = await shoot();
    before.forEach((strip, i) => expect(strip).not.toBe(without[i]));
  });
}

test("a skin brackets the outer frames only", async ({ page }) => {
  await openDocs(page, "components/panel");
  const arm = (selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el, "::before").backgroundSize.split(" ")[0]);
  expect(await arm("#example .amo-panel")).toBe("0px");
  await page.evaluate(() => document.documentElement.style.setProperty("--amo-bracket-size", "14px"));
  expect(await arm("#example .amo-panel")).toBe("14px");
  await page.locator("#example .amo-panel__body").first().evaluate((el) => { el.innerHTML = '<div class="amo-panel" id="nested"></div>'; });
  expect(await arm("#nested")).toBe("0px");
});
