// The countdown is a CSS animation, so only a real browser can tell how long a toast stays.
import { expect, test, type Page } from "@playwright/test";
import { openDocs, visit } from "./docs";

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`a toast stays for its five seconds, motion: ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await openDocs(page, "components/toast");
    await page.getByRole("button", { name: "Plain", exact: true }).click();
    const item = page.locator(".amo-toast");
    await expect(item).toHaveText(/Copied invite link/);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(3000);
    await expect(item).toHaveCount(1);
    await expect(item).toHaveCount(0, { timeout: 4000 });
  });
}

test("a busy toast turns into the result", async ({ page }) => {
  await openDocs(page, "components/toast");
  await page.getByRole("button", { name: "Upload that fails" }).click();
  const item = page.locator(".amo-toast");
  await expect(item).toHaveClass(/amo-toast--busy/);
  await expect(item.and(page.getByRole("alert"))).toContainText("Upload failed");
  await expect(item).toHaveCount(1);
  await item.getByRole("button", { name: "Retry" }).click();
  await expect(item.filter({ hasText: "Uploading" })).toHaveCount(1);
  await expect(item.filter({ hasText: "Uploaded" })).toHaveCount(1);
  await expect(item).toHaveCount(1);
});

test.describe("with a modal dialog open", () => {
  /** The toasts stay while the docs go to the page with a dialog. */
  const openDemo = async (page: Page) => {
    await visit(page, "components/dialog");
    await page.locator("#example button").first().evaluate((b: HTMLElement) => b.click());
  };
  /** Milliseconds the countdown has run. */
  const ran = (page: Page) => page.locator(".amo-toast__timer").evaluate((el) => Number(el.getAnimations()[0]!.currentTime));
  const isOnTop = (page: Page) => page.locator(".amo-toast__close").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".amo-toast__close");
  });

  for (const moveBefore of [true, false]) {
    test(`toasts stay on top and keep their countdown, moveBefore: ${moveBefore}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      if (!moveBefore) await page.addInitScript(() => { delete (Element.prototype as { moveBefore?: unknown }).moveBefore; });
      await openDocs(page, "components/toast");
      await page.getByRole("button", { name: "Plain", exact: true }).click();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(1000);
      await openDemo(page);
      await expect(page.locator("dialog .amo-toast")).toHaveCount(1);
      await page.waitForTimeout(500);
      expect(await isOnTop(page)).toBe(true);
      expect(await ran(page)).toBeGreaterThan(1300);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.waitForTimeout(100);
      expect(await isOnTop(page)).toBe(true);
      expect(await ran(page)).toBeGreaterThan(1300);
    });
  }

  test("the buttons work by mouse and keyboard, and the dialog stays open", async ({ page }) => {
    await openDocs(page, "components/toast");
    await page.getByRole("button", { name: "Upload that fails" }).click();
    await openDemo(page);
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Retry" }).click();
    await expect(dialog.getByText("Uploaded")).toBeVisible();
    await expect(dialog.locator(".amo-toast")).toHaveCount(1);
    await dialog.getByRole("button", { name: "Save" }).focus();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Dismiss notification" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator(".amo-toast")).toHaveCount(0);
    await expect(dialog).toBeVisible();
  });

  test("toasts follow nested dialogs, and survive one that is torn out of the page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openDocs(page, "components/toast");
    await page.getByRole("button", { name: "Plain", exact: true }).click();
    await page.mouse.move(0, 0);
    await openDemo(page);
    await page.evaluate(() => {
      const around = document.createElement("div");
      around.id = "around";
      around.innerHTML = `<dialog id="inner" style="overflow: hidden; transform: scale(0.5)">Inner</dialog>`;
      document.body.prepend(around);
      document.querySelector<HTMLDialogElement>("#inner")!.showModal();
    });
    await expect(page.locator("#inner .amo-toast")).toHaveCount(1);
    await page.waitForTimeout(1000);
    expect(await isOnTop(page)).toBe(true); // not clipped or scaled with the dialog
    await page.evaluate(() => document.querySelector("#around")!.remove());
    await expect(page.locator(".amo-dialog .amo-toast")).toHaveCount(1);
    await page.waitForTimeout(100);
    expect(await isOnTop(page)).toBe(true);
    expect(await ran(page)).toBeGreaterThan(900);
  });
});
