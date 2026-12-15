// Chip: its remove button, its name, and where focus goes when a chip leaves.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { Chip } from "amo-ui";
import { expectAccessible } from "./axe";

const user = userEvent.setup();

test("the icon is hidden, the value and text are read, and the remove button is named after the text", async () => {
  const remove = vi.fn();
  const { container } = render(<Chip icon="⚑" value="+1" valueTone="ok" onRemove={remove}>Reputation</Chip>);
  expect(container.querySelector(".amo-chip__icon")!.getAttribute("aria-hidden")).toBe("true");
  expect(container.querySelector(".amo-chip__value--ok")!.textContent).toBe("+1");
  await user.click(screen.getByRole("button", { name: "Remove Reputation" }));
  expect(remove).toHaveBeenCalledOnce();
  await expectAccessible(container);
});

test("removeLabel names the button when the text isn't plain", () => {
  render(<Chip onRemove={() => {}} removeLabel="Remove the design filter"><b>Design</b></Chip>);
  expect(screen.getByRole("button", { name: "Remove the design filter" })).not.toBeNull();
});

test("without onRemove there is no button", () => {
  render(<Chip>Design</Chip>);
  expect(screen.queryByRole("button")).toBeNull();
});

function Filters() {
  const [on, setOn] = useState(["a", "b", "c"]);
  return <div>{on.map((f) => <Chip key={f} onRemove={() => setOn((all) => all.filter((x) => x !== f))}>{f}</Chip>)}</div>;
}

test("removing a chip by keyboard moves focus to the next chip, then to the one before", async () => {
  render(<Filters />);
  screen.getByRole("button", { name: "Remove b" }).focus();
  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove c" }));
  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove a" }));
});
