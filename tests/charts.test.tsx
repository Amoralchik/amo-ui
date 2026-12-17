import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import {
  ArcGauge, BarChart, ComboChart, Dialog, DonutChart, Heatmap, Histogram, LineChart, SegmentedBar, Sparkline, Stat, alignPeriods, durationTicks, formatDuration, niceTicks,
} from "amo-ui";
import { alignTicks, linePath } from "../src/chart-math";
import { expectAccessible } from "./axe";

const user = userEvent.setup();
const texts = (els: Iterable<Element>) => [...els].map((el) => el.textContent);
const heads = () => texts(screen.getAllByRole("columnheader"));
const row = (name: string) => texts(within(screen.getByRole("rowheader", { name }).closest("tr")!).getAllByRole("cell"));
const ticks = (root: Element) => texts(root.querySelectorAll(".amo-chart__tick"));
const plot = () => screen.getByRole("group", { name: /Arrow keys/ });

/* ============================================================
   Numbers
   ============================================================ */
test("duration ticks step the way people count time", () => {
  const hours = (max: number) => durationTicks(max, "h").map((v) => formatDuration(v, "h"));
  expect(hours(22)).toEqual(["0s", "6h", "12h", "18h", "1d"]);
  expect(hours(13.5)).toEqual(["0s", "6h", "12h", "18h"]);
  expect(hours(90)).toEqual(["0s", "1d", "2d", "3d", "4d"]);
  expect(durationTicks(24, "h")).toEqual([0, 6, 12, 18, 24]);
  expect(durationTicks(50, "min")).toEqual([0, 15, 30, 45, 60]);
  expect(durationTicks(2400, "ms")).toEqual([0, 1000, 2000, 3000]);
  for (const max of [0.3, 7, 61, 4000, 1e6, 1e9]) {
    const t = durationTicks(max);
    expect(t.at(-1)).toBeGreaterThanOrEqual(max);
    expect(t.length).toBeLessThanOrEqual(6);
  }
  expect([0, -5, NaN, Infinity].map((max) => durationTicks(max))).toEqual([[0, 1], [0, 1], [0, 1], [0, 1]]);
});

test("durations print their two largest units", () => {
  expect(formatDuration(0)).toBe("0s");
  expect(formatDuration(45, "min")).toBe("45m");
  expect(formatDuration(13.5, "h")).toBe("13h 30m");
  expect(formatDuration(36, "h")).toBe("1d 12h");
  expect(formatDuration(3599.9)).toBe("1h");
  expect(formatDuration(86399)).toBe("1d");
  expect(formatDuration(-90)).toBe("-1m 30s");
  expect(formatDuration(250, "ms")).toBe("250ms");
  expect(formatDuration(6, "h", "uk")).toBe("6г");
});

test("ticks of a second scale fall on the gridlines of the first", () => {
  // Both have a zero: it is the same line.
  expect(alignTicks([-10, 0, 10, 20], 0, 900)).toEqual([[-10, 0, 10, 20], [-500, 0, 500, 1000]]);
  // The second goes below zero, so the first has to as well.
  expect(alignTicks([0, 10, 20], -300, 900)).toEqual([[-10, 0, 10, 20], [-500, 0, 500, 1000]]);
  expect(alignTicks([-20, -10, 0], 0, 5)).toEqual([[-20, -10, 0, 10], [-10, -5, 0, 5]]);
  // No zero in the second: as many steps, and all of the data.
  for (const [lo, hi] of [[12480, 12611], [99, 101], [5, 5], [-30, -12]] as const) {
    const [first, second] = alignTicks(niceTicks(-7, 22), lo, hi);
    expect(second).toHaveLength(first.length);
    expect(second[0]).toBeLessThanOrEqual(lo);
    expect(second.at(-1)).toBeGreaterThanOrEqual(hi);
  }
});

/* ============================================================
   Two scales
   ============================================================ */
const GROWTH = [
  { day: "Mon", joins: 12, leaves: -4, total: 12488 },
  { day: "Tue", joins: 20, leaves: -6, total: 12502 },
  { day: "Wed", joins: 9, leaves: -3, total: 12508 },
];
const combo = (
  <ComboChart
    label="Members" data={GROWTH} x="day" stacked
    series={[{ key: "joins", label: "Joins" }, { key: "leaves", label: "Leaves" }, { key: "total", label: "Total", type: "line", axis: "end" }]}
    axes={{ start: { label: "Per day" }, end: { label: "Members in total", zero: false, format: (v) => `${v} people` } }}
  />
);

