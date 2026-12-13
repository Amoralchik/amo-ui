import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Dialog, ToastProvider, toast, useToast } from "amo-ui";
import { expectAccessible } from "./axe";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  act(() => toast.dismiss());
  act(() => vi.runAllTimers());
  vi.useRealTimers();
});

const toasts = () => screen.queryAllByRole("listitem").concat(screen.queryAllByRole("alert"));
const titles = () => [...document.querySelectorAll(".amo-toast__title")].map((el) => el.textContent);
const timer = () => document.querySelector(".amo-toast__timer");
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

test("a call from a plain function shows, gets replaced in place and goes away", () => {
  render(<ToastProvider />);
  let id = "";
  act(() => { id = toast.busy("Uploading…"); toast("Other"); });
  expect(titles()).toEqual(["Uploading…", "Other"]);
  expect(toasts()[0]!.textContent).toContain("Initializing");
  expect(document.querySelectorAll(".amo-toast__timer")).toHaveLength(1); // none on the busy one
  act(() => void toast.ok("Uploaded", { id }));
  expect(titles()).toEqual(["Uploaded", "Other"]);
  expect(document.querySelectorAll(".amo-toast__timer")).toHaveLength(2);
  act(() => toast.dismiss(id));
  wait(200);
  expect(titles()).toEqual(["Other"]);
});

test("every way to call it", () => {
  render(<ToastProvider max={9} />);
  act(() => {
    toast("Plain");
    toast("With a tone", { tone: "warn" });
    toast({ title: "Object", tone: "info" });
    toast(<b>Element</b>);
    toast.fault("Fault", { description: "Why" });
  });
  expect(titles()).toEqual(["Plain", "With a tone", "Object", "Element", "Fault"]);
  expect([...document.querySelectorAll(".amo-toast__state")].map((el) => el.textContent)).toEqual(["[ Note ]", "[ Caution ]", "[ Notice ]", "[ Note ]", "[ Fault ]"]);
  expect(screen.getByRole("alert").textContent).toContain("Why");
});

test("useToast() shares the list", () => {
  let hook!: ReturnType<typeof useToast>;
  function App() { hook = useToast(); return null; }
  render(<ToastProvider><App /></ToastProvider>);
  act(() => { hook.toast({ title: "Hook", id: "a" }); toast("Import"); });
  expect(titles()).toEqual(["Hook", "Import"]);
  act(() => toast.dismiss("a"));
  wait(200);
  act(() => hook.dismiss());
  wait(200);
  expect(titles()).toEqual([]);
});

test("calls wait for the provider, strict mode included", () => {
  toast("Early");
  toast("Dropped again", { id: "x" });
  toast.dismiss("x");
  render(<StrictMode><ToastProvider /></StrictMode>);
  expect(titles()).toEqual(["Early"]);
});

test("toasts that were shown don't come back with the next provider", () => {
  const { unmount } = render(<ToastProvider />);
  act(() => void toast.fault("Old"));
  unmount();
  toast("Raised in between");
  render(<ToastProvider />);
  expect(titles()).toEqual(["Raised in between"]);
});

test("two providers show a toast once, and the other takes over", () => {
  const first = render(<ToastProvider label="First" />);
  const second = render(<ToastProvider label="Second" />);
  act(() => void toast("Once"));
  expect(titles()).toEqual(["Once"]);
  expect(screen.getByRole("region").getAttribute("aria-label")).toBe("Second");
  second.unmount();
  expect(screen.getByRole("region").getAttribute("aria-label")).toBe("First");
  first.unmount();
});

test("max keeps the newest", () => {
  const { rerender } = render(<ToastProvider max={2} />);
  act(() => { toast("1"); toast("2"); toast("3"); });
  expect(titles()).toEqual(["2", "3"]);
  rerender(<ToastProvider max={1} />);
  expect(titles()).toEqual(["3"]);
});

