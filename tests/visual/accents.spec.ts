// Chart colors are derived from the accent. They must follow the nearest one, not the page's.
import { expect, test, type Page } from "@playwright/test";
import { accentStyle } from "../../src/accent";
import { openDocs } from "./docs";

interface Scope { attrs?: Record<string, string>; vars?: Record<string, string>; inside?: string }

/** Colors a chart would use inside a scope, as the browser resolves them. */
const colors = (page: Page, { attrs = {}, vars = {}, inside = "" }: Scope) => page.evaluate(([attributes, properties, outerClass]) => {
  const outer = document.body.appendChild(document.createElement("div"));
  outer.className = outerClass;
  const scope = outer.appendChild(document.createElement("div"));
  for (const [key, value] of Object.entries(attributes)) scope.setAttribute(key, value);
  for (const [key, value] of Object.entries(properties)) scope.style.setProperty(key, value);
  const probe = scope.appendChild(document.createElement("i"));
  // With reduced motion every element has a tiny transition, so each read would return the first color.
  probe.style.setProperty("transition", "none", "important");
  const read = (token: string) => { probe.style.color = `var(--amo-${token})`; return getComputedStyle(probe).color; };
  const out = Object.fromEntries(["accent", "accent-text", "on-accent", "ink", "paper", "chart-accent", "on-chart-accent", "chart-ink", "on-chart-ink"].map((t) => [t, read(t)]));
  outer.remove();
  return out;
}, [attrs, vars, inside] as const);

for (const theme of ["light", "dark"] as const) {
  test(`charts follow a nested accent, ${theme}`, async ({ page }) => {
    await openDocs(page, "", { theme, accent: "acid" });
    const root = await colors(page, {});
    const scopes: Record<string, Scope> = {
      preset: { attrs: { "data-accent": "signal" } },
      "preset in a dark panel": { attrs: { "data-accent": "cobalt" }, inside: "amo-inverse" },
      "accentStyle() alone": { vars: accentStyle("#ff2f8e") as Record<string, string> },
    };
    for (const [name, scope] of Object.entries(scopes)) {
      const c = await colors(page, scope);
      const dark = theme === "dark" || scope.inside === "amo-inverse";
      expect(c.accent, name).not.toBe(root.accent);
      expect(c["chart-accent"], name).toBe(dark ? c.accent : c["accent-text"]);
    }

    const block = await colors(page, { attrs: { class: "amo-accent-block" } });
    expect(block["chart-ink"]).toBe(block["on-accent"]);
    expect(block["chart-accent"]).toBe(block["on-accent"]);
    expect([block["on-chart-ink"], block["on-chart-accent"]]).toEqual([block.accent, block.accent]);
  });
}