test("a two-axis chart names both axes in its table and reads each value on its own scale", async () => {
  const { container } = render(combo);
  expect(heads()).toEqual(["Joins (Per day)", "Leaves (Per day)", "Total (Members in total)"]);
  expect(row("Tue")).toEqual(["20", "-6", "12502 people"]);
  plot().focus();
  await user.keyboard("{ArrowRight}{ArrowRight}");
  expect(container.querySelector("[aria-live]")!.textContent).toBe("Tue: Joins 20, Leaves -6, Total 12502 people");
  await expectAccessible(container);
});

test("columns keep their zero when the scale asks for none", () => {
  const { container } = render(
    <ComboChart
      label="Members" data={GROWTH} x="day" series={[{ key: "joins", label: "Joins" }, { key: "total", label: "Total", type: "line", axis: "end" }]}
      axes={{ start: { label: "Per day", zero: false }, end: { label: "All" } }}
    />,
  );
  expect(ticks(container)).toContain("0");
  for (const bar of container.querySelectorAll(".amo-chart__bar")) expect(Number(bar.getAttribute("height"))).toBeGreaterThan(0);
});

test("ticks that would look the same in short form are printed in full", () => {
  const { container } = render(
    <ComboChart
      label="Members" data={GROWTH} x="day" series={[{ key: "joins", label: "Joins" }, { key: "total", label: "Total", type: "line", axis: "end" }]}
      axes={{ start: { label: "Per day" }, end: { label: "All", zero: false } }}
    />,
  );
  const all = ticks(container);
  expect(new Set(all).size).toBe(all.length);
  expect(all).toContain("12,500");
});

/* ============================================================
   Periods, average, summary
   ============================================================ */
test("two periods line up by position and show both dates", async () => {
  const now = [{ day: "Dec 8", n: 5 }, { day: "Dec 9", n: 7 }];
  const before = [{ day: "Dec 1", n: 4 }, { day: "Dec 2", n: 6 }, { day: "Dec 3", n: 9 }];
  const data = alignPeriods(now, before);
  expect(data[1]).toEqual({ day: "Dec 9", n: 7, previous_day: "Dec 2", previous_n: 6 });
  const { container } = render(
    <LineChart label="Messages" data={data} x="day" series={[{ key: "n", label: "This week" }, { key: "previous_n", label: "Last week", x: "previous_day", dashed: true }]} />,
  );
  expect(row("Dec 9")).toEqual(["7", "6 (Dec 2)"]);
  expect(row("Dec 3")).toEqual(["—", "9 (Dec 3)"]); // the current week isn't over yet
  plot().focus();
  await user.keyboard("{ArrowRight}");
  expect(container.querySelector("[aria-live]")!.textContent).toBe("Dec 8: This week 5, Last week (Dec 1) 4");
  expect(container.querySelector(".amo-chart-tip")!.textContent).toContain("Dec 1");
  expect(container.querySelectorAll(".amo-chart__line--dashed")).toHaveLength(1);
});

const DAYS = [{ d: "1", a: 10, b: 100 }, { d: "2", a: 20, b: null }, { d: "3", a: 60, b: 300 }];
const AB = [{ key: "a", label: "Alpha" }, { key: "b", label: "Beta" }];

test("average is the mean of one series, gaps left out, or of stacked totals", () => {
  const { rerender } = render(<LineChart label="L" data={DAYS} x="d" series={[AB[0]!]} average />);
  expect(row("Average")).toEqual(["30"]);
  rerender(<LineChart label="L" data={DAYS} x="d" series={AB} average="b" />);
  expect(row("Beta, average")).toEqual(["200"]);
  rerender(<BarChart label="L" data={DAYS} x="d" series={AB} stacked average />);
  expect(row("Average")).toEqual(["163"]); // (110 + 20 + 360) / 3
  rerender(<LineChart label="L" data={[]} x="d" series={AB} average />);
  expect(screen.queryByRole("rowheader")).toBeNull();
});

test("the summary describes the plot", () => {
  render(<><LineChart label="L" data={DAYS} x="d" series={AB} summary="Peak on day 3" /><Heatmap label="H" rows={["r"]} columns={["c"]} values={[[1]]} summary="One cell" /></>);
  const describedBy = (name: RegExp) => screen.getByRole("group", { name }).getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)!.textContent);
  expect(describedBy(/^L/)).toEqual(["Peak on day 3"]);
  expect(describedBy(/^H/)[0]).toBe("One cell");
});

test("your own ticks are used, and the data still fits", () => {
  const yTicks = vi.fn(() => [0, 25, 50]);
  const { container } = render(<LineChart label="L" data={DAYS} x="d" series={[AB[0]!]} yTicks={yTicks} endLabel={false} />);
  expect(yTicks).toHaveBeenCalledWith(60);
  expect(ticks(container).slice(0, 3)).toEqual(["0", "25", "50"]);
  const highest = Math.min(...[...container.querySelector(".amo-chart__line")!.getAttribute("d")!.matchAll(/,([\d.]+)/g)].map((m) => Number(m[1])));
  expect(highest).toBeGreaterThanOrEqual(12); // the top of the plot
});

