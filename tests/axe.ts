import axe from "axe-core";
import { expect } from "vitest";

/**
 * Fail on any axe violation inside `el`. Contrast needs a real browser (tests/visual covers it), and the
 * landmark rules judge whole pages, not parts.
 */
export async function expectAccessible(el: Element = document.body) {
  const { violations } = await axe.run(el, {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  const found = violations.map((v) => `${v.id}: ${v.help}\n${v.nodes.map((n) => `    ${n.html.slice(0, 200)}`).join("\n")}`);
  expect(found).toEqual([]);
}
