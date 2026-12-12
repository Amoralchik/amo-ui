// A subtree with its own color-scheme must get its own colors. A CSS minifier that rewrites
// light-dark() for older browsers breaks exactly this, and only in built pages.
import { expect, test, type Page } from "@playwright/test";
import { openDocs } from "./docs";

/** Background and text color of a probe inside a scope, with and without a skin on <html>. */
const colors = (page: Page, scope: Record<string, string>, skin = "") => page.evaluate(([attrs, name]) => {
  document.documentElement.dataset.amoSkin = name;
  const outer = document.createElement("div");
  for (const [key, value] of Object.entries(attrs)) outer.setAttribute(key, value);
  const probe = outer.appendChild(document.createElement("div"));
  probe.style.cssText = "background: var(--amo-paper); color: var(--amo-ink)";
  document.body.append(outer);
  const { backgroundColor, color } = getComputedStyle(probe);
  outer.remove();
  return [backgroundColor, color];
}, [scope, skin] as const);

for (const skin of ["", "workspace"]) {
  test(`nested light and dark scopes${skin && ` in ${skin}`}`, async ({ page }) => {
    await openDocs(page, "", { theme: "light" });
    const light = await colors(page, {}, skin);
    const dark = await colors(page, { "data-theme": "dark" }, skin);
    expect(dark).not.toEqual(light);
    expect(await colors(page, { class: "amo-inverse" }, skin)).toEqual(dark);

    await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    expect(await colors(page, {}, skin)).toEqual(dark);
    expect(await colors(page, { "data-theme": "light" }, skin)).toEqual(light);
  });
}