test("a smooth line passes through every point and never past one", () => {
  const ys = [130, 40, 30, 0, 0, 58, 45, 46, 2, 96, 0];
  const points = ys.map((y, i) => [i * 50, y] as const);
  const [start, ...curves] = linePath(points, "smooth").split("C");
  expect(start).toBe("M0,130");
  expect(curves).toHaveLength(ys.length - 1);
  curves.forEach((c, i) => {
    const [, y1, , y2, x, y] = c.split(",").map(Number) as [number, number, number, number, number, number];
    expect([x, y]).toEqual(points[i + 1]);
    // A Bézier curve stays inside its control points.
    const lo = Math.min(ys[i]!, y), hi = Math.max(ys[i]!, y);
    for (const v of [y1, y2]) { expect(v).toBeGreaterThanOrEqual(lo); expect(v).toBeLessThanOrEqual(hi); }
  });
  // Nothing to round with fewer than three points.
  expect(linePath(points.slice(0, 2), "smooth")).toBe("M0,130L50,40");
  expect(linePath(points.slice(0, 1), "smooth")).toBe("M0,130");
  expect(linePath([], "smooth")).toBe("");
});

test("smooth lines keep their gaps, and each gradient fades toward zero", () => {
  const data = [3, 8, 2, null, -4, -1, -6].map((v, i) => ({ d: `D${i}`, v, zero: 0 }));
  const { container } = render(
    <LineChart label="L" data={data} x="d" series={[{ key: "v", label: "V" }, { key: "zero", label: "Zero" }]} curve="smooth" area="gradient" />,
  );
  const d = container.querySelector(".amo-chart__line")!.getAttribute("d")!;
  expect(d.match(/M/g)).toHaveLength(2);
  expect(d.match(/C/g)).toHaveLength(4);
  expect(container.innerHTML).not.toContain("NaN");
  const fills = [...container.querySelectorAll(".amo-chart__area")].map((p) => p.getAttribute("fill")!.slice(5, -1));
  expect(new Set(fills).size).toBe(2);
  const offsets = fills.map((id) => [...document.getElementById(id)!.querySelectorAll("stop")].map((s) => Number(s.getAttribute("offset"))));
  expect(offsets[0]![0]).toBe(0);
  expect(offsets[0]![1]).toBeCloseTo(8 / 14);
  expect(offsets[0]![2]).toBe(1);
  expect(offsets[1]).toEqual([0]); // all zeros: nothing to fade
});

/* ============================================================
   Choosing series
   ============================================================ */
const strokes = (root: Element) => [...root.querySelectorAll(".amo-chart__line")].map((l) => l.getAttribute("stroke"));

test("the legend turns series on and off, colors stay, and the choice is remembered", async () => {
  const chart = <LineChart label="L" data={DAYS} x="d" series={AB} toggleable defaultVisible={["a"]} storageKey="t-series" />;
  const { container, unmount } = render(chart);
  const group = screen.getByRole("group", { name: "Series" });
  const beta = within(group).getByRole("button", { name: "Beta", pressed: false });
  expect(heads()).toEqual(["Alpha"]);

  await user.tab();
  await user.tab();
  expect(document.activeElement).toBe(beta);
  await user.keyboard(" ");
  expect(beta.getAttribute("aria-pressed")).toBe("true");
  expect(heads()).toEqual(["Alpha", "Beta"]);
  await user.click(within(group).getByRole("button", { name: "Alpha" }));
  expect(strokes(container)).toEqual(["var(--amo-chart-2)"]);
  await expectAccessible(container);

  unmount();
  render(chart);
  expect(heads()).toEqual(["Beta"]);
  await user.click(screen.getByRole("button", { name: "Beta" }));
  expect(strokes(document.body)).toEqual([]); // all off is allowed
  await expectAccessible(document.body);
  localStorage.clear();
});

test("controlled series change only through their prop", async () => {
  const onChange = vi.fn();
  const props = { label: "L", data: DAYS, x: "d", series: AB, toggleable: true, onVisibleChange: onChange, storageKey: "t-controlled" };
  const { rerender } = render(<BarChart {...props} visible={["a"]} />);
  await user.click(screen.getByRole("button", { name: "Beta" }));
  expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
  expect(heads()).toEqual(["Alpha"]);
  expect(localStorage.getItem("t-controlled")).toBeNull();
  rerender(<BarChart {...props} visible={["a", "b"]} />);
  expect(heads()).toEqual(["Alpha", "Beta"]);
});

