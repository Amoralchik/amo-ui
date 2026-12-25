import { StrictMode, useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Button, Dialog, Popover, SearchList, type ListEntry, type ListOption, type SearchListProps } from "amo-ui";
import { expectAccessible } from "./axe";

const role = screen.getByRole;
const box = () => role<HTMLInputElement>("combobox");
const rows = () => screen.queryAllByRole("option").map((o) => o.querySelector(".amo-listbox__text")!.textContent);
/** The highlighted option, as screen readers find it. It has to be the one that looks highlighted. */
const lit = () => {
  const id = box().getAttribute("aria-activedescendant");
  const marked = document.querySelectorAll("[data-active]");
  expect([...marked].map((el) => el.id)).toEqual(id ? [id] : []);
  return id ? document.getElementById(id)!.querySelector(".amo-listbox__text")!.textContent : null;
};
const named = (...names: string[]): ListOption[] => names.map((n) => ({ value: n.toLowerCase(), label: n }));
const list = (props: Partial<SearchListProps> = {}) => <SearchList label="Search members" options={[]} onPick={() => {}} {...props} />;

/** As in an app: a button, a Popover and a pick that closes it. */
function Picker({ onPick, ...props }: Partial<SearchListProps>) {
  const [open, setOpen] = useState(false);
  return (
    <Popover flush label="Add member" open={open} onOpenChange={setOpen} trigger={<Button>Add member</Button>}>
      {list({ ...props, onPick: (v) => { onPick?.(v); setOpen(false); } })}
    </Popover>
  );
}
const trigger = () => role("button", { name: "Add member" });

test.each([["", false], [" in StrictMode", true]])("in a Popover%s: focus goes to the field, Enter picks, focus goes back", async (_, strict) => {
  const user = userEvent.setup();
  const onPick = vi.fn();
  render(<Picker options={named("Amo", "Cirno", "Marisa")} onPick={onPick} />, { wrapper: strict ? StrictMode : undefined });
  await user.click(trigger());
  expect(document.activeElement).toBe(box());
  expect(box().getAttribute("aria-controls")).toBe(role("listbox", { name: "Search members" }).id);
  await expectAccessible();
  await user.keyboard("ir");
  expect(rows()).toEqual(["Cirno"]);
  await user.keyboard("{Enter}");
  expect(onPick).toHaveBeenCalledExactlyOnceWith("cirno");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(document.activeElement).toBe(trigger());
  await user.click(trigger());
  expect(box().value).toBe("");
  await user.click(role("option", { name: "Marisa" }));
  expect(onPick).toHaveBeenLastCalledWith("marisa");
  expect(document.activeElement).toBe(trigger());
});

test("a click outside keeps focus where the user put it", async () => {
  const user = userEvent.setup();
  render(<><Picker options={named("Amo")} /><Button>Other</Button></>);
  await user.click(trigger());
  await user.click(role("button", { name: "Other" }));
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(document.activeElement).toBe(role("button", { name: "Other" }));
});

test("the highlight starts on the chosen option; arrows wrap and skip disabled ones", async () => {
  const user = userEvent.setup();
  render(list({ value: "b", options: [{ value: "x", label: "X", disabled: true }, ...named("A", "B", "C")] }));
  expect(lit()).toBe("B");
  expect(role("option", { selected: true }).textContent).toBe("✓B");
  await user.click(box());
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(lit()).toBe("A");
  await user.keyboard("{ArrowUp}");
  expect(lit()).toBe("C");
  await user.keyboard("a");
  expect(lit()).toBe("A");
  await user.keyboard("{Backspace}");
  expect(lit()).toBe("B");
});

test("results that arrive don't move the highlight; a new query does", async () => {
  const user = userEvent.setup();
  const onPick = vi.fn();
  const props = { filter: false, onPick } as const;
  const { rerender } = render(list({ ...props, options: named("Omen", "Memes"), loading: true }));
  await user.type(box(), "me");
  await user.keyboard("{ArrowDown}");
  expect(lit()).toBe("Memes");
  rerender(list({ ...props, options: named("Members", "Menu", "Memes", "Omen") }));
  expect(lit()).toBe("Memes");
  await user.keyboard("{Enter}");
  expect(onPick).toHaveBeenCalledExactlyOnceWith("memes");
  await user.keyboard("n");
  expect(lit()).toBe("Members"); // the app filters, so the first one it shows
  rerender(list({ ...props, options: named("Menu") })); // the highlighted one is gone
  expect(lit()).toBe("Menu");
});

test("only a pointer that moves takes the highlight", () => {
  render(list({ options: named("A", "B") }));
  const b = role("option", { name: "B" });
  fireEvent.pointerMove(b, { clientX: 5, clientY: 5 }); // the list opened under it
  fireEvent.pointerMove(b, { clientX: 5, clientY: 5 });
  expect(lit()).toBe("A");
  fireEvent.pointerMove(b, { clientX: 6, clientY: 5 });
  expect(lit()).toBe("B");
});

