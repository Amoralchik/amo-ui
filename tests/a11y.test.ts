import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { expectAccessible } from "./axe";
import { examples } from "./examples";

test.each(examples)("%s has no axe violations", async (_name, element) => {
  const { container } = render(element);
  expect(container.childElementCount).toBeGreaterThan(0);
  await expectAccessible(container);
});