test("broken storage keeps the defaults", () => {
  for (const saved of ["{", "[1]", "7", '{"a":"no"}']) {
    localStorage.setItem("t-broken", saved);
    const { unmount } = render(<LineChart label="L" data={DAYS} x="d" series={AB} toggleable storageKey="t-broken" />);
    expect(heads()).toEqual(["Alpha", "Beta"]);
    unmount();
  }
  localStorage.clear();
});

test("the reading position goes away when new data is shorter", async () => {
  const { container, rerender } = render(<LineChart label="L" data={DAYS} x="d" series={AB} />);
  plot().focus();
  await user.keyboard("{End}");
  rerender(<LineChart label="L" data={DAYS.slice(0, 1)} x="d" series={AB} />);
  expect(container.querySelector(".amo-chart-tip")).toBeNull();
});

/* ============================================================
   Heatmap, segmented bar, gauge
   ============================================================ */
test("row totals are shown and in the table", () => {
  const { container } = render(
    <Heatmap label="H" rows={["Mon", "Tue"]} columns={["a", "b"]} values={[[1, 2], [3, 4]]} rowTotal={{ label: "Peak", value: (v) => Math.max(...v) }} />,
  );
  expect(heads()).toEqual(["a", "b", "Peak"]);
  expect(row("Tue")).toEqual(["3", "4", "4"]);
  expect(texts(container.querySelectorAll(".amo-heatmap__total"))).toEqual(["Peak", "2", "4"]);
});

/** React's own record of the props an element last rendered with: a new object after every render. */
const rendered = (el: Element) => {
  const fiber = Object.entries(el).find(([key]) => key.startsWith("__reactFiber$"))![1] as { memoizedProps: object; alternate: { memoizedProps: object } | null };
  return new Set([fiber.memoizedProps, fiber.alternate?.memoizedProps].filter(Boolean));
};
test("a refetch with the same data leaves the cells and the table alone", () => {
  const load = () => ({ rows: ["Mon", "Tue"], columns: ["a", "b"], values: [[1, 2], [3, 8]], valueFormat: (n: number) => `${n}` });
  const { container, rerender } = render(<Heatmap label="H" {...load()} />);
  const watched = () => [...container.querySelectorAll("[data-cell], td, th")];
  const before = watched().map(rendered);
  const fresh = (el: Element, i: number) => [...rendered(el)].some((p) => !before[i]!.has(p));
  rerender(<Heatmap label="H" {...load()} />);
  rerender(<Heatmap label="H" {...load()} />);
  expect(watched().filter(fresh)).toEqual([]);

  // Reading a cell renders its own row only.
  fireEvent.pointerEnter(container.querySelector('[data-cell="1-0"]')!);
  expect(watched().filter(fresh).map((el) => el.getAttribute("data-cell"))).toEqual(["1-0", "1-1"]);
  expect(container.querySelector(".is-active")!.getAttribute("data-cell")).toBe("1-0");
});

test("a segmented bar adds the rest to the whole", () => {
  const parts = [{ label: "A", value: 50 }, { label: "B", value: 30 }];
  const { rerender, container } = render(<SegmentedBar label="S" parts={parts} ramp="accent" rest={20} />);
  expect(screen.getByRole("img").getAttribute("aria-label")).toBe("S: A 50 (50%), B 30 (30%), Other 20 (20%)");
  expect(container.querySelectorAll(".amo-segbar__step")).toHaveLength(2);
  rerender(<SegmentedBar label="S" parts={parts} rest={{ label: "Older", value: 0 }} />);
  expect(screen.getByRole("img").getAttribute("aria-label")).toBe("S: A 50 (63%), B 30 (38%)");
});

test("a small gauge keeps its name and drops what doesn't fit", () => {
  const { container } = render(<ArcGauge label="Level 42" value={81} size={28} ticks={30} showScale format={() => 42} />);
  expect(screen.getByRole("meter", { name: "Level 42" }).getAttribute("aria-valuenow")).toBe("81");
  expect(container.textContent).toBe("42");
  expect(container.querySelector(".amo-gauge__tick")).toBeNull();
});

/* ============================================================
   Reading small charts
   ============================================================ */
const live = () => document.querySelector("[aria-live]")!.textContent;
const tip = () => document.querySelector(".amo-chart-tip")?.textContent;
/** jsdom has no layout: give elements a box on the x axis. */
const box = (el: Element, left: number, width: number) => {
  el.getBoundingClientRect = () => ({ left, width, right: left + width, top: 0, height: 10, bottom: 10, x: left, y: 0, toJSON: () => "" });
};

