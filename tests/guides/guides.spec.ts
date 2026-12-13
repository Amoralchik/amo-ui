import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

const ORIGIN = "http://guides.test";
const PAPER = { light: "rgb(255, 255, 255)", dark: "rgb(13, 13, 16)" };

/** `open(name)` shows a built guide. Any error in the console fails the test, hydration included. */
const test = base.extend<{ open: (name: string, path?: string) => Promise<void> }>({
  open: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    await use(async (name, start = "/") => {
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        const file = join("guides-dist", name, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
        const path = existsSync(`${file}.html`) ? `${file}.html` : file; // Next.js: /settings
        if (url.origin !== ORIGIN) return route.abort();
        if (url.pathname === "/favicon.ico") return route.fulfill({ body: "" });
        return existsSync(path) ? route.fulfill({ path }) : route.fulfill({ status: 404 });
      });
      await page.goto(`${ORIGIN}${start}`);
    });
    expect(errors).toEqual([]);
  },
});

const css = (at: Locator, property: string) => at.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);
const background = (page: Page) => css(page.locator("body"), "background-color");

test("vite-tailwind", async ({ page, open }) => {
  await open("vite-tailwind");
  const button = page.getByRole("button", { name: "Deploy" });
  expect(await css(button, "padding-left")).toBe("8px"); // px-2 beats the component
  expect(await css(button, "border-top-width")).toBe("2px"); // the component beats Tailwind's reset
  expect(await css(page.getByRole("heading"), "font-family")).toContain("Archivo");
  expect(await background(page)).toBe(PAPER.light);

  const panel = page.locator(".amo-inverse");
  expect(await css(panel, "background-color")).toBe(PAPER.dark); // light-dark() survived the build
  expect(await css(panel.getByText("New"), "background-color")).toBe("rgb(255, 90, 31)"); // the nested accent
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await background(page)).toBe(PAPER.dark);
});

test("own-tokens", async ({ page, open }) => {
  await page.emulateMedia({ colorScheme: "dark" }); // the class decides, not the system
  await open("own-tokens");
  const button = page.getByRole("button", { name: "Deploy" });
  expect(await background(page)).toBe("rgb(250, 250, 247)");
  expect(await css(button, "background-color")).toBe("rgb(91, 61, 245)");
  expect(await css(page.locator("html"), "color-scheme")).toBe("light");
  const panel = page.locator(".amo-inverse"); // a dark area on the light page
  expect(await css(panel, "background-color")).toBe("rgb(20, 19, 15)");
  expect(await css(panel, "color")).toBe("rgb(242, 239, 232)");
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  expect(await background(page)).toBe("rgb(20, 19, 15)");
  await expect.poll(() => css(button, "background-color")).toBe("rgb(165, 148, 255)");

  // Further down, and a token that isn't mapped: it follows color-scheme.
  await page.evaluate(() => {
    document.documentElement.classList.remove("dark");
    document.body.insertAdjacentHTML("beforeend", `<div class="dark"><p id="mapped" class="bg-paper">a</p><p id="own" style="color: var(--amo-fault)">b</p></div>`);
  });
  expect(await css(page.locator("#mapped"), "background-color")).toBe("rgb(20, 19, 15)");
  expect(await css(page.locator("#own"), "color")).toBe("rgb(255, 107, 94)");
});

test("nextjs", async ({ page, open }) => {
  await open("nextjs");
  expect(await css(page.locator(".amo-inverse"), "background-color")).toBe(PAPER.dark);
  await page.getByRole("button", { name: "Deploy" }).click();
  await expect(page.locator(".amo-toast")).toContainText("Deployed");
  await page.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  // After a reload the script in <head> sets the theme before <body> exists.
  await page.addInitScript(() => {
    new MutationObserver((_, o) => {
      if (!document.body) return;
      o.disconnect();
      Object.assign(window, { themeAtBody: document.documentElement.dataset.theme });
    }).observe(document, { childList: true, subtree: true });
  });
  await page.reload();
  expect(await page.evaluate(() => (window as unknown as { themeAtBody: string }).themeAtBody)).toBe("dark");
  await expect.poll(() => background(page)).toBe(PAPER.dark);
});

test("plain-html", async ({ page, open }) => {
  await open("plain-html");
  expect(await css(page.getByRole("button", { name: "Subscribe" }), "background-color")).toBe("rgb(255, 90, 31)");
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(page.getByRole("dialog", { name: "Check your inbox" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator("#menu").getByRole("link", { name: "Docs" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("react-18", async ({ page, open }) => {
  await open("react-18");
  expect(await css(page.getByRole("button", { name: "Deploy" }), "background-color")).toBe("rgb(200, 236, 44)");
  expect(await css(page.getByLabel("Name"), "border-top-width")).toBe("1px");
});

test("fonts", async ({ page, open }) => {
  const thirdParty: string[] = [];
  page.on("request", (r) => { if (!r.url().startsWith(ORIGIN) && !r.url().startsWith("data:")) thirdParty.push(r.url()); });
  await open("fonts");
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replaceAll('"', "")));
  expect(loaded).toContain("Archivo Variable");
  expect(loaded).toContain("JetBrains Mono Variable");
  const width = (wdth: number) => page.evaluate((w) => {
    const el = Object.assign(document.createElement("span"), { textContent: "Condensed heading" });
    el.style.cssText = `position: absolute; font: 40px var(--amo-font-display); font-variation-settings: "wdth" ${w}`;
    document.body.append(el);
    return el.getBoundingClientRect().width;
  }, wdth);
  expect(await width(62)).toBeLessThan((await width(125)) * 0.8); // the width axis is there
  expect(thirdParty).toEqual([]);
});

for (const [router, dist, start, link] of [
  ["React Router", "unsaved-changes", "/", "About"],
  ["Next.js", "unsaved-changes/nextjs", "/settings", "Deploys"],
] as const) {
  test(`unsaved-changes, ${router}`, async ({ page, open }) => {
    await open(dist, start);
    const name = page.getByLabel("Server name");
    await name.fill("Day shift");
    await page.getByRole("link", { name: link }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Stay" }).click();
    await expect(name).toHaveValue("Day shift");
    await page.getByRole("link", { name: link }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click();
    await expect(page.getByRole("heading", { name: link })).toBeVisible();
    await expect(name).toHaveCount(0);

    await open(dist, start); // saved: nothing to ask
    await name.fill("Day shift");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("region", { name: "Save changes" })).toHaveCount(0);
    await page.getByRole("link", { name: link }).click();
    await expect(page.getByRole("heading", { name: link })).toBeVisible();
  });
}
