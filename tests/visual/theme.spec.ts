// A reload must not flash: what the inline script paints is what the app ends up with.
import { expect, test, type Page } from "@playwright/test";
import { accentStyle } from "../../src/accent";
import { openDocs } from "./docs";

const look = (page: Page) => page.evaluate(() => {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.setProperty("transition", "none", "important");
  const read = (name: string) => { probe.style.color = `var(--amo-${name})`; return getComputedStyle(probe).color; };
  const out = { page: getComputedStyle(document.body).backgroundColor, accent: read("accent"), others: ["on-accent", "accent-text", "focus", "chart-accent"].map(read) };
  probe.remove();
  return { ...out, meta: document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content };
});
const PAGE = { light: "rgb(255, 255, 255)", dark: "rgb(13, 13, 16)" };
const ACCENT = { cobalt: "rgb(26, 60, 255)", custom: "rgb(255, 47, 142)" };
const choice = (theme: string, accent: string) => JSON.stringify({ v: 1, theme, accent, custom: "#ff2f8e", vars: accentStyle("#ff2f8e") });

for (const theme of ["light", "dark"] as const) {
  for (const accent of ["cobalt", "custom"] as const) {
    test(`no flash on reload: ${theme}, ${accent}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme === "light" ? "dark" : "light" }); // the system says the opposite
      await openDocs(page, "");
      await page.addInitScript((saved) => localStorage.setItem("amo-docs-theme", saved), choice(theme, accent));

      // The app's own code never arrives: this is the page before React.
      const app = /assets\/.*\.js/;
      await page.route(app, (route) => route.abort());
      await page.reload();
      const first = await look(page);
      expect(first.page).toBe(PAGE[theme]);
      expect(first.accent).toBe(ACCENT[accent]);

      await page.unroute(app);
      // Every state the attributes go through while the app starts.
      await page.addInitScript(() => {
        const seen = ((window as unknown as { seen: string[] }).seen = []) as string[];
        new MutationObserver(() => {
          const { theme, accent } = document.documentElement.dataset;
          seen.push(`${theme} ${accent} ${document.documentElement.style.getPropertyValue("--amo-accent")}`);
        }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-theme", "data-accent", "style"] });
      });
      await page.reload();
      await expect(page.locator("#main h1").first()).toBeVisible();
      expect(await look(page)).toEqual(first);
      const html = await page.evaluate(() => [...new Set((window as unknown as { seen: string[] }).seen)]);
      expect(html).toHaveLength(1);
    });
  }
}

test("a choice cross-fades in, is saved, and custom comes back", async ({ page }) => {
  await openDocs(page, "foundations/theme-state");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const picker = page.locator("#theme-state");
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((update: () => void) => { document.body.dataset.fades = String(Number(document.body.dataset.fades ?? 0) + 1); return start(update); }) as typeof start;
  });
  await picker.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const custom = picker.getByRole("button", { name: "Custom color" });
  await custom.click();
  await page.getByRole("textbox", { name: "Hex" }).fill("#7d2fff");
  await expect(page.locator("html")).toHaveAttribute("data-accent", "custom");
  await expect(page.locator("body")).toHaveAttribute("data-fades", "1"); // the color didn't fade
  const signal = picker.getByRole("button", { name: "Signal orange" });
  await signal.click();
  await expect(page.locator("html")).toHaveAttribute("data-accent", "signal");
  await expect(signal).toHaveAttribute("aria-pressed", "true");
  await custom.click();
  await expect(page.locator("html")).toHaveAttribute("data-accent", "custom");
  await expect(page.locator("body")).toHaveAttribute("data-fades", "3");
  expect((await look(page)).accent).toBe("rgb(125, 47, 255)");
  expect((await look(page)).meta).toBe("#0d0d10");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("amo-docs-theme")!))).toMatchObject({ theme: "dark", accent: "custom", custom: "#7d2fff" });
});
