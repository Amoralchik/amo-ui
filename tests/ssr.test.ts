// @vitest-environment node
// Renders every example the way a server does, without a DOM, then hydrates the markup in jsdom.
import { JSDOM } from "jsdom";
import { act } from "react";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { examples } from "./examples";

const rendered = examples.map(([name, element]) => {
  try { return { name, element, html: renderToString(element) }; } catch (error) { return { name, element, error }; }
});

test.each(rendered)("$name renders on the server", ({ html, error }) => {
  expect(error).toBeUndefined();
  expect(html).toBeTruthy();
});

test("the examples hydrate without a mismatch", async () => {
  const { window } = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
  Object.assign(globalThis, { window, Event: window.Event, EventTarget: window.EventTarget, IS_REACT_ACT_ENVIRONMENT: true });
  // Copy the DOM onto the global object, like Vitest's own jsdom environment does.
  const expose = () => {
    for (const key of Object.getOwnPropertyNames(window)) {
      if (!(key in globalThis)) Object.defineProperty(globalThis, key, { get: () => window[key as keyof typeof window], configurable: true });
    }
  };
  expose();
  await import("../src/test-setup");
  expose(); // and what test-setup added
  const { hydrateRoot } = await import("react-dom/client");

  const problems: string[] = [];
  for (const { name, element, html } of rendered) {
    const root = window.document.createElement("div");
    root.innerHTML = html ?? "";
    window.document.body.append(root);
    const app = await act(async () => hydrateRoot(root, element, {
      onRecoverableError: (e) => problems.push(`${name}: ${(e as Error).message}`),
    }));
    await act(async () => app.unmount());
    root.remove();
  }
  expect(problems).toEqual([]);
});
