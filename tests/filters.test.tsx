import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import {
  ALL_TIME, Calendar, RangePicker, Segmented, ToggleGroup, parseISODate, rangeBounds, toISODate, todayIn, type AllTime, type RangePickerAllTimeProps,
  type RangeValue,
} from "amo-ui";
import { expectAccessible } from "./axe";

const user = userEvent.setup();
const day = (iso: string) => parseISODate(iso)!;
const TODAY = day("2026-03-18");
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>("button", { name });
const on = () => screen.queryAllByRole("button", { pressed: true }).map((b) => b.textContent);
const items = ["A", "B", "C", "D"].map((label) => ({ value: label, label }));
afterEach(() => { vi.useRealTimers(); });

/* ============================================================
   Pills
   ============================================================ */
test("pills keep the keyboard of both groups", async () => {
  const { container } = render(
    <><Segmented aria-label="s" variant="pills" defaultValue="A" options={items} /><ToggleGroup type="single" label="t" variant="pills" items={items} /></>,
  );
  await user.tab();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole<HTMLInputElement>("radio", { name: "B" }).checked).toBe(true);
  await user.tab();
  await user.keyboard("{ArrowLeft}");
  expect(document.activeElement).toBe(button("D"));
  await expectAccessible(container);
});

test("at the limit the others are disabled, with the reason", async () => {
  const onValueChange = vi.fn();
  const { container } = render(<ToggleGroup type="multiple" label="t" max={2} defaultValue={["B"]} onValueChange={onValueChange} items={items} />);
  const status = () => screen.getByRole("status").textContent;
  expect(status()).toBe("");
  await user.click(button("D"));
  expect(status()).toContain("2 at most");
  expect([button("A").disabled, button("B").disabled]).toEqual([true, false]);
  await user.keyboard("{ArrowRight}"); // skips A
  expect(document.activeElement).toBe(button("B"));
  await expectAccessible(container);
  await user.click(button("B"));
  expect(button("A").disabled).toBe(false);
  expect(onValueChange).toHaveBeenLastCalledWith(["D"]);
});

test("a disabled button is never the tab stop", async () => {
  render(<ToggleGroup type="multiple" label="t" max={1} value={["C"]} items={[{ value: "Z", label: "Z", disabled: true }, ...items]} />);
  await user.tab();
  expect(document.activeElement).toBe(button("C"));
});

test("required keeps the active button on", async () => {
  function App() {
    const [value, setValue] = useState("A"); // a plain string: there is no null to handle
    return <ToggleGroup type="single" required label="t" value={value} onValueChange={setValue} items={items} />;
  }
  render(<App />);
  await user.click(button("A"));
  expect(on()).toEqual(["A"]);
  await user.click(button("B"));
  expect(on()).toEqual(["B"]);
});

/* ============================================================
   RangePicker
   ============================================================ */
const iso = (v: RangeValue | AllTime) => ({ ...v, from: v.from && toISODate(v.from), to: v.to && toISODate(v.to) });
function setup(props: Partial<RangePickerAllTimeProps> = {}) {
  const onChange = vi.fn();
  const view = render(<RangePicker allTime variant="inline" aria-label="Range" name="r" today={TODAY} onChange={onChange} {...props} />);
  return { ...view, last: () => iso(onChange.mock.lastCall![0]), onChange };
}
const sent = () => Object.fromEntries([...document.querySelectorAll<HTMLInputElement>("input[type=hidden]")].map((i) => [i.name, i.value]));
const pickDay = (name: string) => user.click(button(name));

test("inline: a preset is one click, and the arrow keys walk the pills", async () => {
  const { last, container } = setup();
  expect(sent()).toEqual({});
  await user.tab();
  expect(document.activeElement).toBe(button("Today"));
  await user.keyboard("{ArrowRight}{Enter}");
  expect(last()).toEqual({ from: "2026-03-12", to: "2026-03-18", preset: "7d" });
  expect(on()).toEqual(["Last 7 days"]);
  expect(document.activeElement).toBe(button("Last 7 days"));
  await user.keyboard("{End}");
  expect(document.activeElement).toBe(button("Custom"));
  await user.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(button("Today"));
  await expectAccessible(container);
});

test("inline: a custom range shows on its pill", async () => {
  const { last } = setup();
  await user.click(button("Custom"));
  await expectAccessible();
  await user.keyboard("{ArrowLeft}"); // moves in the calendar, not between the pills
  expect(document.activeElement!.getAttribute("aria-label")).toBe("Tuesday, March 17, 2026");
  await pickDay("Monday, March 2, 2026");
  await pickDay("Tuesday, March 10, 2026");
  expect(last()).toEqual({ from: "2026-03-02", to: "2026-03-10" });
  expect(screen.queryByRole("dialog")).toBeNull();
  const pill = button(/^Custom: Mar 2/);
  expect(pill.getAttribute("aria-pressed")).toBe("true");
  await waitFor(() => expect(document.activeElement).toBe(pill));
});

test.each(["inline", "field"] as const)("all time submits two empty values: %s", async (variant) => {
  const { last } = setup({ variant });
  if (variant === "field") await user.click(button("Range"));
  await user.click(button("All time"));
  expect(last()).toEqual({ from: null, to: null, preset: "all" });
  expect(sent()).toEqual({ r_from: "", r_to: "" });
  if (variant === "field") expect(button("Range").textContent).toBe("All time");
  await user.click(variant === "field" ? button("Range") : button("Custom")); // the calendar opens without a range
  expect(document.querySelectorAll(".amo-calendar .is-selected")).toHaveLength(0);
  expect(sent()).toEqual({ r_from: "", r_to: "" });
});

