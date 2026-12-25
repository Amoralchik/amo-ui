import { expect, test, type Page } from "@playwright/test";
import { openDocs, type Look } from "./docs";

const open = async (page: Page, button: string, look?: Look) => {
  await openDocs(page, "components/search-list", look);
  await page.getByRole("button", { name: button, exact: true }).first().click();
  return { panel: page.locator(".amo-pop:popover-open"), field: page.getByRole("combobox"), list: page.getByRole("listbox"), lit: page.locator("[data-active]") };
};

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: the list scrolls under the field, and the panel keeps its width`, async ({ page }) => {
    const { panel, field, list, lit } = await open(page, "Europe/Berlin", { dir });
    await expect(field).toBeFocused();
    await expect(lit).toHaveText("✓Europe/Berlin");
    await expect(lit).toBeInViewport({ ratio: 1 });
    expect(await page.getByRole("option").count()).toBeGreaterThan(400);
    const before = (await panel.boundingBox())!;
    const fieldTop = async () => (await field.boundingBox())!.y - (await panel.boundingBox())!.y;
    const at = await fieldTop();
    expect((await field.boundingBox())!.width).toBeCloseTo(before.width - 4, 0); // the panel's border
    // Only the list scrolls.
    expect(await panel.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
    expect(await list.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(1000);
    for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowDown");
    await expect(lit).toBeInViewport({ ratio: 1 });
    expect(await fieldTop()).toBe(at);
    await page.keyboard.type("tokyo");
    await expect(lit).toHaveText(/Tokyo/);
    expect((await panel.boundingBox())!.width).toBe(before.width);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Asia/Tokyo" })).toBeFocused();
  });
}

test("above its button, the panel and the field stay put while you type", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await openDocs(page, "components/search-list");
  const button = page.getByRole("button", { name: "Europe/Berlin", exact: true }).first();
  await button.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + 60));
  await button.click();
  const panel = page.locator(".amo-pop:popover-open");
  const field = page.getByRole("combobox");
  await expect(panel).toHaveAttribute("data-side", "top");
  await page.mouse.move(5, 5); // the button lifts while hovered, and the panel follows it
  const bottom = async () => { const b = (await field.boundingBox())!; return Math.round(b.y + b.height); };
  await expect.poll(async () => (await bottom()) > (await button.boundingBox())!.y - 20).toBe(true);
  await page.waitForTimeout(300);
  const at = await bottom();
  await page.keyboard.type("tokyo");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.waitForTimeout(100);
  await expect(panel).toHaveAttribute("data-side", "top");
  expect(Math.abs((await bottom()) - at)).toBeLessThanOrEqual(1);
});

test("the list is no tab stop, and Retry is one", async ({ page }) => {
  const { field, panel } = await open(page, "Add member");
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.keyboard.press("Tab");
  expect(await panel.evaluate((el) => el.contains(document.activeElement))).toBe(false);
  await field.fill("offline");
  const retry = page.getByRole("button", { name: "Retry" });
  await expect(retry).toBeVisible();
  await field.press("Tab");
  await expect(retry).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Loading" })).toBeVisible();
  await expect(field).toBeFocused();
});

test("Esc in a Dialog closes only the panel", async ({ page }) => {
  const { field } = await open(page, "Add member");
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    // The same page inside a modal, as an app would have it.
    const modal = document.createElement("dialog");
    const main = document.querySelector("#root")!;
    main.replaceWith(modal);
    modal.append(main);
    modal.showModal();
  });
  await page.getByRole("button", { name: "Add member", exact: true }).first().click();
  await expect(field).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(field).toHaveCount(0);
  expect(await page.locator("dialog").first().evaluate((el: HTMLDialogElement) => el.open)).toBe(true);
  await expect(page.getByRole("button", { name: "Add member", exact: true }).first()).toBeFocused();
});

test("forced colors show the highlight", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const { lit } = await open(page, "Europe/Berlin");
  expect(await lit.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("compact rows are 44px, and the field doesn't zoom", async ({ page }) => {
    const { panel, field } = await open(page, "Europe/Berlin", { density: "compact" });
    expect(Math.min(...await page.getByRole("option").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height)))).toBeGreaterThanOrEqual(44);
    expect((await field.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await field.evaluate((el) => getComputedStyle(el).fontSize)).toBe("16px");
    const { x, width } = (await panel.boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(390);
  });
});
