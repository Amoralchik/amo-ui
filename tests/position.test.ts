// place(): where it puts a floating element, and what it tells CSS. jsdom has no layout, so the
// element below sizes itself like .amo-pop would: its content, cut at 440px and at the room it is given.
import { afterEach, beforeEach, expect, test } from "vitest";
import { place } from "amo-ui";

const VIEW = { width: 1000, height: 800 };

function floating(content: { width: number; height: number }) {
  const el = document.createElement("div");
  document.body.append(el);
  const cut = (name: string, cap: number, own: number) => {
    const room = parseFloat(el.style.getPropertyValue(name));
    return Math.min(own, cap, Number.isNaN(room) ? Infinity : room);
  };
  Object.defineProperties(el, {
    offsetWidth: { get: () => cut("--amo-available-width", 380, content.width) },
    offsetHeight: { get: () => cut("--amo-available-height", 440, content.height) },
    clientHeight: { get: () => cut("--amo-available-height", 440, content.height) },
    scrollHeight: { get: () => content.height },
  });
  return el;
}

const box = (top: number, left = 100) => ({ top, left, width: 120, height: 32 });
const vars = (el: HTMLElement, ...names: string[]) => Object.fromEntries(names.map((n) => [n, el.style.getPropertyValue(`--amo-${n}`)]));

beforeEach(() => {
  Object.defineProperty(document.documentElement, "clientWidth", { configurable: true, value: VIEW.width });
  Object.defineProperty(document.documentElement, "clientHeight", { configurable: true, value: VIEW.height });
});
afterEach(() => { document.body.innerHTML = ""; });

test("tells CSS the room below, the anchor's size, where to grow from, and the align", () => {
  const el = floating({ width: 200, height: 150 });
  expect(place(box(100), el)).toBe("bottom");
  // 800 - (100 + 32) - 6 offset - 8 padding
  expect(vars(el, "available-height", "available-width", "anchor-width", "anchor-height", "transform-origin")).toEqual({
    "available-height": "654px", "available-width": "984px", "anchor-width": "120px", "anchor-height": "32px",
    "transform-origin": "60px 0",
  });
  expect(el.dataset).toMatchObject({ side: "bottom", align: "start" });
  expect(el.dataset.anchorHidden).toBeUndefined();
});

test("flips up when there is more room there, and grows from its bottom edge", () => {
  const el = floating({ width: 200, height: 300 });
  expect(place(box(650), el)).toBe("top");
  expect(vars(el, "available-height", "transform-origin")).toEqual({ "available-height": "636px", "transform-origin": "60px 100%" });
  expect(el.style.top).toBe(`${650 - 6 - 300}px`);
});

test("a tall menu with little room either way is cut to fit and stays off its trigger", () => {
  const el = floating({ width: 200, height: 2000 });
  const anchor = box(380);
  expect(place(anchor, el)).toBe("bottom"); // 374 below, 366 above
  expect(vars(el, "available-height")).toEqual({ "available-height": "374px" });
  expect(el.offsetHeight).toBe(374);
  expect(parseFloat(el.style.top)).toBe(anchor.top + anchor.height + 6);
  // Placing again, as on scroll, keeps the same side: the cut does not count as its height.
  expect(place(anchor, el)).toBe("bottom");
  expect(el.offsetHeight).toBe(374);
});

test("a menu cut by the last placement flips when the anchor moves down", () => {
  const el = floating({ width: 200, height: 2000 });
  place(box(380), el);
  expect(place(box(700), el)).toBe("top");
  expect(vars(el, "available-height")).toEqual({ "available-height": "686px" });
  expect(el.offsetHeight).toBe(440); // the 440px cap in CSS, now smaller than the room
  expect(el.style.top).toBe(`${700 - 6 - 440}px`);
});

test("beside the anchor, the room is across, and the origin faces it", () => {
  const el = floating({ width: 200, height: 100 });
  expect(place(box(300), el, { side: "end" })).toBe("right");
  expect(vars(el, "available-width", "available-height", "transform-origin")).toEqual({
    "available-width": `${1000 - 220 - 6 - 8}px`, "available-height": "784px", "transform-origin": "0 16px",
  });
});

test("marks an anchor that has scrolled out of view", () => {
  const el = floating({ width: 200, height: 100 });
  place(box(-80), el);
  expect(el.dataset.anchorHidden).toBe("");
  place(box(200), el);
  expect(el.dataset.anchorHidden).toBeUndefined();
});
