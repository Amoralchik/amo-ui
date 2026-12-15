import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Button, Dialog, DropdownMenu, IconButton, Sidebar, AppShell, Tooltip, Truncate } from "amo-ui";
import { expectAccessible } from "./axe";

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); });
afterEach(() => { vi.useRealTimers(); });

const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const tip = () => screen.queryByRole("tooltip");
const button = (name: string) => screen.getByRole("button", { name });

test("opens after the delay on hover, and stays while the pointer is on the tip", async () => {
  const user = setup();
  render(<Tooltip content="Hint" delay={400}><Button>Save</Button></Tooltip>);
  await user.hover(button("Save"));
  wait(300);
  expect(tip()).toBeNull();
  wait(150);
  expect(tip()?.textContent).toBe("Hint");
  await user.hover(tip()!);
  wait(500);
  expect(tip()).not.toBeNull();
  await user.unhover(tip()!);
  wait(150);
  expect(tip()).toBeNull();
});

test("opens on Tab, closes on Esc and on blur, and describes its trigger all along", async () => {
  const user = setup();
  render(<><Tooltip content="Hint" shortcut="Ctrl S"><Button>Save</Button></Tooltip><Button>Next</Button></>);
  expect(document.getElementById(button("Save").getAttribute("aria-describedby")!)?.textContent).toBe("Hint Ctrl S");
  await user.tab();
  wait(0);
  expect(tip()).not.toBeNull();
  await expectAccessible();
  await user.keyboard("{Escape}");
  expect(tip()).toBeNull();
  expect(document.activeElement).toBe(button("Save"));
  await user.tab();
  await user.tab({ shift: true });
  wait(0);
  expect(tip()).not.toBeNull();
  await user.tab();
  wait(0);
  expect(tip()).toBeNull();
});

test.each(["{Enter}{Escape}", "{ArrowDown}{Enter}", "{Enter}{Enter}"])("a menu used with %s doesn't open its trigger's tooltip", async (keys) => {
  const user = setup();
  render(<DropdownMenu trigger={<Tooltip content="Hint"><Button>Menu</Button></Tooltip>} items={[{ label: "One", onSelect: () => {} }]} />);
  await user.tab();
  wait(0);
  expect(tip()).not.toBeNull();
  await user.keyboard(keys.slice(0, keys.indexOf("}") + 1));
  expect(screen.getByRole("menu")).toBeTruthy();
  await user.keyboard(keys.slice(keys.indexOf("}") + 1));
  wait(500);
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(button("Menu"));
  expect(tip()).toBeNull();
});
test("a dialog that closes doesn't open it, and a click hides it", async () => {
  const user = setup();
  const onOpenChange = vi.fn();
  const ui = (open: boolean) => <><Tooltip content="Hint"><Button onClick={() => onOpenChange(true)}>Open</Button></Tooltip><Dialog title="Dialog" open={open} onOpenChange={onOpenChange} /></>;
  const { rerender } = render(ui(false));
  await user.hover(button("Open"));
  wait(300);
  expect(tip()).not.toBeNull();
  await user.click(button("Open"));
  expect(tip()).toBeNull();
  rerender(ui(true));
  await user.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason: "escape" }));
  rerender(ui(false));
  wait(500);
  expect(tip()).toBeNull();
});

test("Esc hides the tooltip first, the dialog around it second", async () => {
  const user = setup();
  const onOpenChange = vi.fn();
  render(<Dialog open title="Dialog" onOpenChange={onOpenChange}><Tooltip content="Hint"><Button>Save</Button></Tooltip></Dialog>);
  await user.tab();
  wait(0);
  expect(tip()).not.toBeNull();
  await user.keyboard("{Escape}");
  expect(tip()).toBeNull();
  expect(onOpenChange).not.toHaveBeenCalled();
  await user.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: "escape" }));
});

