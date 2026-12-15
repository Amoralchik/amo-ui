import { expect, test, type Page } from "@playwright/test";
import { openDocs } from "./docs";

const frame = (page: Page) => page.locator(".d-shell-frame");
const side = (page: Page) => frame(page).locator(".amo-shell__side");

/** The widths the sidebar had in every frame since the page was opened. */
const watchWidths = (page: Page) => page.addInitScript(() => {
  const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
  const look = () => {
    const el = document.querySelector(".d-shell-frame .amo-shell__side");
    if (el) seen.push(`${Math.round(el.getBoundingClientRect().width)} ${[...document.querySelectorAll<HTMLDetailsElement>(".d-shell-frame details")].filter((d) => d.open).map((d) => d.dataset.group)}`);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
});
const widths = async (page: Page) => [...new Set(await page.evaluate(() => (window as unknown as { seen: string[] }).seen))];

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("a reload brings back the rail and the groups without a jump", async ({ page }) => {
    await watchWidths(page);
    await openDocs(page, "components/app-shell");
    await frame(page).getByText("Insights").click();
    await frame(page).getByText("Server", { exact: true }).click();
    await page.reload();
    await expect(side(page)).toBeVisible();
    await page.waitForTimeout(400);
    expect(await widths(page)).toEqual(["248 manage,server"]);

    await page.keyboard.press("Control+b");
    await expect.poll(async () => (await side(page).boundingBox())!.width).toBe(60);
    expect((await widths(page)).length, "folding is animated").toBeGreaterThan(3);
    await page.reload();
    await expect(side(page)).toBeVisible();
    await page.waitForTimeout(400);
    expect(await widths(page)).toEqual(["60 "]);
  });
});

for (const density of ["comfortable", "compact"] as const) {
  test(`the folded rail fits without scrolling, ${density}`, async ({ page }) => {
    await openDocs(page, "components/app-shell", { density });
    await page.keyboard.press("Control+b");
    const nav = side(page).locator(".amo-sidebar__nav");
    await expect(nav.locator("a")).toHaveCount(6);
    expect(await nav.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
    await nav.getByRole("button", { name: "More" }).click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem")).toHaveCount(16);
    const box = (await menu.boundingBox())!, rail = (await side(page).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(rail.x + rail.width - 8);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await menu.getByRole("menuitem", { name: "Audit log" }).click();
    await expect(nav.locator("a")).toHaveCount(7); // the page you are on comes out of the menu
  });
}

test("the widths are the app's to set, folded too", async ({ page }) => {
  await openDocs(page, "components/app-shell");
  await frame(page).evaluate((el) => { el.style.setProperty("--shell-side", "300px"); el.style.setProperty("--shell-rail", "72px"); });
  const width = async () => (await side(page).boundingBox())!.width;
  await expect.poll(width).toBe(300);
  await page.keyboard.press("Control+b");
  await expect.poll(width).toBe(72);
});

test("chords move between pages, and Esc or typing is not in their way", async ({ page }) => {
  await openDocs(page, "components/app-shell");
  const title = frame(page).locator(".amo-page-header__title");
  await page.keyboard.type("g4");
  await expect(title).toHaveText("Members");
  await page.keyboard.press("Control+b");
  await side(page).getByRole("button", { name: "More" }).click();
  await page.keyboard.type("g1");
  await expect(title).toHaveText("Members");
});
