import { act, createEvent, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import {
  AppShell, Sidebar, SidebarTrigger, useChords, type ChordOptions, type SidebarGroup, type SidebarLink, type SidebarProps,
} from "amo-ui";
import { shellScriptHash } from "../src/theme-script";
import { expectAccessible } from "./axe";

const user = userEvent.setup();
beforeEach(() => localStorage.clear());

const GROUPS: SidebarGroup[] = [
  { id: "main", items: [{ href: "/", label: "Overview", pinned: true, shortcut: "G 1" }] },
  { id: "insights", label: "Insights", foldable: true, items: [
    { href: "/activity", label: "Activity", items: [{ href: "/activity/voice", label: "Voice" }] },
    { href: "/members", label: "Members" },
  ] },
  { id: "manage", label: "Manage", foldable: true, defaultFolded: true, items: [{ href: "/roles", label: "Roles", badge: 2 }] },
];
const group = (name: string) => screen.getByText(name).closest("details")!;
const open = () => [...document.querySelectorAll("details")].filter((d) => d.open).map((d) => d.dataset.group);
const shell = () => document.querySelector(".amo-shell")!;
const railed = () => shell().classList.contains("amo-shell--collapsed");

/* ============================================================
   Current page
   ============================================================ */
const links = (...items: SidebarLink[]): SidebarGroup[] => [{ id: "a", items }];
const at = (groups: SidebarGroup[], currentHref: string) => {
  const { unmount } = render(<Sidebar groups={groups} currentHref={currentHref} />);
  const text = [...document.querySelectorAll('[aria-current="page"] .amo-sidebar__text')].map((el) => el.textContent);
  unmount();
  return text.join();
};

test.each([
  ["/members/42", "/members"], ["/members?tab=roles", "/members"], ["/members/", "/members"], ["/members#top", "/members"],
  ["/members/new", "/members/new"], ["/members/new/2", "/members/new"], ["/membership", ""],
  ["/", "/"], ["/?from=mail", "/"], ["/other", ""],
])("%s is the page of %j", (page, link) => {
  expect(at(links(...["/", "/members", "/members/new"].map((href) => ({ href, label: href }))), page)).toBe(link);
});

test("match says which pages a link stands for", () => {
  const groups = links(
    { href: "/g/1", label: "Overview", match: [] },
    { href: "/g/1/members", label: "Members", match: ["/g/1/members", "/g/1/roles"] },
    { href: "/g/1/log", label: "Log", match: (page) => page.includes("/audit") },
    { href: "/g/1/audit/mine", label: "Mine" },
  );
  expect(at(groups, "/g/1")).toBe("Overview");
  expect(at(groups, "/g/1/unlisted")).toBe("");
  expect(at(groups, "/g/1/roles/7")).toBe("Members");
  expect(at(groups, "/g/1/audit/7")).toBe("Log");
  expect(at(groups, "/g/1/audit/mine")).toBe("Mine");
  expect(at(links({ href: "#/", label: "Home" }, { href: "#/a", label: "A" }), "#/a/b")).toBe("A");
});

test("active decides alone", () => {
  const groups = links({ href: "/a", label: "A" }, { href: "/b", label: "B", active: true }, { href: "/a/b", label: "C", active: false });
  expect(at(groups, "/a/b")).toBe("B");
  expect(at(links({ href: "/a", label: "A" }, { href: "/a/b", label: "C", active: false }), "/a/b")).toBe("A");
});

/* ============================================================
   Folded groups
   ============================================================ */
test("folds are remembered, and only what the user touched", async () => {
  const ui = (groups = GROUPS) => <Sidebar groups={groups} currentHref="/" storageKey="folds" />;
  const { unmount } = render(ui());
  expect(open()).toEqual(["insights"]);
  await user.click(screen.getByText("Insights"));
  expect(open()).toEqual([]);
  expect(JSON.parse(localStorage.getItem("folds")!)).toEqual({ insights: true });
  unmount();
  render(ui([...GROUPS, { id: "new", label: "New", foldable: true, items: [{ href: "/new", label: "Page" }] }]));
  expect(open()).toEqual(["new"]);
});

test.each(["{", "[1]", "7", '{"insights":"yes"}'])("broken saved folds are ignored: %s", (saved) => {
  localStorage.setItem("folds", saved);
  render(<Sidebar groups={GROUPS} storageKey="folds" />);
  expect(open()).toEqual(["insights"]);
});

test("arriving on a page opens its group, which can then be folded", async () => {
  localStorage.setItem("folds", JSON.stringify({ insights: true }));
  const ui = (page: string) => <Sidebar groups={GROUPS} currentHref={page} storageKey="folds" />;
  const { rerender, unmount } = render(ui("/"));
  expect(open()).toEqual([]);
  rerender(ui("/activity/voice")); // by its sub-link
  expect(open()).toEqual(["insights"]);
  await user.click(screen.getByText("Insights"));
  rerender(ui("/activity/voice"));
  expect(open()).toEqual([]);
  rerender(ui("/members"));
  rerender(ui("/roles"));
  unmount();
  render(ui("/")); // still open after a reload elsewhere
  expect(open()).toEqual(["insights", "manage"]);
});

test("controlled folds", async () => {
  const onFoldedChange = vi.fn();
  const ui = (folded: string[], page = "/") => <Sidebar groups={GROUPS} currentHref={page} folded={folded} onFoldedChange={onFoldedChange} />;
  const { rerender } = render(ui(["insights"]));
  expect(open()).toEqual(["manage"]);
  await user.click(screen.getByText("Manage"));
  expect(onFoldedChange).toHaveBeenLastCalledWith(["insights", "manage"]);
  expect(open()).toEqual(["manage"]);
  rerender(ui(["insights"], "/members"));
  expect(onFoldedChange).toHaveBeenLastCalledWith([]);
});

test("find in page opens a group", () => {
  render(<Sidebar groups={GROUPS} storageKey="folds" />);
  group("Manage").open = true;
  fireEvent(group("Manage"), new Event("toggle"));
  expect(JSON.parse(localStorage.getItem("folds")!)).toEqual({ manage: false });
  expect(open()).toEqual(["insights", "manage"]);
});

/* ============================================================
   Folded rail
   ============================================================ */
const inRail = () => screen.getAllByRole("link").map((l) => l.querySelector(".amo-sidebar__text")!.textContent);
const rail = (props: Partial<SidebarProps>) => render(<AppShell defaultCollapsed storageKey={null} sidebar={<Sidebar groups={GROUPS} {...props} />}>x</AppShell>);

test("the rail keeps pinned links and the current page, and the rest go into a menu", async () => {
  const renderLink = vi.fn(({ href, ...rest }) => <a href={`/app${href}`} {...rest} />);
  const { container } = rail({ currentHref: "/activity/voice", renderLink });
  expect(inRail()).toEqual(["Overview", "Activity"]);
  expect(screen.getByRole("link", { name: "Activity" }).getAttribute("aria-current")).toBe("true");
  const more = screen.getByRole("button", { name: "More" });
  await user.click(more);
  expect(screen.getAllByRole("menuitem").map((i) => [i.textContent, i.getAttribute("href")])).toEqual([["MEMembers", "/app/members"], ["RORoles 2", "/app/roles"]]);
  await expectAccessible(container);
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(more);
});

test("without pins every link stays, and no menu when all are pinned", () => {
  const all = (pinned?: boolean) => GROUPS.map((g) => ({ ...g, items: g.items.map((l) => ({ ...l, pinned })) }));
  const { unmount } = rail({ groups: all() });
  expect(inRail()).toHaveLength(4);
  unmount();
  rail({ groups: all(true) });
  expect(inRail()).toHaveLength(4);
  expect(screen.queryByRole("button")).toBeNull();
});

test("the folded tooltip shows the key hint", async () => {
  rail({});
  await user.hover(screen.getByRole("link", { name: "Overview" }));
  await vi.waitFor(() => expect(document.querySelector(".amo-tooltip")?.textContent).toBe("Overview G 1"));
});

test("the drawer head shows on phones, and a link in it closes the drawer", async () => {
  const real = window.matchMedia;
  const phone = vi.spyOn(window, "matchMedia").mockImplementation((q) => ({ ...real(q), matches: true, addEventListener() {}, removeEventListener() {} }) as MediaQueryList);
  render(<AppShell header={<SidebarTrigger />} sidebar={<Sidebar groups={GROUPS} drawerHead={<><button>Search</button><a href="#live">Live now</a></>} />}>x</AppShell>);
  expect(screen.queryByText("Live now")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Toggle sidebar" }));
  const drawer = within(screen.getByRole("dialog"));
  await user.click(drawer.getByText("Search"));
  await user.click(drawer.getByText("Live now"));
  expect(screen.getByRole("button", { name: "Toggle sidebar" }).getAttribute("aria-expanded")).toBe("false");
  phone.mockRestore();
});

/* ============================================================
   Ctrl+B and chords
   ============================================================ */
const press = (el: Element, init: KeyboardEventInit) => { const e = createEvent.keyDown(el, init); fireEvent(el, e); return e.defaultPrevented; };

test("Ctrl+B leaves text fields alone", () => {
  render(
    <AppShell sidebar="s" storageKey={null}>
      <input aria-label="text" /><textarea aria-label="area" /><select aria-label="select" /><input type="checkbox" aria-label="check" />
      <div contentEditable suppressContentEditableWarning><b>bold</b></div>
      <div onKeyDown={(e) => e.preventDefault()}>own</div>
    </AppShell>,
  );
  const B = { key: "b", ctrlKey: true };
  for (const el of [...["text", "area", "select"].map((n) => screen.getByLabelText(n)), screen.getByText("bold"), screen.getByText("own")]) press(el, B);
  expect(railed()).toBe(false);
  expect(press(screen.getByLabelText("check"), B)).toBe(true);
  expect(railed()).toBe(true);
  press(document.body, { key: "и", code: "KeyB", metaKey: true }); // a Cyrillic layout
  expect(railed()).toBe(false);
});

const chords = (map: Record<string, () => void>, options?: ChordOptions) => renderHook((o?: ChordOptions) => useChords(map, o), { initialProps: options });

test("chords run after their last key", () => {
  const [one, members, help] = [vi.fn(), vi.fn(), vi.fn()];
  chords({ "g 1": one, "G m": members, "?": help });
  const type = (...keys: string[]) => keys.map((key) => press(document.body, { key }));
  expect(type("g", "1")).toEqual([true, true]);
  expect(one).toHaveBeenCalledTimes(1);
  type("g", "g", "m"); // the second G starts anew
  expect(members).toHaveBeenCalledTimes(1);
  expect(type("1", "m", "x")).toEqual([false, false, false]);
  type("g", "x", "1");
  expect(one).toHaveBeenCalledTimes(1);
  press(document.body, { key: "Shift", shiftKey: true });
  press(document.body, { key: "?", shiftKey: true });
  expect(help).toHaveBeenCalledTimes(1);
  press(document.body, { key: "п", code: "KeyG" });
  press(document.body, { key: "&", code: "Digit1" });
  expect(one).toHaveBeenCalledTimes(2);
});

test("chords rest while typing, with modifiers, in menus and dialogs, and when disabled", () => {
  const run = vi.fn();
  const { rerender } = chords({ g: run });
  const { unmount } = render(<><input aria-label="text" /><ul role="menu"><li role="menuitem">item</li></ul><button>ok</button></>);
  press(screen.getByLabelText("text"), { key: "g" });
  press(screen.getByRole("menuitem"), { key: "g" });
  for (const held of ["ctrlKey", "metaKey", "altKey", "shiftKey", "repeat", "isComposing"]) press(document.body, { key: "g", [held]: true });
  expect(run).not.toHaveBeenCalled();
  press(screen.getByRole("button"), { key: "g" });
  expect(run).toHaveBeenCalledTimes(1);
  unmount();
  rerender({ disabled: true });
  press(document.body, { key: "g" });
  expect(run).toHaveBeenCalledTimes(1);
});

test("a chord gives up after its time, and calls the latest handler", () => {
  const seen: number[] = [];
  function App() {
    const [n, setN] = useState(0);
    useChords({ "g 1": () => { seen.push(n); setN(n + 1); } }, { timeout: 60 });
    return null;
  }
  render(<App />);
  const go = () => { press(document.body, { key: "g" }); press(document.body, { key: "1" }); };
  go(); go();
  expect(seen).toEqual([0, 1]);
  const first = createEvent.keyDown(document.body, { key: "g" });
  fireEvent(document.body, first);
  const late = createEvent.keyDown(document.body, { key: "1" });
  Object.defineProperty(late, "timeStamp", { value: first.timeStamp + 61 });
  fireEvent(document.body, late);
  expect(seen).toEqual([0, 1]);
});

/* ============================================================
   Reloading: the inline script and React agree
   ============================================================ */
const App = ({ page = "/" }: { page?: string }) => <AppShell nonce="n0" sidebar={<Sidebar groups={GROUPS} currentHref={page} storageKey="folds" />}>x</AppShell>;
/** What the browser shows before React: the server's markup, with its scripts run. */
const firstPaint = (page?: string) => {
  const root = document.body.appendChild(document.createElement("div"));
  root.innerHTML = renderToString(<App page={page} />);
  for (const script of root.querySelectorAll("script")) {
    const spy = vi.spyOn(document, "currentScript", "get").mockReturnValue(script);
    new Function(script.textContent)();
    spy.mockRestore();
  }
  return root;
};
const look = () => ({ railed: railed(), side: document.querySelector(".amo-sidebar")!.className, open: open() });

test.each([
  ["nothing saved", "/", null, null],
  ["folded rail", "/", "1", null],
  ["open rail, folded group", "/", "0", { insights: true, manage: false }],
  ["a folded group with the current page", "/members", null, { insights: true }],
  ["junk", "/", "junk", "junk"],
])("%s: the first paint is what React shows", async (_name, page, rail, folds) => {
  if (rail) localStorage.setItem("amo-sidebar", rail);
  if (folds) localStorage.setItem("folds", typeof folds === "string" ? folds : JSON.stringify(folds));
  const root = firstPaint(page);
  const before = look();
  const problems: unknown[] = [];
  const app = await act(async () => hydrateRoot(root, <App page={page} />, { onRecoverableError: (e) => problems.push(e) }));
  expect(problems).toEqual([]);
  expect(look()).toEqual({ ...before, open: before.railed ? [] : before.open }); // the rail has no foldable groups
  expect(railed()).toBe(rail === "1");
  expect(root.querySelector("script")).toBeNull();
  await act(async () => app.unmount());
  root.remove();
});

test("the script has the nonce or a known hash, and isn't there when there is nothing to restore", async () => {
  const doc = new DOMParser().parseFromString(renderToString(<App />), "text/html");
  const scripts = [...doc.querySelectorAll("script")];
  expect(scripts.map((s) => [s.getAttribute("nonce"), s.dataset.key])).toEqual([["n0", "folds"], ["n0", "amo-sidebar"]]);
  expect(scripts[0]!.textContent).not.toContain("<");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(scripts[0]!.textContent));
  expect(await shellScriptHash()).toBe(`'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`);
  expect(renderToString(<AppShell collapsed={false} sidebar={<Sidebar groups={GROUPS} folded={[]} storageKey="folds" />}>x</AppShell>)).not.toContain("<script");
  expect(renderToString(<AppShell storageKey={null} sidebar={<Sidebar groups={GROUPS} />}>x</AppShell>)).not.toContain("<script");
});
