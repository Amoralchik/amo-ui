import { afterEach, beforeEach, expect, vi } from "vitest";

// The server-render tests run without a DOM.
if (typeof document !== "undefined") {
  await import("../src/test-setup");
  const { cleanup, configure } = await import("@testing-library/react");
  configure({ getElementError: (message) => new Error(message?.split("\n")[0]) }); // no DOM dump
  afterEach(cleanup);
}

// React reports bad nesting, missing keys, unknown props and unwrapped updates through console.error.
// None of those may come from the library.
beforeEach(() => {
  const error = vi.spyOn(console, "error");
  return () => {
    const calls = error.mock.calls.map((c) => c.map(String).join(" "));
    error.mockRestore();
    expect(calls, "console.error was called").toEqual([]);
  };
});
