import { expect, test, type Page } from "@playwright/test";
import { openDocs } from "./docs";

const bar = (page: Page) => page.getByRole("region", { name: "Save changes" });
const field = (page: Page, name: string) => page.locator("#example").getByRole("textbox", { name, exact: true });
/** Nothing of the field is under the bar, and it is on screen. */
const isClear = async (page: Page, name: string) => {
  const [a, b] = [(await field(page, name).boundingBox())!, (await bar(page).boundingBox())!];
  return a.y >= 0 && a.y + a.height <= b.y;
};

test("the demo: one section fails, the rest wait, then all are saved", async ({ page }) => {
  await openDocs(page, "components/unsaved-changes");
  await field(page, "Server name").fill("Day shift");
  await field(page, "Address").fill("http://example.com");
  await field(page, "Text").fill("Hi");
  await expect(bar(page)).toContainText("Changes in 3 sections");
  await expect(bar(page)).toBeInViewport({ ratio: 1 });
  await bar(page).getByRole("button", { name: "Save" }).click();
  await expect(bar(page).getByRole("alert")).toHaveText("Could not save: Webhook");
  await expect(bar(page)).toContainText("Changes in 2 sections");
  await expect(page.locator("#example .amo-field__error")).toContainText("the address has to start with https://");
  await field(page, "Address").fill("https://example.com");
  await bar(page).getByRole("button", { name: "Save" }).click();
  await expect(bar(page)).toHaveCount(0);
  await expect(page.locator(".amo-toast")).toContainText("Settings saved");
  await field(page, "Server name").fill("");
  await expect(bar(page)).toContainText("The server needs a name.");
});

for (const width of [1100, 390]) {
  test(`the bar never covers the focused field, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await openDocs(page, "components/unsaved-changes");
    // The field is at the very bottom of the screen when the first key brings the bar.
    await field(page, "Server name").evaluate((el) => { el.focus(); scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + 4); });
    await page.keyboard.type("!");
    await expect(bar(page)).toBeVisible();
    await expect.poll(() => isClear(page, "Server name")).toBe(true);
    for (const name of ["Address", "Text", "Message"]) {
      while (!(await field(page, name).evaluate((el) => el === document.activeElement))) await page.keyboard.press("Tab");
      expect(await isClear(page, name), name).toBe(true);
    }
  });
}

test("toasts stay above the bar", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 480 }); // the page goes on below, so the bar sticks to the bottom
  await openDocs(page, "components/unsaved-changes");
  await field(page, "Message").fill("News");
  await field(page, "Server name").fill("Day shift");
  await page.getByRole("button", { name: "Post" }).click();
  const toast = page.locator(".amo-toast");
  await expect(toast).toBeVisible();
  await field(page, "Server name").evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect.poll(async () => { const b = (await bar(page).boundingBox())!; return 480 - b.y - b.height; }).toBeLessThan(20);
  const [a, b] = [(await toast.boundingBox())!, (await bar(page).boundingBox())!];
  expect(a.y + a.height).toBeLessThanOrEqual(b.y);
});

test("closing the page asks only while something is unsaved", async ({ page }) => {
  await openDocs(page, "components/unsaved-changes");
  const asked: string[] = [];
  page.on("dialog", (d) => { asked.push(d.type()); void d.accept(); });
  await field(page, "Server name").click();
  await page.reload();
  expect(asked).toEqual([]);
  await field(page, "Server name").fill("Day shift");
  await page.reload();
  expect(asked).toEqual(["beforeunload"]);
});
