import { expect, test } from "@playwright/test";
import { openDocs } from "./docs";

for (const dir of ["ltr", "rtl"] as const) {
  test(`a drag follows the pointer and saves once, ${dir}`, async ({ page }) => {
    await openDocs(page, "components/color-picker", { dir });
    const field = page.getByRole("button", { name: "Role color" });
    await field.click();
    const dialog = page.getByRole("dialog");
    const area = dialog.getByRole("slider", { name: "Saturation and brightness" });
    const box = (await area.locator("..").boundingBox())!;
    const at = (x: number, y: number) => [box.x + box.width * (dir === "rtl" ? 1 - x : x), box.y + box.height * y] as const;
    await page.mouse.move(...at(0.2, 0.2));
    await page.mouse.down();
    await page.mouse.move(...at(0.5, 0.5), { steps: 4 });
    await expect(page.getByText("saved: #7d97ff")).toBeVisible();
    await expect(area).toHaveAttribute("aria-valuetext", "Saturation 50%, brightness 50%");
    const thumb = (await area.boundingBox())!;
    expect(Math.abs(thumb.x + thumb.width / 2 - at(0.5, 0)[0])).toBeLessThan(2);
    await page.mouse.move(...at(3, -2)); // far outside: the panel stays, the thumb stops at the corner
    await expect(area).toHaveAttribute("aria-valuetext", "Saturation 100%, brightness 100%");
    await page.mouse.up();
    await expect(page.getByText("saved: #0033ff")).toBeVisible();
    await expect(dialog).toBeVisible();
  });
}

test("on a phone, dragging a color doesn't scroll the page", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await openDocs(page, "components/color-picker");
  const area = page.locator("#main .amo-color-editor__area");
  await area.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  const box = (await area.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  const touch = (type: string, y?: number) => cdp.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: y === undefined ? [] : [{ x: box.x + 60, y: box.y + y }] });
  await touch("touchStart", 10);
  for (let y = 20; y <= 150; y += 10) await touch("touchMove", y);
  await touch("touchEnd");
  await expect(area.getByRole("slider")).toHaveAttribute("aria-valuetext", /brightness [5-9]%/);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await context.close();
});