test("a sparkline with names reads its points and skips gaps", async () => {
  const { container } = render(<Sparkline label="Joins" values={[3, null, 1200, 5]} names={["Mon", "Tue", "Wed", "Thu"]} valueFormat={(v) => `${v} new`} />);
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("group", { name: /^Joins/ }));
  await user.keyboard("{ArrowRight}");
  expect([live(), tip()]).toEqual(["Mon: 3 new", "Mon3 new"]);
  await user.keyboard("{ArrowRight}");
  expect(live()).toBe("Wed: 1200 new");
  await user.keyboard("{End}{ArrowRight}");
  expect(live()).toBe("Thu: 5 new");
  await expectAccessible(container);
  await user.keyboard("{Escape}");
  expect([live(), tip()]).toEqual(["", undefined]);
  await user.keyboard("{ArrowLeft}");
  expect(live()).toBe("Thu: 5 new");
  await user.tab();
  expect(tip()).toBeUndefined();
});

test("the pointer reads the nearest point", () => {
  render(<Sparkline label="Joins" values={[3, null, 12, 5]} names={["Mon", "Tue", "Wed", "Thu"]} />);
  const spark = screen.getByRole("group");
  box(spark, 100, 90);
  fireEvent.pointerMove(spark, { clientX: 135 }); // Tuesday has no value, Wednesday is closer than Monday
  expect(live()).toBe("Wed: 12");
  fireEvent.pointerMove(spark, { clientX: 125 });
  expect(live()).toBe("Mon: 3");
  fireEvent.pointerLeave(spark);
  expect(tip()).toBeUndefined();
});

test("without names a sparkline stays a picture, and so does one in a link", () => {
  const { rerender, container } = render(<Sparkline label="Joins" values={[1, 2]} />);
  expect(screen.getByRole("img", { name: "Joins" }).hasAttribute("tabindex")).toBe(false);
  rerender(<Stat label="Members" value="5" spark={[1, 2]} sparkLabel="Rising" sparkNames={["a", "b"]} href="/members" />);
  expect(container.querySelector("[tabindex]")).toBeNull();
  rerender(<Stat label="Members" value="5" spark={[1, 2]} sparkLabel="Rising" sparkNames={["a", "b"]} />);
  expect(screen.getByRole("group", { name: /^Rising/ }).tabIndex).toBe(0);
});

test("Esc closes the readout before the dialog around it", async () => {
  const onOpenChange = vi.fn();
  render(<Dialog open onOpenChange={onOpenChange} title="Member"><Sparkline label="Joins" values={[1, 2]} names={["a", "b"]} /></Dialog>);
  screen.getByRole("group", { name: /^Joins/ }).focus();
  await user.keyboard("{ArrowRight}");
  expect(tip()).toBe("a1");
  await user.keyboard("{Escape}");
  expect(tip()).toBeUndefined();
  expect(onOpenChange).not.toHaveBeenCalled();
});

test("a segmented bar reads its parts and lights the legend", async () => {
  const { container, rerender } = render(<SegmentedBar label="Kinds" parts={[{ label: "Text", value: 60 }, { label: "Voice", value: 30 }]} rest={10} />);
  const lit = () => texts(container.querySelectorAll("li.is-active"));
  await user.tab();
  await user.keyboard("{ArrowRight}{ArrowRight}");
  expect([live(), tip(), lit()]).toEqual(["Voice: 30, 30%", "Voice3030%", ["Voice 30 · 30%"]]);
  await user.keyboard("{End}");
  expect(live()).toBe("Other: 10, 10%");
  await expectAccessible(container);
  rerender(<SegmentedBar label="Kinds" parts={[{ label: "Text", value: 60 }]} />); // the part being read is gone
  expect([live(), tip(), lit()]).toEqual(["", undefined, []]);
  await user.tab();

  await user.hover(screen.getByRole("listitem"));
  expect(lit()).toEqual(["Text 60 · 100%"]);
  expect(tip()).toBeUndefined(); // the row says it already
  await user.unhover(screen.getByRole("listitem"));
  expect(lit()).toEqual([]);
});

