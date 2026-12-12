import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Button, Theme } from "amo-ui";

test("Theme sets the density of its subtree, and Button takes xs", () => {
  render(<Theme density="compact" data-testid="scope"><Button size="xs">Go</Button></Theme>);
  expect(screen.getByTestId("scope")).toHaveProperty("dataset.density", "compact");
  expect(screen.getByRole("button").className).toContain("amo-btn--xs");
});

test("comfortable undoes everything compact sets", () => {
  const css = readFileSync("src/styles/tokens.css", "utf8");
  const block = (name: string) => [...css.match(new RegExp(`\\[data-density="${name}"\\] \\{([^}]+)`))![1]!.matchAll(/--[\w-]+/g)].map(String);
  expect(block("comfortable")).toEqual(block("compact"));
  expect(block("compact").length).toBeGreaterThan(10);
});
