import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { COMPONENTS } from "../../docs/src/components";

const ORIGIN = "http://docs.test";
const font = (pkg: string, file: string) => join("node_modules/@fontsource-variable", pkg, "files", file);
const FONTS: Record<string, string> = {
  "archivo.woff2": font("archivo", "archivo-latin-standard-normal.woff2"),
  "mono.woff2": font("jetbrains-mono", "jetbrains-mono-latin-wght-normal.woff2"),
};
// Stands in for Google Fonts, so a change or an outage there can't fail a test.
const FONT_CSS = `
@font-face { font-family: Archivo; font-weight: 100 900; font-stretch: 62% 125%; src: url(${ORIGIN}/archivo.woff2); }
@font-face { font-family: "JetBrains Mono"; font-weight: 100 800; src: url(${ORIGIN}/mono.woff2); }`;

export interface Look { theme?: "light" | "dark"; accent?: "acid" | "signal" | "cobalt"; dir?: "ltr" | "rtl"; density?: "comfortable" | "compact" }

/** Go to another page in an open tab, without loading the docs again. */
export async function visit(page: Page, slug: string) {
  await page.evaluate((to) => { location.hash = `#/${to}`; }, slug);
  const name = COMPONENTS.find((c) => slug === `components/${c.slug}`)?.name;
  const title = page.locator("#main h1").first();
  if (name) await expect(title).toHaveText(name);
  else await expect(title).toBeVisible();
}

/** Open a page of the built docs (docs-dist/), served from disk. */
export async function openDocs(page: Page, slug: string, { theme = "light", accent = "acid", dir = "ltr", density = "comfortable" }: Look = {}) {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.host === "fonts.googleapis.com") return route.fulfill({ contentType: "text/css", body: FONT_CSS });
    if (url.origin !== ORIGIN) return route.abort();
    const name = url.pathname.slice(1) || "index.html";
    const path = FONTS[name] ?? join("docs-dist", name);
    return existsSync(path) ? route.fulfill({ path, headers: { "access-control-allow-origin": "*" } }) : route.fulfill({ status: 404 });
  });
  await page.addInitScript(([look, choice]) => {
    localStorage.setItem("amo-docs", JSON.stringify(look));
    localStorage.setItem("amo-docs-theme", JSON.stringify(choice));
  }, [{ dir, density }, { v: 1, theme, accent }] as const);
  await page.goto(`${ORIGIN}/#/${slug}`);
  await expect(page.locator("#main h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("16px Archivo") && document.fonts.check('16px "JetBrains Mono"'))).toBe(true);
}