test("a replacement gets a new countdown", () => {
  render(<ToastProvider />);
  act(() => void toast("Saved", { id: "s" }));
  const old = timer()!;
  act(() => void toast("Saved again", { id: "s" }));
  expect(timer()).not.toBe(old);
  expect(timer()).not.toBeNull();
});

test("a toast on its way out can be replaced", () => {
  render(<ToastProvider />);
  act(() => { toast("Saving", { id: "s" }); toast.dismiss("s"); toast("Saved", { id: "s" }); });
  wait(1000);
  expect(titles()).toEqual(["Saved"]);
});

test("the action dismisses its toast, or replaces it", () => {
  render(<ToastProvider />);
  act(() => void toast.fault("Failed", { id: "s", action: { label: "Retry", onClick: () => toast.busy("Retrying", { id: "s" }) } }));
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  wait(1000);
  expect(titles()).toEqual(["Retrying"]);
});

test("the state label can be left out, per toast and for all", async () => {
  const { rerender } = render(<ToastProvider />);
  act(() => { toast.ok("Saved", { state: null }); toast.ok("Sent"); });
  const states = () => [...document.querySelectorAll(".amo-toast__state")].map((el) => el.textContent);
  expect(states()).toEqual(["[ Stable ]"]);
  rerender(<ToastProvider stateLabels={false} />);
  act(() => void toast.ok("Live", { state: "On air" }));
  expect(states()).toEqual(["[ On air ]"]);
  vi.useRealTimers();
  await expectAccessible();
  vi.useFakeTimers();
});

test("without a provider it warns, once, and not if one mounts soon", async () => {
  vi.resetModules();
  const fresh = await import("../src/toast-store");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  fresh.toast("Lost");
  fresh.toast("Lost too");
  expect(warn).not.toHaveBeenCalled();
  vi.advanceTimersByTime(5000);
  expect(warn).toHaveBeenCalledOnce();

  vi.resetModules();
  const other = await import("../src/toast-store");
  other.toast("Early");
  other.toastStore.mount({ max: 4 });
  vi.advanceTimersByTime(5000);
  expect(warn).toHaveBeenCalledOnce();
  warn.mockRestore();
});

describe("with a modal dialog open", () => {
  const host = () => document.querySelector(".amo-toaster-host")!;
  const tick = () => act(async () => {}); // MutationObserver reports in a microtask
  const app = (open: string[], removed = false) => (
    <ToastProvider>
      {["One", "Two"].map((name) => !(removed && !open.includes(name)) && (
        <Dialog key={name} open={open.includes(name)} onOpenChange={() => {}} title={name}>text</Dialog>
      ))}
    </ToastProvider>
  );
  const home = () => host().parentElement!.querySelector(":scope > .amo-dialog__body h2")?.textContent ?? host().parentElement!.tagName;

  test.each([false, true])("toasts move into the newest one and back, same elements (dialogs unmounted: %s)", async (removed) => {
    const { rerender } = render(app([], removed));
    act(() => void toast.fault("Failed", { id: "f" }));
    const item = document.querySelector(".amo-toast")!;
    const seen = [home()];
    for (const open of [["Two"], ["Two", "One"], ["Two"], []]) {
      rerender(app(open, removed));
      await tick();
      seen.push(home());
      expect(document.querySelector(".amo-toast")).toBe(item);
      expect(item.isConnected).toBe(true);
    }
    expect(seen).toEqual(["BODY", "Two", "One", "Two", "BODY"]);
    expect(host().hasAttribute("popover")).toBe(false);
  });

  test("a provider that mounts later finds the open dialog", async () => {
    render(<Dialog open onOpenChange={() => {}} title="One">text</Dialog>);
    render(<ToastProvider />);
    act(() => void toast("Hello"));
    expect(home()).toBe("One");
    vi.useRealTimers();
    await expectAccessible();
    vi.useFakeTimers();
  });

  test("the host leaves with its provider", () => {
    const { unmount } = render(<ToastProvider />);
    unmount();
    expect(document.querySelector(".amo-toaster-host")).toBeNull();
  });
});
