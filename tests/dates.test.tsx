import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { Calendar, DatePicker, formatRange, parseISODate, toISODate } from "amo-ui";
import { expectAccessible } from "./axe";

const day = (iso: string) => parseISODate(iso)!;
const today = day("2026-03-18"); // a Wednesday
const focused = () => document.activeElement?.getAttribute("aria-label");
const focusDay = () => document.querySelector<HTMLElement>('.amo-calendar__day[tabindex="0"]')!.focus();

describe("Calendar", () => {
  test("has one tab stop and the grid keyboard", async () => {
    const user = userEvent.setup();
    render(<Calendar today={today} />);
    await expectAccessible();
    expect(document.querySelectorAll('.amo-calendar__day[tabindex="0"]')).toHaveLength(1);
    focusDay();
    expect(focused()).toBe("Wednesday, March 18, 2026");
    for (const [key, label] of [
      ["{ArrowRight}", "Thursday, March 19, 2026"],
      ["{ArrowDown}", "Thursday, March 26, 2026"],
      ["{Home}", "Monday, March 23, 2026"],
      ["{End}", "Sunday, March 29, 2026"],
      ["{ArrowDown}", "Sunday, April 5, 2026"],
      ["{PageDown}", "Tuesday, May 5, 2026"],
      ["{Shift>}{PageUp}{/Shift}", "Monday, May 5, 2025"],
    ] as const) {
      await user.keyboard(key);
      expect(focused(), key).toBe(label);
    }
    expect(screen.getByText("May 2025")).toBeTruthy();
  });

  test("left and right swap in right-to-left text", async () => {
    const user = userEvent.setup();
    render(<div dir="rtl" style={{ direction: "rtl" }}><Calendar today={today} /></div>);
    focusDay();
    await user.keyboard("{ArrowLeft}");
    expect(focused()).toBe("Thursday, March 19, 2026");
  });

  test("PageDown from the 31st lands on the last day of a shorter month", async () => {
    const user = userEvent.setup();
    render(<Calendar today={today} defaultValue={day("2026-01-31")} />);
    focusDay();
    await user.keyboard("{PageDown}");
    expect(focused()).toBe("Saturday, February 28, 2026");
  });

  test("picks with Enter, but not outside min and max or on a blocked day", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Calendar today={today} min={day("2026-03-17")} max={day("2026-03-20")} isDisabled={(d) => d.getDate() === 19} onChange={onChange} />);
    focusDay();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard("{PageDown}");
    expect(focused()).toBe("Friday, March 20, 2026"); // clamped to max
    await user.keyboard("{Enter}");
    expect(toISODate(onChange.mock.lastCall![0])).toBe("2026-03-20");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Next month" }).disabled).toBe(true);
  });

  test("a range sorts its ends, whichever is clicked first", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Calendar mode="range" today={today} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Friday, March 20, 2026" }));
    expect(onChange.mock.lastCall![0].to).toBeUndefined();
    await user.click(screen.getByRole("button", { name: "Tuesday, March 10, 2026" }));
    const { from, to } = onChange.mock.lastCall![0];
    expect([toISODate(from), toISODate(to)]).toEqual(["2026-03-10", "2026-03-20"]);
  });
});

test("DatePicker opens on the chosen day, submits ISO and gives focus back", async () => {
  const user = userEvent.setup();
  render(<DatePicker aria-label="Start" name="start" today={today} defaultValue={day("2026-03-10")} />);
  const field = screen.getByRole("button", { name: "Start" });
  await user.click(field);
  expect(focused()).toBe("Tuesday, March 10, 2026");
  await user.keyboard("{ArrowRight}{Enter}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.querySelector<HTMLInputElement>("input[name=start]")?.value).toBe("2026-03-11");
  await waitFor(() => expect(document.activeElement).toBe(field));
});

test("parseISODate accepts real dates only", () => {
  expect(toISODate(day("2028-02-29"))).toBe("2028-02-29");
  for (const bad of ["2026-02-29", "2026-13-01", "2026-1-1", "", "tomorrow"]) expect(parseISODate(bad), bad).toBeNull();
});

test("formatRange adds the year only when it isn't this one", () => {
  const plain = (a: string, b: string) => formatRange({ from: day(a), to: day(b) }, "en-US", today).replace(/\s/g, " ");
  expect(plain("2026-03-01", "2026-03-14")).toBe("Mar 1 – 14");
  expect(plain("2026-03-01", "2026-03-01")).toBe("Mar 1");
  expect(plain("2025-12-30", "2026-01-02")).toContain("2025");
});
