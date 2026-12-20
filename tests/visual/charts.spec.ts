// What charts need a real browser for: mixed colors, measured text and tooltips.
import { expect, test, type Page } from "@playwright/test";
import { accentStyle, contrast } from "../../src/accent";
import { openDocs, visit } from "./docs";

// By the card's own title: the same words can also be in a table or tooltip of another card.
const card = (page: Page, title: string) =>
  page.locator("#main .amo-card").filter({ has: page.locator(".amo-card__title").getByText(title, { exact: true }) }).last();

// With reduced motion every element has a tiny transition, so a read right after a change returns the old color.
const still = (page: Page) => page.addStyleTag({ content: "* { transition: none !important; }" });

/** Computed colors as hex, whatever notation the browser reports them in. */
const hexes = (page: Page, selector: string, property: "color" | "backgroundColor") => page.locator(selector).evaluateAll((els, prop) => {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  return els.map((el) => {
    ctx.fillStyle = getComputedStyle(el)[prop];
    ctx.fillRect(0, 0, 1, 1);
    return `#${[...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  });
}, property);

const CUSTOM = ["#ffe600", "#000080", "#ff2f8e", "#777777"];
for (const theme of ["light", "dark"] as const) {
  test(`shares are readable on every step of the accent, ${theme}`, async ({ page }) => {
    await openDocs(page, "components/segmented-bar", { theme, accent: "acid" });
    await still(page);
    const main = page.locator("#main");
    for (const accent of ["acid", "signal", "cobalt", ...CUSTOM]) {
      if (accent.startsWith("#")) {
        await main.evaluate((el, vars) => { for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v); }, accentStyle(accent) as Record<string, string>);
      } else await main.evaluate((el, name) => el.setAttribute("data-accent", name), accent);
      const fills = await hexes(page, ".amo-segbar__step", "backgroundColor");
      const texts = await hexes(page, ".amo-segbar__step", "color");
      expect(fills.length).toBeGreaterThan(3);
      expect(new Set(fills).size).toBe(fills.length);
      fills.forEach((fill, i) => expect(contrast(texts[i]!, fill), `${accent}: ${texts[i]} on ${fill}`).toBeGreaterThanOrEqual(4.5));
    }
  });

  test(`the accent heatmap follows the nearest accent, ${theme}`, async ({ page }) => {
    await openDocs(page, "components/heatmap", { theme, accent: "cobalt" });
    await still(page);
    const top = ".amo-heatmap--accent .amo-heatmap__scale .amo-heat-5";
    const [before] = await hexes(page, top, "backgroundColor");
    await page.locator(".amo-heatmap--accent").evaluate((el) => el.parentElement!.setAttribute("data-accent", "signal"));
    const [after] = await hexes(page, top, "backgroundColor");
    expect(after).not.toBe(before);
    // A step up is further from the surface, in both themes.
    const steps = await hexes(page, ".amo-heatmap--accent .amo-heatmap__scale .amo-heatmap__cell", "backgroundColor");
    const surface = theme === "light" ? "#ffffff" : "#0d0d10";
    const ratios = steps.map((s) => contrast(s, surface));
    expect(ratios).toEqual([...ratios].sort((a, b) => a - b));
  });
}

test("on a phone, tooltips stay in the chart and dates don't touch", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openDocs(page, "components/line-chart", { theme: "light", accent: "acid" });
  for (const title of ["Time in voice", "Messages, week over week", "Activity", "Members"]) {
    if (title === "Members") await visit(page, "components/combo-chart");
    const plot = card(page, title).locator(".amo-chart__plot");
    await plot.focus();
    const frame = (await plot.boundingBox())!;
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press("ArrowRight");
      const tip = (await plot.locator(".amo-chart-tip").boundingBox())!;
      expect(tip.x, title).toBeGreaterThanOrEqual(frame.x - 1);
      expect(tip.x + tip.width, title).toBeLessThanOrEqual(frame.x + frame.width + 1);
    }
    const dates = await plot.locator(".amo-chart__tick").filter({ hasText: /^Dec/ }).evaluateAll((els) => els.map((el) => { const b = el.getBoundingClientRect(); return [b.left, b.right] as const; }));
    for (let i = 1; i < dates.length; i++) expect(dates[i]![0] - dates[i - 1]![1], title).toBeGreaterThanOrEqual(4);
  }
});

test("right to left, the minus stays in front of a number", async ({ page }) => {
  await openDocs(page, "components/combo-chart", { theme: "light", accent: "acid" });
  await page.evaluate(() => { document.documentElement.dir = "rtl"; });
  const members = card(page, "Members");
  await members.locator("summary").click();
  const plot = members.locator(".amo-chart__plot");
  await plot.focus();
  await page.keyboard.press("ArrowRight");
  for (const el of [plot.locator(".amo-chart-tip strong").nth(1), members.locator("td", { hasText: /^-/ }).first()]) {
    const [minus, digit] = await el.evaluate((node) => {
      const text = document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode()!;
      return [0, 1].map((i) => { const r = document.createRange(); r.setStart(text, i); r.setEnd(text, i + 1); return r.getBoundingClientRect().left; });
    });
    expect(minus).toBeLessThan(digit!);
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`small charts are read where the pointer is, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await openDocs(page, "components/sparkline", { theme: "light", accent: "acid" });
    await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
    const tip = page.locator(".amo-chart-tip--floating");

    const spark = page.locator(".amo-sparkline--read").first();
    await spark.scrollIntoViewIfNeeded();
    const line = (await spark.boundingBox())!;
    for (const [at, day] of [[0.01, "Dec 1"], [0.99, "Dec 14"]] as const) {
      await page.mouse.move(line.x + line.width * at, line.y + line.height / 2);
      await expect(tip).toContainText(day);
      const b = (await tip.boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(390);
    }

    await page.mouse.move(0, 0);
    await spark.focus();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("ArrowRight");
      const dot = (await spark.locator(".amo-sparkline__dot").boundingBox())!, b = (await tip.boundingBox())!;
      expect(dot.y - b.y - b.height, `gap above point ${i + 1}`).toBeCloseTo(10, -0.5);
    }
    await spark.blur();

    await visit(page, "components/segmented-bar");
    // Parts run with the text: the first is on the right in Arabic, and the arrow keys follow.
    const bar = card(page, "Top channels").locator(".amo-segbar__plot");
    await bar.scrollIntoViewIfNeeded();
    const whole = (await bar.boundingBox())!;
    await page.mouse.move(whole.x + (dir === "ltr" ? 10 : whole.width - 10), whole.y + whole.height / 2);
    await expect(tip).toContainText("#general");
    await expect(card(page, "Top channels").locator("li.is-active")).toContainText("#general");
    await page.mouse.move(0, 0);
    await expect(tip).toHaveCount(0);
    await bar.focus();
    const forward = dir === "ltr" ? "ArrowRight" : "ArrowLeft";
    await page.keyboard.press(forward);
    await page.keyboard.press(forward);
    await expect(tip).toContainText("#memes");
    const part = (await bar.locator(".is-active").boundingBox())!, b = (await tip.boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(part.y);
  });
}

test("a donut's tooltip points at the part and leaves the total free", async ({ page }) => {
  await openDocs(page, "components/donut-chart", { theme: "light", accent: "acid" });
  const ring = page.locator(".amo-donut__ring").first();
  await ring.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await ring.focus();
  const tip = page.locator(".amo-chart-tip--floating");
  const total = (await ring.locator(".amo-donut__center strong").boundingBox())!;
  const parts = await ring.locator(".amo-donut__part").count();
  expect(parts).toBeGreaterThan(3);
  for (let i = 0; i < parts; i++) {
    await page.keyboard.press("ArrowRight");
    const b = (await tip.boundingBox())!, mark = (await ring.locator(".amo-donut__mark").boundingBox())!;
    const gap = b.y > mark.y ? b.y - mark.y : mark.y - b.y - b.height;
    expect(Math.abs(gap - 10), `distance to part ${i + 1}`).toBeLessThanOrEqual(1);
    expect(Math.abs(b.x + b.width / 2 - mark.x), `part ${i + 1}`).toBeLessThanOrEqual(1);
    const apart = b.x >= total.x + total.width || b.x + b.width <= total.x || b.y >= total.y + total.height || b.y + b.height <= total.y;
    expect(apart, `part ${i + 1}`).toBe(true);
  }
});
