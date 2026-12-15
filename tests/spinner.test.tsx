// Spinner: its two shapes, and what a screen reader hears.
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Spinner } from "amo-ui";
import { expectAccessible } from "./axe";

test("blocks draw four cells, dots three, and both say Loading", async () => {
  const { container } = render(<><Spinner /><Spinner variant="dots" size="lg" tone="accent" /></>);
  const [blocks, dots] = screen.getAllByRole("status");
  expect(blocks!.querySelectorAll("i")).toHaveLength(4);
  expect(dots!.querySelectorAll("i")).toHaveLength(3);
  expect(dots!.className).toBe("amo-spinner amo-spinner--dots amo-spinner--lg amo-spinner--accent");
  expect(dots!.textContent).toBe("Loading");
  await expectAccessible(container);
});

test("label={null} hides the dots from screen readers", () => {
  const { container } = render(<p><Spinner variant="dots" label={null} /> Rem is typing</p>);
  expect(screen.queryByRole("status")).toBeNull();
  expect(container.querySelector(".amo-spinner")!.getAttribute("aria-hidden")).toBe("true");
});