test("last N days: limited, and a preset when it is one", async () => {
  const { last, onChange } = setup({ lastDays: 60 });
  const open = () => user.click(button(/^Custom/));
  await open();
  const field = () => screen.getByRole("textbox", { name: "Last days" });
  for (const bad of ["61", "0"]) {
    await user.clear(field());
    await user.type(field(), `${bad}{Enter}`);
    expect(field().getAttribute("aria-invalid"), bad).toBe("true");
  }
  expect(screen.getByRole("alert").textContent).toBe("1 to 60");
  expect(onChange).not.toHaveBeenCalled();
  await user.clear(field());
  await user.type(field(), "x45");
  await user.click(button("Apply"));
  expect(last()).toEqual({ from: "2026-02-02", to: "2026-03-18", days: 45 });
  expect(on()).toEqual(["Last 45 days"]);
  await open();
  expect(field()).toHaveProperty("value", "45");
  await user.clear(field());
  await user.type(field(), "30{Enter}");
  expect(last()).toEqual({ from: "2026-02-17", to: "2026-03-18", preset: "30d" });
});

test("the days field respects maxSpan and min, and doesn't submit the form around it", async () => {
  const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
  const { rerender } = render(<form onSubmit={onSubmit}><RangePicker variant="inline" today={TODAY} lastDays={365} maxSpan={90} /></form>);
  await user.click(button("Custom"));
  expect(screen.getByText("1 to 90")).toBeTruthy();
  expect(screen.getByText(/Up to 90 days/)).toBeTruthy();
  rerender(<form onSubmit={onSubmit}><RangePicker variant="inline" today={TODAY} lastDays={365} min={day("2026-03-14")} /></form>);
  expect(screen.getByText("1 to 5")).toBeTruthy();
  await user.type(screen.getByRole("textbox"), "4{Enter}");
  expect(onSubmit).not.toHaveBeenCalled();
});

test("maxSpan counts days in both directions, and only while the second pick is open", async () => {
  const onChange = vi.fn();
  render(<Calendar mode="range" today={TODAY} maxSpan={3} onChange={onChange} />);
  const off = () => [...document.querySelectorAll<HTMLElement>(".amo-calendar__day:not([aria-disabled])")].map((b) => b.textContent);
  expect(off()).toHaveLength(31);
  await pickDay("Tuesday, March 10, 2026");
  expect(off()).toEqual(["8", "9", "10", "11", "12"]);
  await pickDay("Friday, March 13, 2026");
  expect(onChange).toHaveBeenCalledTimes(1);
  await pickDay("Sunday, March 8, 2026");
  expect(iso(onChange.mock.lastCall![0])).toEqual({ from: "2026-03-08", to: "2026-03-10" });
  expect(off()).toHaveLength(31);
});

test("today follows the zone, also after midnight", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2026, 2, 18, 23, 30) });
  const { last } = setup({ today: undefined, timeZone: "Asia/Tokyo" });
  await user.click(button("Today"));
  expect(last().from).toBe("2026-03-19");
  vi.setSystemTime(Date.UTC(2026, 2, 19, 15, 0)); // midnight there, and nothing rendered since
  await user.click(button("Today"));
  expect(last().from).toBe("2026-03-20");
});

/* ============================================================
   Time zones
   ============================================================ */
const bounds = (from: string, to: string, zone?: string) => {
  const { start, end } = rangeBounds({ from: day(from), to: day(to) }, zone);
  return [start.toISOString().slice(0, 16), end.toISOString().slice(0, 16)];
};
test("rangeBounds gives the moments a range begins and ends", () => {
  expect(bounds("2026-03-01", "2026-03-02", "UTC")).toEqual(["2026-03-01T00:00", "2026-03-03T00:00"]);
  expect(bounds("2026-03-01", "2026-03-01", "Asia/Kolkata")).toEqual(["2026-02-28T18:30", "2026-03-01T18:30"]);
  // Days of 23 and 25 hours, with the change at night.
  expect(bounds("2026-03-29", "2026-03-29", "Europe/Kyiv")).toEqual(["2026-03-28T22:00", "2026-03-29T21:00"]);
  expect(bounds("2026-10-25", "2026-10-25", "Europe/Kyiv")).toEqual(["2026-10-24T21:00", "2026-10-25T22:00"]);
  expect(bounds("2026-03-08", "2026-03-08", "America/New_York")).toEqual(["2026-03-08T05:00", "2026-03-09T04:00"]);
  // Midnight that doesn't exist: the day begins at 01:00.
  expect(bounds("2024-04-26", "2024-04-26", "Africa/Cairo")).toEqual(["2024-04-25T22:00", "2024-04-26T21:00"]);
  // Midnight that happens twice: the first one.
  expect(bounds("2024-11-03", "2024-11-03", "America/Havana")).toEqual(["2024-11-03T04:00", "2024-11-04T05:00"]);
  expect(rangeBounds(ALL_TIME, "UTC")).toEqual({ start: null, end: null });
  const local = rangeBounds({ from: TODAY, to: TODAY });
  expect([toISODate(local.start), toISODate(local.end)]).toEqual(["2026-03-18", "2026-03-19"]);
});

test("todayIn", () => {
  const now = new Date(Date.UTC(2026, 11, 31, 23, 0));
  expect(["UTC", "Pacific/Auckland", "America/Los_Angeles"].map((z) => toISODate(todayIn(z, now)))).toEqual(["2026-12-31", "2027-01-01", "2026-12-31"]);
});