test("groups without a match go, and separators only stay between options", async () => {
  const user = userEvent.setup();
  const line = { type: "separator" } as const;
  const { container } = render(list({
    options: [
      line, ...named("Everyone"), line, line,
      { type: "group", label: "Text", options: named("general", "memes") }, line,
      { type: "group", label: "Voice", options: named("lounge", "general voice") }, line, ...named("New channel"), line,
    ],
  }));
  /** The list as drawn: options, headings in brackets, and lines. */
  const drawn = () => [...container.querySelectorAll(".amo-listbox__text, .amo-listbox__heading, .amo-listbox__separator")]
    .map((el) => (el.matches(".amo-listbox__separator") ? "--" : el.matches(".amo-listbox__heading") ? `[${el.textContent}]` : el.textContent));
  expect(drawn()).toEqual(["Everyone", "--", "[Text]", "general", "memes", "--", "[Voice]", "lounge", "general voice", "--", "New channel"]);
  await user.type(box(), "general");
  expect(drawn()).toEqual(["[Text]", "general", "--", "[Voice]", "general voice"]);
  expect(within(role("group", { name: "Voice" })).getAllByRole("option")).toHaveLength(1);
  await expectAccessible(container);
  await user.clear(box());
  await user.type(box(), "ne");
  expect(drawn()).toEqual(["Everyone", "--", "[Text]", "general", "--", "[Voice]", "general voice", "--", "New channel"]);
  await user.keyboard("{ArrowUp}");
  expect(lit()).toBe("New channel");
  await user.clear(box());
  await user.type(box(), "every");
  expect(drawn()).toEqual(["Everyone"]);
});

test("custom matching gets the option and the query", async () => {
  const user = userEvent.setup();
  render(list({ options: named("Amo", "Cirno"), filter: (o, q) => o.value.startsWith(q) }));
  await user.type(box(), "c");
  expect(rows()).toEqual(["Cirno"]);
  await user.type(box(), "x");
  expect(rows()).toEqual([]);
});

test("the typed text can be a choice, whatever it is", async () => {
  const user = userEvent.setup();
  const onPick = vi.fn();
  function Free() {
    const [query, setQuery] = useState("");
    return list({ query, onQueryChange: setQuery, filter: false, onPick, options: [
      { type: "group", label: "Models", options: named("Atlas") }, { type: "separator" },
      ...(query ? [{ value: query, label: `Use ${query}` }] : []),
    ] });
  }
  render(<Free />);
  await user.type(box(), "g0"); // must not collide with a key of ours
  await user.keyboard("{ArrowDown}{Enter}");
  expect(onPick).toHaveBeenCalledExactlyOnceWith("g0");
});

test("Enter never submits the form around it, and picks nothing without an option that can be picked", async () => {
  const user = userEvent.setup();
  const onPick = vi.fn(), onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
  const form = (options: ListEntry[]) => <form onSubmit={onSubmit}>{list({ options, onPick })}<button>Save</button></form>;
  const { rerender } = render(form([]));
  await user.click(box());
  await user.keyboard("{Enter}{ArrowDown}{ArrowUp}{Enter}");
  expect(lit()).toBeNull();
  rerender(form([{ value: "x", label: "X", disabled: true }, { value: "y", label: "Y", disabled: true }]));
  await user.keyboard("{Enter}{ArrowDown}{ArrowUp}{Enter}");
  expect(lit()).toBeNull();
  await user.click(role("option", { name: "X" }));
  expect(onPick).not.toHaveBeenCalled();
  rerender(form(named("A")));
  await user.keyboard("{Enter}");
  expect(onPick).toHaveBeenCalledExactlyOnceWith("a");
  expect(onSubmit).not.toHaveBeenCalled();
});

test("Enter that belongs to an input method, or is still held from the button, picks nothing", () => {
  const onPick = vi.fn();
  render(list({ options: named("A", "B"), onPick }));
  fireEvent.keyDown(box(), { key: "Enter", isComposing: true });
  fireEvent.keyDown(box(), { key: "Enter", keyCode: 229 });
  fireEvent.keyDown(box(), { key: "ArrowDown", isComposing: true });
  fireEvent.keyDown(box(), { key: "Enter", repeat: true });
  expect(onPick).not.toHaveBeenCalled();
  expect(lit()).toBe("A");
});

test("loading keeps the options, and stands in for the empty text", async () => {
  const { container, rerender } = render(list({ options: named("A"), loading: true }));
  expect([rows(), role("status").textContent]).toEqual([["A"], "Loading"]);
  expect(role("listbox").getAttribute("aria-busy")).toBe("true");
  await expectAccessible(container);
  rerender(list({ loading: true }));
  expect(role("status").textContent).toBe("Loading");
  await expectAccessible(container);
  rerender(list());
  expect(role("status").textContent).toBe("No matches");
  expect(role("listbox").hasAttribute("aria-busy")).toBe(false);
  await expectAccessible(container);
  rerender(list({ empty: null }));
  expect(role("status").textContent).toBe("");
});

test("a Retry button in `empty` works by Tab and click, and hands focus back to the field", async () => {
  const user = userEvent.setup();
  function Flaky() {
    const [state, setState] = useState<"failed" | "loading">("failed");
    return <Picker loading={state === "loading"} empty={<>No connection <Button onClick={() => setState("loading")}>Retry</Button></>} />;
  }
  render(<Flaky />);
  await user.click(trigger());
  await expectAccessible();
  expect(role("listbox").contains(role("button", { name: "Retry" }))).toBe(false);
  await user.tab();
  expect(document.activeElement).toBe(role("button", { name: "Retry" }));
  await user.keyboard("{Enter}");
  expect(role("status").textContent).toBe("Loading");
  expect(document.activeElement).toBe(box());
});

test("in a Dialog, Esc closes only the Popover", async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  render(<Dialog open title="Roles" onOpenChange={onOpenChange}><Picker options={named("Amo")} /></Dialog>);
  await user.click(trigger());
  expect(document.activeElement).toBe(box());
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(role("dialog", { name: "Roles" })).toHaveProperty("open", true);
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(trigger());
  await user.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenCalledOnce();
});
