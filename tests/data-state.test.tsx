// Loading and empty states: Stat, AutoGrid's entrance and DataState.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { AmoProvider, AutoGrid, DataState, Empty, Stat } from "amo-ui";
import { expectAccessible } from "./axe";

const lines = (el: Element) => [...el.querySelectorAll(".amo-stat > *")].map((line) => [...line.classList].find((c) => c.startsWith("amo-stat__")));

test("a loading Stat keeps every line it was given a prop for, also undefined ones", () => {
  const trend = [1, 2, 3];
  const { container, rerender } = render(<Stat label="Messages" loading value={undefined} delta={undefined} note={undefined} spark={undefined} />);
  const before = lines(container);
  expect(screen.getByText("Loading")).not.toBeNull();
  expect(container.firstElementChild!.getAttribute("aria-busy")).toBe("true");
  rerender(<Stat label="Messages" value="48" delta="+1" note="Now" spark={trend} />);
  expect(lines(container)).toEqual(before);
  expect(screen.queryByText("Loading")).toBeNull();
  expect(container.firstElementChild!.hasAttribute("aria-busy")).toBe(false);
});

test("a loading Stat draws no line for what is missing or null", () => {
  const { container } = render(<Stat label="Messages" loading value={undefined} delta={null} />);
  expect(lines(container)).toEqual(["amo-stat__value", "amo-stat__label"]);
});

test("a Stat with href is one link, through the app's router", async () => {
  const { container } = render(
    <AmoProvider renderLink={({ href, ...rest }) => <a {...rest} href={`/app${href}`} />}>
      <Stat href="/voice" label="Voice" value="214" note="3 in voice now" compare={{ value: "190", label: "Last week", currentLabel: "This week" }} />
    </AmoProvider>,
  );
  expect(screen.getByRole("link").getAttribute("href")).toBe("/app/voice");
  expect(screen.getByRole("link").textContent).toBe("214This week190Last weekVoice3 in voice now");
  await expectAccessible(container);
});

test("AutoGrid writes every step, so a nested grid never inherits one", () => {
  const { container, rerender } = render(<AutoGrid cols={{ base: 2, lg: 5 }} />);
  const steps = () => ["base", "md", "lg"].map((s) => (container.firstElementChild as HTMLElement).style.getPropertyValue(`--cols-${s}`));
  expect(steps()).toEqual(["2", "2", "5"]);
  rerender(<AutoGrid cols={3} />);
  expect(steps()).toEqual(["3", "3", "3"]);
  rerender(<AutoGrid />);
  expect(steps()).toEqual(["", "", ""]);
});

test("AutoGrid animates its children only when it first appears", () => {
  vi.useFakeTimers();
  const { container, rerender } = render(<AutoGrid stagger><i /></AutoGrid>);
  const entering = () => container.firstElementChild!.classList.contains("amo-stagger");
  expect(entering()).toBe(true);
  act(() => vi.advanceTimersByTime(1000));
  expect(entering()).toBe(false);
  rerender(<AutoGrid stagger><i /><i /></AutoGrid>);
  expect(entering()).toBe(false);
  vi.useRealTimers();
});

type Props = { status: "pending" | "loading" | "error" | "success"; data?: string[]; onRetry?: () => void };
const View = (props: Props) => (
  <DataState error={new Error("Too slow")} empty={<Empty title="No members" />} loading={<p>Skeleton</p>} {...props}>
    {(members: string[]) => <p>{members.join(", ")}</p>}
  </DataState>
);

test("DataState goes from loading to an error, back, and to the content", async () => {
  const retry = vi.fn();
  const { container, rerender } = render(<View status="pending" data={undefined} onRetry={retry} />);
  expect(screen.getByRole("status").textContent).toBe("Loading");
  screen.getByText("Skeleton");
  rerender(<View status="error" data={undefined} onRetry={retry} />);
  expect(screen.getByRole("status").textContent).toBe("");
  expect(screen.getByRole("alert").textContent).toContain("Too slow");
  await expectAccessible(container);
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledExactlyOnceWith();
  rerender(<View status="success" data={["Marisa", "Reimu"]} />);
  screen.getByText("Marisa, Reimu");
});

test.each(["loading", "error"] as const)("with data on screen, %s keeps it there", (status) => {
  render(<View status={status} data={["Marisa"]} />);
  screen.getByText("Marisa");
  expect(screen.queryByRole("alert")).toBeNull();
});

test("an empty list shows the empty state, and isEmpty decides over it", () => {
  const { rerender } = render(<View status="success" data={[]} />);
  screen.getByText("No members");
  rerender(<DataState status="success" data={["x"]} isEmpty empty="Nothing">Content</DataState>);
  screen.getByText("Nothing");
});

test("without data, a failed refetch keeps the content, but a failed new load doesn't", () => {
  const ui = (status: Props["status"]) => <DataState status={status} error="Offline">{() => <p>Content</p>}</DataState>;
  const { rerender } = render(ui("success"));
  rerender(ui("error"));
  screen.getByText("Content");
  rerender(ui("pending"));
  expect(screen.queryByText("Content")).toBeNull();
  rerender(ui("error"));
  screen.getByText("Offline");
});

test("an element as the error replaces the whole message", () => {
  render(<DataState status="error" error={<p>Custom</p>} onRetry={() => {}}>x</DataState>);
  screen.getByText("Custom");
  expect(screen.queryByRole("button")).toBeNull();
});