test("a tap opens a hint on text, not on a control, and a tap elsewhere closes it", async () => {
  const user = setup();
  render(<><Tooltip content="Average"><span>avg</span></Tooltip><Tooltip content="Hint"><Button>Save</Button></Tooltip><p>Elsewhere</p></>);
  const tap = (target: Element) => user.pointer([{ keys: "[TouchA]", target }]);
  await tap(button("Save"));
  wait(500);
  expect(tip()).toBeNull();
  await tap(screen.getByText("avg"));
  wait(500);
  expect(tip()?.textContent).toBe("Average");
  await tap(screen.getByText("Elsewhere"));
  expect(tip()).toBeNull();
  await tap(screen.getByText("avg"));
  wait(0);
  await tap(screen.getByText("avg"));
  wait(0);
  expect(tip()).toBeNull();
});

test("only a trigger with nothing focusable becomes a tab stop", () => {
  render(
    <>
      <Tooltip content="x"><span>text</span></Tooltip><Tooltip content="x" focusable={false}><span>decoration</span></Tooltip>
      <Tooltip content="x"><Button>button</Button></Tooltip><Tooltip content="x"><span data-testid="wrap"><Button>inner</Button></span></Tooltip>
      <Tooltip content="x"><span data-testid="off"><Button disabled>off</Button></span></Tooltip>
      <a href="/a"><Tooltip content="x"><span>in a link</span></Tooltip></a><Tooltip content="x"><span tabIndex={-1}>own</span></Tooltip>
    </>,
  );
  const stop = (el: Element) => el.getAttribute("tabindex");
  expect(stop(screen.getByText("text"))).toBe("0");
  expect(stop(screen.getByText("own"))).toBe("-1");
  expect(stop(screen.getByTestId("off"))).toBe("0"); // a disabled button can't take focus
  for (const el of [screen.getByText("decoration"), button("button"), screen.getByTestId("wrap"), screen.getByText("in a link")]) expect(stop(el)).toBeNull();
});

test.each([null, undefined, false, ""])("content %j leaves the child alone, and keeps its focus when it changes", async (content) => {
  const user = setup();
  const ui = (hint: typeof content | "Hint") => <Tooltip content={hint}><Button>Save</Button></Tooltip>;
  const { rerender, container } = render(ui(content));
  expect(container.innerHTML).toBe(`<button type="button" class="amo-btn">Save</button>`);
  await user.tab();
  rerender(ui("Hint"));
  expect(document.activeElement).toBe(button("Save"));
});

test("one tooltip at a time, and IconButton loses its native one", async () => {
  const user = setup();
  render(<><Tooltip content="First"><Button>a</Button></Tooltip><Tooltip content="Second"><IconButton label="b" icon="+" /></Tooltip></>);
  expect(button("b").hasAttribute("title")).toBe(false);
  await user.tab();
  wait(0);
  await user.hover(button("b"));
  wait(300);
  expect(tip()?.textContent).toBe("Second");
});

test("the folded sidebar names its links", async () => {
  const user = setup();
  render(<AppShell defaultCollapsed sidebar={<Sidebar groups={[{ id: "a", items: [{ href: "/a", label: "Overview" }] }]} />}>x</AppShell>);
  const shown = () => document.querySelector(".amo-tooltip:not([hidden])")?.textContent;
  expect(shown()).toBeUndefined();
  await user.hover(screen.getByRole("link", { name: "Overview" }));
  wait(0);
  expect(shown()).toBe("Overview");
});

test("Truncate shows the full text only when it is cut", async () => {
  const user = setup();
  const width = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(0);
  const onPointerEnter = vi.fn();
  const ui = (text: string) => <Truncate onPointerEnter={onPointerEnter}>{text}</Truncate>;
  const { rerender } = render(ui("short"));
  await user.hover(screen.getByText("short"));
  wait(300);
  expect(document.querySelector(".amo-tooltip")).toBeNull();
  expect(screen.getByText("short").hasAttribute("tabindex")).toBe(false);

  width.mockReturnValue(300);
  rerender(ui("a much longer text"));
  const text = screen.getByText("a much longer text");
  expect(text.tabIndex).toBe(0);
  fireEvent.pointerLeave(text);
  await user.tab();
  wait(0);
  expect(document.querySelector(".amo-tooltip")?.textContent).toBe("a much longer text");
  expect(onPointerEnter).toHaveBeenCalled();
  await expectAccessible();
  width.mockRestore();
});
