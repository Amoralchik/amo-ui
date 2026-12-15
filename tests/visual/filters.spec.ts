import { expect, test } from "@playwright/test";
import { openDocs } from "./docs";

// At 360px the pills take more lines, the page doesn't scroll sideways, and the keyboard still walks them in order.
test.describe("pills on a 360px phone", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`wrap and keep the arrow keys, ${dir}`, async ({ page }) => {
      const [next, prev] = dir === "rtl" ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
      const lines = async (selector: string) => {
        const tops = await page.locator(selector).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
        expect(tops.length, selector).toBeGreaterThan(4);
        return new Set(tops).size;
      };
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

      await openDocs(page, "components/segmented", { dir });
      expect(await lines(".amo-segmented--pills label")).toBeGreaterThan(1);
      expect(await fits()).toBe(true);
      const channels = page.getByRole("radiogroup", { name: "Channel" });
      await channels.getByRole("radio", { name: "All" }).focus();
      for (let i = 0; i < 5; i++) await page.keyboard.press(next!);
      await expect(channels.getByRole("radio", { name: "Voice" })).toBeChecked();

      await openDocs(page, "components/range-picker", { dir });
      expect(await lines(".amo-rangepills > button")).toBeGreaterThan(1);
      expect(await fits()).toBe(true);
      const range = page.getByRole("group", { name: "Date range" });
      await range.getByRole("button", { name: "Last 7 days" }).focus();
      await page.keyboard.press(prev!);
      await page.keyboard.press(prev!);
      await expect(range.getByRole("button", { name: "Custom" })).toBeFocused();
      await page.keyboard.press("Enter");
      const panel = (await page.getByRole("dialog").boundingBox())!;
      expect(panel.x).toBeGreaterThanOrEqual(0);
      expect(panel.x + panel.width).toBeLessThanOrEqual(360);
      await expect(page.getByText("1 to 90")).toBeInViewport({ ratio: 1 }); // the last line, not cut off
    });
  }
});

test("a custom range of days names its pill and gives focus back", async ({ page }) => {
  await openDocs(page, "components/range-picker");
  const range = page.getByRole("group", { name: "Date range" });
  await range.getByRole("button", { name: "Custom" }).click();
  const dialog = page.getByRole("dialog");
  const days = dialog.getByRole("textbox", { name: "Last days" });
  await days.fill("45");
  await days.press("Enter");
  await expect(dialog).toBeHidden();
  const pill = range.getByRole("button", { name: "Custom: Last 45 days" });
  await expect(pill).toBeFocused();
  await expect(pill).toHaveAttribute("aria-pressed", "true");
});
