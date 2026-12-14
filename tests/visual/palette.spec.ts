import { expect, test } from "@playwright/test";
import { openDocs } from "./docs";

test("results that load arrive around the highlight, not under it", async ({ page }) => {
  await openDocs(page, "components/command-palette");
  await page.getByRole("button", { name: "Search a server" }).click();
  const dialog = page.getByRole("dialog"), lit = dialog.locator('[role="option"][aria-selected="true"]');
  await page.keyboard.type("se");
  await expect(lit).toHaveText(/Settings: server/);
  await page.keyboard.press("ArrowUp");
  await expect(lit).toContainText("Search everything");
  await expect(dialog.getByRole("status")).toHaveText("Searching");
  const before = (await dialog.boundingBox())!;
  await expect(dialog.getByRole("option", { name: /Seiran/ })).toBeVisible();
  await expect(lit).toContainText("Search everything");
  await expect(lit).toBeInViewport();
  expect((await dialog.boundingBox())!.y).toBe(before.y);
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Last run: Search everything for “se”/)).toBeVisible();
});

test("a resting pointer doesn't take the highlight while the arrow keys scroll", async ({ page }) => {
  await openDocs(page, "components/command-palette");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog");
  const box = (await dialog.boundingBox())!;
  await page.mouse.move(box.x + 200, box.y + 200);
  await page.mouse.move(box.x + 200, box.y + 203);
  const lit = dialog.locator('[role="option"][aria-selected="true"]');
  const start = Number(await lit.getAttribute("data-index"));
  for (let i = 0; i < 14; i++) await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200);
  expect(Number(await lit.getAttribute("data-index"))).toBe(start + 14);
  await expect(lit).toBeInViewport();
});