test("a donut reads its parts like the bar, and keeps its total", async () => {
  const { container, rerender } = render(<DonutChart label="Kinds" parts={[{ label: "Text", value: 60 }, { label: "Voice", value: 40 }]} centerLabel="hours" />);
  const lit = () => texts(container.querySelectorAll("li.is-active"));
  const center = () => container.querySelector(".amo-donut__center")!.textContent;
  const ring = screen.getByRole("group", { name: /^Kinds/ });
  await user.tab();
  expect(document.activeElement).toBe(ring);
  await user.keyboard("{ArrowLeft}");
  expect([live(), tip(), lit(), center()]).toEqual(["Voice: 40, 40%", "Voice4040%", ["Voice4040%"], "100hours"]);
  await user.keyboard("{Home}");
  expect(live()).toBe("Text: 60, 60%");
  await expectAccessible(container);
  await user.keyboard("{Escape}");
  expect([tip(), lit()]).toEqual([undefined, []]);

  ring.getBoundingClientRect = () => ({ left: 0, top: 0, width: 168, height: 168, right: 168, bottom: 168, x: 0, y: 0, toJSON: () => "" });
  const at = (clientX: number, clientY: number) => { fireEvent.pointerMove(ring, { clientX, clientY }); return live(); };
  expect(at(156, 84)).toBe("Text: 60, 60%"); // three o'clock
  expect(at(12, 84)).toBe("Voice: 40, 40%"); // nine o'clock
  expect(at(84, 84)).toBe(""); // the hole
  expect(at(2, 2)).toBe(""); // the corner

  at(12, 84);
  rerender(<DonutChart label="Kinds" parts={[{ label: "Text", value: 60 }]} />); // the part being read is gone
  expect([live(), tip()]).toEqual(["", undefined]);
  expect(at(12, 84)).toBe("Text: 60, 100%");
  fireEvent.pointerLeave(ring);
  rerender(<DonutChart label="Kinds" parts={[]} />);
  ring.focus();
  await user.keyboard("{ArrowRight}");
  expect(live()).toBe("");

  rerender(<DonutChart label="Kinds" parts={[{ label: "Text", value: 60 }]} />);
  await user.hover(screen.getByRole("listitem"));
  expect([lit(), tip()]).toEqual([["Text60100%"], undefined]);
});

/* ============================================================
   What a point says, and how
   ============================================================ */
const HOURS = [{ h: 13, n: 4, seen: 9 }, { h: 14, n: 7, seen: 12 }, { h: 15, n: 2, seen: 5 }];

test("the tooltip, the readout and the table use the long x and your own rows", async () => {
  const { container } = render(
    <LineChart
      label="Online" data={HOURS} x="h" series={[{ key: "n", label: "Online" }, { key: "seen", label: "Seen", dashed: true }]}
      xFormat={(v) => `${v}h`} xTitle={(v) => `${v}:00 UTC`}
      tooltipRows={(r) => [{ label: "Total", value: `${Number(r.n) + Number(r.seen)} people` }, ...(r.h === 14 ? [{ label: "Peak", value: "yes" }] : [])]}
    />,
  );
  expect(ticks(container)).toContain("14h");
  expect(heads()).toEqual(["Online", "Seen", "Total", "Peak"]);
  expect(row("14:00 UTC")).toEqual(["7", "12", "19 people", "yes"]);
  expect(row("13:00 UTC")).toEqual(["4", "9", "13 people", "—"]);
  plot().focus();
  await user.keyboard("{ArrowRight}{ArrowRight}");
  expect(container.querySelector("[aria-live]")!.textContent).toBe("14:00 UTC: Online 7, Seen 12, Total 19 people, Peak yes");
  const tip = container.querySelector(".amo-chart-tip")!;
  expect(tip.querySelector(".amo-chart-tip__title")!.textContent).toBe("14:00 UTC");
  expect(texts(tip.querySelectorAll(".amo-chart-tip__row"))).toEqual(["7Online", "12Seen", "19 peopleTotal", "yesPeak"]);
});

test("a series writes its values its own way, and the axis keeps the signed scale", async () => {
  const { container } = render(
    <BarChart
      label="Members" data={GROWTH} x="day" stacked
      series={[{ key: "joins", label: "Joins" }, { key: "leaves", label: "Leaves", format: (v) => `${-v} left` }]}
    />,
  );
  expect(row("Tue")).toEqual(["20", "6 left"]);
  expect(ticks(container).some((t) => t!.startsWith("-"))).toBe(true);
  plot().focus();
  await user.keyboard("{ArrowRight}");
  expect(container.querySelector("[aria-live]")!.textContent).toBe("Mon: Joins 12, Leaves 4 left");
});

test("table={false} leaves the data table out, even for screen readers", () => {
  const { container } = render(<><LineChart label="L" data={DAYS} x="d" series={AB} table={false} showTable /><Histogram label="H" bins={[{ label: "0", value: 1 }]} table={false} /></>);
  expect(screen.queryByRole("table")).toBeNull();
  expect(container.querySelector(".amo-chart-data, .amo-chart-table")).toBeNull();
});

