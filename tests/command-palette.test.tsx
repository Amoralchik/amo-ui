import { act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { CommandPalette, filterCommands, useCommandPalette, useRecentCommands, type Command, type CommandPaletteProps } from "amo-ui";
import { markMatches } from "../src/command-search";
import { expectAccessible } from "./axe";

const user = userEvent.setup();
beforeEach(() => localStorage.clear());

/* ============================================================
   Matching
   ============================================================ */
const named = (...labels: string[]): Command[] => labels.map((label) => ({ id: label, label }));
const find = (query: string, commands: Command[]) => filterCommands(commands, query).map((c) => c.label);

test("every word has to match, in any order", () => {
  const commands = named("Settings: server", "Settings: roles", "Server news");
  expect(find("server settings", commands)).toEqual(["Settings: server"]);
  expect(find("  SETTINGS   ser ", commands)).toEqual(["Settings: server"]);
  expect(find("server nothing", commands)).toEqual([]);
  expect(find("  ", commands)).toHaveLength(3);
});

test("ranks the label, its start, word starts, inside words, then keywords", () => {
  const commands: Command[] = [
    { id: "k", label: "Emoji", keywords: ["live reactions"] },
    ...named("Olives", "Go live", "Live now", "Live"),
  ];
  expect(find("live", commands)).toEqual(["Live", "Live now", "Go live", "Olives", "Emoji"]);
  expect(find("emoji react", commands)).toEqual(["Emoji"]); // one word in the label, one in the keywords
  expect(find("chat", named("Wechat", "Wechat: chat"))).toEqual(["Wechat: chat", "Wechat"]); // the better place counts
});

test("text that isn't English", () => {
  expect(find("сервера налаш", named("Ролі", "Налаштування сервера"))).toEqual(["Налаштування сервера"]);
  expect(find("ще", named("Площею", "Показати ще"))).toEqual(["Показати ще", "Площею"]);
  expect(find("cafe", named("Café"))).toEqual(["Café"]);
  expect(find("лед", named("Лёд"))).toEqual(["Лёд"]);
  expect(find("設定", named("サーバー設定"))).toEqual(["サーバー設定"]);
  expect(find("की", named("का"))).toEqual([]); // a vowel sign is not an accent
});

test("commands with always stay, after the matches", () => {
  const commands: Command[] = [{ id: "all", label: "Search everything", always: true }, ...named("Music", "Memes")];
  expect(find("mu", commands)).toEqual(["Music", "Search everything"]);
  expect(find("", commands)[0]).toBe("Search everything");
});

test.each([
  ["Settings: server", "ser set", "[Set]tings: [ser]ver"], ["Wechat: chat", "chat", "Wechat: [chat]"], ["Café noir", "cafe", "[Café] noir"],
  ["Cafe\u0301 noir", "cafe", "[Cafe\u0301] noir"], ["½ price", "price", "½ [price]"], ["🎵 Music", "mu", "🎵 [Mu]sic"], ["Emoji", "react", "Emoji"],
])("marks %s for %s", (label, query, expected) => {
  expect(markMatches(label, query).map((p) => (p.match ? `[${p.text}]` : p.text)).join("")).toBe(expected);
});

/* ============================================================
   The list
   ============================================================ */
const lit = () => screen.getByRole("option", { selected: true }).textContent;
const rows = () => screen.queryAllByRole("option").map((o) => o.textContent);
const palette = (props: Partial<CommandPaletteProps>) => <CommandPalette open onOpenChange={() => {}} commands={[]} {...props} />;

test("results that load never move the highlight to another command", async () => {
  const { rerender } = render(palette({ commands: named("Omen"), loading: true }));
  const box = screen.getByRole("combobox");
  await user.type(box, "me");
  expect(lit()).toBe("Omen");
  rerender(palette({ commands: named("Omen", "Members", "Memes") }));
  expect(rows()).toEqual(["Members", "Memes", "Omen"]);
  expect(lit()).toBe("Omen");
  expect(box.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option", { selected: true }).id);
  await user.keyboard("{ArrowUp}");
  expect(lit()).toBe("Memes");
  rerender(palette({ commands: named("Menu", "Memes", "Omen") }));
  expect(lit()).toBe("Memes");
  await user.type(box, " "); // still the same search
  expect(lit()).toBe("Memes");
  await user.type(box, "{Backspace}n"); // a new one starts at its best match
  expect(lit()).toBe("Menu");
  rerender(palette({ commands: named("Omen") })); // the highlighted one is gone
  expect(lit()).toBe("Omen");
});

test("starts on the first command that can run", () => {
  render(palette({ commands: [{ id: "a", label: "A", disabled: true }, { id: "b", label: "B" }] }));
  expect(lit()).toBe("B");
});

test("only a pointer that moves takes the highlight", () => {
  render(palette({ commands: named("A", "B") }));
  const b = screen.getByRole("option", { name: "B" });
  fireEvent.pointerMove(b, { clientX: 5, clientY: 5 }); // the list opened under it
  fireEvent.pointerMove(b, { clientX: 5, clientY: 5 });
  expect(lit()).toBe("A");
  fireEvent.pointerMove(b, { clientX: 6, clientY: 5 });
  expect(lit()).toBe("B");
});

test("a busy row keeps the results, and stands in for the empty text", () => {
  const { rerender } = render(palette({ commands: named("A"), loading: true }));
  expect([rows(), screen.getByRole("status").textContent]).toEqual([["A"], "Searching"]);
  rerender(palette({ loading: true }));
  expect(screen.queryByText("No matches")).toBeNull();
  rerender(palette({}));
  expect(screen.getByText("No matches")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("");
});

test("keepGroups keeps the headings, the best match first", async () => {
  const commands: Command[] = [
    { id: "1", label: "In general", group: "Pages" }, { id: "2", label: "General", group: "Channels" },
    { id: "3", label: "Search all", always: true }, { id: "4", label: "Other", group: "Pages" },
  ];
  const { container, rerender } = render(palette({ commands, keepGroups: true }));
  await user.type(screen.getByRole("combobox"), "gen");
  expect(screen.getAllByRole("group").map((g) => [g.getAttribute("aria-label"), within(g).getAllByRole("option").length])).toEqual([["Channels", 1], ["Pages", 1]]);
  expect(rows()).toEqual(["General", "In general", "Search all"]);
  await user.keyboard("{ArrowUp}");
  expect(lit()).toBe("Search all");
  await expectAccessible(container);
  rerender(palette({ commands }));
  expect(screen.queryByRole("group")).toBeNull();
});

test("checked and custom rows", async () => {
  render(palette({ commands: [
    { id: "d", label: "Dark", checked: true }, { id: "l", label: "Light", checked: false },
    { id: "m", label: "Marisa", render: (label) => <b>{label} <i>Member</i></b> },
  ] }));
  expect(screen.getAllByRole("option").map((o) => o.getAttribute("aria-checked"))).toEqual(["true", "false", null]);
  await expectAccessible();
  await user.type(screen.getByRole("combobox"), "mar");
  expect(rows()).toEqual(["Marisa Member"]);
  expect(document.querySelector("mark")!.textContent).toBe("Mar");
});

test("a controlled query is cleared on closing, and onRun hears about every command", async () => {
  const calls: string[] = [];
  function App() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    return (
      <>
        <button onClick={() => { setQuery("preset"); setOpen(true); }}>Open</button><output>{query}</output>
        <CommandPalette open={open} onOpenChange={setOpen} query={query} onQueryChange={setQuery} onRun={(c) => calls.push(`run ${c.id}`)}
          commands={[{ id: "all", label: `Search ${query}`, always: true, onSelect: () => calls.push(`select ${query}`) }]} />
      </>
    );
  }
  render(<App />);
  await user.click(screen.getByText("Open"));
  expect(screen.getByRole("combobox")).toHaveProperty("value", "preset");
  await user.keyboard("!{Enter}");
  await waitFor(() => expect(calls).toEqual(["run all", "select preset!"]));
  expect(screen.getByRole("status", { hidden: true }).textContent).toBe("");
});

test("Enter belongs to the input method while it composes", () => {
  const onOpenChange = vi.fn();
  render(palette({ commands: named("A"), onOpenChange }));
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter", isComposing: true });
  expect(onOpenChange).not.toHaveBeenCalled();
});

test("Ctrl+K on a Cyrillic layout, and not when an editor used it", () => {
  const { result } = renderHook(() => useCommandPalette());
  const press = (init: KeyboardEventInit, used = false) => act(() => {
    const e = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
    if (used) e.preventDefault();
    window.dispatchEvent(e);
  });
  press({ key: "k", ctrlKey: true }, true);
  press({ key: "K", ctrlKey: true, shiftKey: true });
  expect(result.current[0]).toBe(false);
  press({ key: "л", code: "KeyK", ctrlKey: true });
  expect(result.current[0]).toBe(true);
});

test("recent commands: newest first, limited, remembered, and safe with junk", () => {
  const use = () => renderHook(() => useRecentCommands("recent", 2));
  const { result, unmount } = use();
  for (const id of ["a", "b", "a", "c"]) act(() => result.current[1](id));
  expect(result.current[0]).toEqual(["c", "a"]);
  unmount();
  expect(use().result.current[0]).toEqual(["c", "a"]);
  for (const junk of ["{", "7", '[1,"x"]']) {
    localStorage.setItem("recent", junk);
    expect(use().result.current[0]).toEqual(junk.includes("x") ? ["x"] : []);
  }
  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
  localStorage.removeItem("recent");
  const { result: offline } = use();
  act(() => offline.current[1]("a"));
  act(() => offline.current[1]("b"));
  expect(offline.current[0]).toEqual(["b", "a"]);
  full.mockRestore();
});