test("a series can have its own fill, or none", () => {
  const data = [{ d: "1", a: 1, b: 2 }, { d: "2", a: 3, b: 1 }];
  const areas = (root: Element) => [...root.querySelectorAll(".amo-chart__area")].map((p) => [p.getAttribute("fill"), p.classList.contains("amo-chart__area--gradient")]);
  const { container, rerender } = render(<LineChart label="L" data={data} x="d" series={[{ key: "a", label: "A" }, { key: "b", label: "B", dashed: true, area: false }]} area />);
  expect(areas(container)).toEqual([["var(--amo-chart-1)", false]]);
  rerender(<LineChart label="L" data={data} x="d" series={[{ key: "a", label: "A" }, { key: "b", label: "B", area: "gradient" }]} />);
  expect(areas(container)).toEqual([[expect.stringMatching(/^url\(#/), true]]);
  expect(container.querySelectorAll("linearGradient")).toHaveLength(1);
});

test("a reference line can take a chart color, and its label stays in ink", () => {
  const { container } = render(
    <LineChart label="L" data={DAYS} x="d" series={[AB[0]!]} referenceLines={[{ value: 40, label: "Goal", color: 2 }, { value: 20, label: "Floor" }]} />,
  );
  const [goal, floor] = container.querySelectorAll(".amo-chart__ref");
  expect(goal!.classList.contains("amo-chart__ref--color")).toBe(true);
  expect((goal as SVGElement).style.getPropertyValue("--ref")).toBe("var(--amo-chart-2)");
  expect(floor!.classList.contains("amo-chart__ref--color")).toBe(false);
  expect(floor!.getAttribute("style")).toBeNull();
});

test("a combo chart without an end axis puts everything on one scale, lines with area and curve", () => {
  const data = [{ d: "1", n: 4, avg: 5 }, { d: "2", n: 8, avg: 5 }, { d: "3", n: 3, avg: 5 }, { d: "4", n: 6, avg: 5 }];
  const { container } = render(
    <ComboChart
      label="Messages" data={data} x="d" axes={{ start: { label: "Per day" } }} curve="smooth" area
      series={[{ key: "n", label: "Messages" }, { key: "avg", label: "Average", type: "line", axis: "end", dashed: true, area: false }]}
    />,
  );
  expect(heads()).toEqual(["Messages (Per day)", "Average (Per day)"]);
  expect(container.querySelectorAll('.amo-chart__tick[text-anchor="start"]')).toHaveLength(0); // no ticks on the end side
  expect(container.querySelectorAll(".amo-chart__area")).toHaveLength(0); // the only line said no
  const line = container.querySelector(".amo-chart__line")!.getAttribute("d")!;
  expect(line).toContain("C");
  // Read on the same scale, the line at 5 runs between the tops of the columns of 4 and 6.
  const [four, , , six] = [...container.querySelectorAll(".amo-chart__bar")].map((b) => Number(b.getAttribute("y")));
  const five = Number(line.match(/^M[\d.]+,([\d.]+)/)![1]);
  expect(five).toBeLessThan(four!);
  expect(five).toBeGreaterThan(six!);
});

test("a series that belongs to another turns on and off with it", async () => {
  const onChange = vi.fn();
  const { container } = render(
    <ComboChart
      label="L" data={DAYS} x="d" axes={{ start: { label: "N" } }} toggleable onVisibleChange={onChange}
      series={[{ key: "a", label: "Alpha" }, { key: "b", label: "Beta" }, { key: "avg", label: "Alpha, average", type: "line", of: "a" }]}
    />,
  );
  const group = screen.getByRole("group", { name: "Series" });
  expect(texts(within(group).getAllByRole("button"))).toEqual(["Alpha", "Beta"]);
  expect(container.querySelectorAll(".amo-chart__line")).toHaveLength(1);
  await user.click(within(group).getByRole("button", { name: "Alpha" }));
  expect(onChange).toHaveBeenLastCalledWith(["b"]);
  expect(heads()).toEqual(["Beta (N)"]);
  expect(container.querySelectorAll(".amo-chart__line")).toHaveLength(0);
  await user.click(within(group).getByRole("button", { name: "Alpha" }));
  expect(heads()).toEqual(["Alpha (N)", "Beta (N)", "Alpha, average (N)"]);
  await expectAccessible(container);
});

test("ticks for counts are whole numbers", () => {
  expect(niceTicks(0, 2)).toEqual([0, 0.5, 1, 1.5, 2]);
  expect(niceTicks(0, 2, { integer: true })).toEqual([0, 1, 2]);
  expect(niceTicks(0, 1, { integer: true })).toEqual([0, 1]);
  expect(niceTicks(0, 0, { integer: true })).toEqual([0, 1]);
  expect(niceTicks(0, 10, { count: 4, integer: true })).toEqual([0, 5, 10]); // 2.5 is no step for counts
  expect(niceTicks(0, 3, 4)).toEqual([0, 1, 2, 3]); // the count alone, as before
  expect(alignTicks([0, 1, 2, 3], 0, 7)[1]).toEqual([0, 2.5, 5, 7.5]);
  expect(alignTicks([0, 1, 2, 3], 0, 7, true)[1]).toEqual([0, 5, 10, 15]);

  const data = [{ d: "1", n: 1 }, { d: "2", n: 2 }];
  const { container, rerender } = render(<LineChart label="L" data={data} x="d" series={[{ key: "n", label: "N" }]} endLabel={false} />);
  expect(ticks(container)).toContain("0.5");
  rerender(<LineChart label="L" data={data} x="d" series={[{ key: "n", label: "N" }]} endLabel={false} integer />);
  expect(ticks(container).filter((t) => t!.includes("."))).toEqual([]);
  rerender(
    <ComboChart
      label="L" data={data.map((r) => ({ ...r, m: r.n * 3 }))} x="d" series={[{ key: "n", label: "N" }, { key: "m", label: "M", type: "line", axis: "end" }]}
      axes={{ start: { label: "N", integer: true }, end: { label: "M", integer: true } }}
    />,
  );
  expect(ticks(container).filter((t) => t!.includes("."))).toEqual([]);
});

test("a row of your own without a label is a phrase: no mark, no name, a column without a head", async () => {
  const { container } = render(
    <LineChart
      label="Online" data={HOURS} x="h" series={[{ key: "n", label: "Online" }]} endLabel={false}
      tooltipRows={(r) => [{ value: `${r.seen} sessions` }, { label: "Seen", value: String(r.seen) }]}
    />,
  );
  expect(heads()).toEqual(["Online", "Seen"]);
  expect(container.querySelector("thead tr")!.children).toHaveLength(4); // the phrase column is there, without a name
  expect(row("14")).toEqual(["7", "12 sessions", "12"]);
  plot().focus();
  await user.keyboard("{ArrowRight}{ArrowRight}");
  expect(container.querySelector("[aria-live]")!.textContent).toBe("14: Online 7, 12 sessions, Seen 12");
  const rows = container.querySelectorAll(".amo-chart-tip .amo-chart-tip__row");
  expect(rows[1]!.textContent).toBe("12 sessions");
  expect(rows[1]!.querySelector(".amo-chart-key")).toBeNull();
  expect(rows[2]!.querySelector(".amo-chart-key")).not.toBeNull();
  await expectAccessible(container);
});

test("the average can have its own name and color", () => {
  const { container, rerender } = render(<BarChart label="L" data={DAYS} x="d" series={AB} average={{ key: "b", label: "Typical day", color: "accent" }} />);
  expect(row("Typical day")).toEqual(["200"]);
  const ref = container.querySelector(".amo-chart__ref") as SVGElement;
  expect(ref.classList.contains("amo-chart__ref--color")).toBe(true);
  expect(ref.style.getPropertyValue("--ref")).toBe("var(--amo-chart-accent)");
  rerender(<BarChart label="L" data={DAYS} x="d" series={AB} average={{ color: 3 }} />);
  expect(row("Alpha, average")).toEqual(["30"]); // the default series and name
  rerender(<BarChart label="L" data={DAYS} x="d" series={AB} average />);
  expect(container.querySelector(".amo-chart__ref--color")).toBeNull();
});

test("one scale needs no axis label", async () => {
  const { container } = render(
    <ComboChart label="Messages" data={DAYS} x="d" axes={{ start: {} }} series={[{ key: "a", label: "Alpha" }, { key: "b", label: "Beta", type: "line" }]} />,
  );
  expect(container.querySelector(".amo-chart__axes")).toBeNull();
  expect(heads()).toEqual(["Alpha", "Beta"]);
  await expectAccessible(container);
});

test("past a week, durations step in whole days of 1, 2 or 5 × 10ⁿ", () => {
  const days = (max: number) => durationTicks(max, "h").map((v) => formatDuration(v, "h"));
  expect(days(24 * 80)).toEqual(["0s", "20d", "40d", "60d", "80d"]); // not 25d
  expect(days(24 * 30)).toEqual(["0s", "10d", "20d", "30d"]);
  expect(days(24 * 190)).toEqual(["0s", "50d", "100d", "150d", "200d"]);
  for (const max of [24 * 29, 24 * 45, 24 * 81, 24 * 400, 24 * 3000]) {
    const step = durationTicks(max, "h")[1]! / 24;
    expect(Number.isInteger(step)).toBe(true);
    expect(String(step)).toMatch(/^[125]0*$/);
  }
});
