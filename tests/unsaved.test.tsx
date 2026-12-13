import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { describe, expect, test, vi } from "vitest";
import {
  SaveBar, UnsavedChanges, useDirtySection, useDraft, useUnsavedChanges, useUnsavedGuard, type BlockedNavigation, type UnsavedChangesProps,
  type UnsavedChangesState, type UseNavigationBlock,
} from "amo-ui";
import { expectAccessible } from "./axe";

const user = userEvent.setup();
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const bar = () => screen.queryByRole("region", { name: "Save changes" });

/* ============================================================
   useDraft
   ============================================================ */
describe("useDraft", () => {
  type Form = { name: string; roles: string[]; note?: string };
  const start: Form = { name: "a", roles: ["x"] };
  const setup = (saved: Form = start) => renderHook(({ saved }) => useDraft(saved), { initialProps: { saved } });

  test("is dirty only while it differs", () => {
    const { result } = setup();
    act(() => result.current.set({ name: "b" }));
    expect([result.current.dirty, result.current.value]).toEqual([true, { name: "b", roles: ["x"] }]);
    act(() => result.current.set({ name: "a", roles: ["x"], note: undefined }));
    expect(result.current.dirty).toBe(false);
    act(() => result.current.set((v) => ({ ...v, roles: [...v.roles, "y"] })));
    expect(result.current.dirty).toBe(true);
    act(() => result.current.reset());
    expect(result.current.value).toEqual(start);
  });

  test("a newer saved value reaches the fields nobody touched", () => {
    const { result, rerender } = setup();
    rerender({ saved: { name: "a", roles: ["x"] } }); // a new object with the same in it
    act(() => result.current.set({ name: "mine" }));
    rerender({ saved: { name: "theirs", roles: ["z"] } });
    expect([result.current.value, result.current.dirty]).toEqual([{ name: "mine", roles: ["z"] }, true]);
    rerender({ saved: { name: "mine", roles: ["z"] } }); // saved, and loaded again
    expect(result.current.dirty).toBe(false);
  });

  test("what was typed while saving stays dirty", () => {
    const { result } = setup();
    act(() => result.current.set({ name: "b" }));
    const sent = result.current.value;
    act(() => result.current.set({ name: "bc" }));
    act(() => result.current.commit(sent));
    expect(result.current.dirty).toBe(true);
    act(() => result.current.reset());
    expect(result.current.value.name).toBe("b");
  });

  test("open starts over with another value, and null closes", () => {
    const { result } = renderHook(() => useDraft<Form | null>(null));
    act(() => result.current.open(start));
    act(() => result.current.set({ name: "b" }));
    expect([result.current.value?.name, result.current.dirty]).toEqual(["b", true]);
    act(() => result.current.open(null));
    expect([result.current.value, result.current.dirty]).toEqual([null, false]);
  });
});

/* ============================================================
   SaveBar
   ============================================================ */
test("SaveBar is announced once, and gives the focus back", async () => {
  const onSave = vi.fn();
  function App() {
    const [text, setText] = useState("");
    return <><input aria-label="Name" value={text} onChange={(e) => setText(e.target.value)} /><SaveBar open={text !== ""} count={text.length} onSave={onSave} onDiscard={() => setText("")} /></>;
  }
  render(<App />);
  const status = screen.getByRole("status");
  expect([bar(), status.textContent]).toEqual([null, ""]);
  const said: string[] = [];
  new MutationObserver(() => said.push(status.textContent!)).observe(status, { childList: true, characterData: true, subtree: true });
  await user.type(screen.getByRole("textbox"), "ab");
  expect(screen.getByText("Changes in 2 sections")).toBeTruthy();
  expect(said).toEqual(["Unsaved changes"]);
  expect(document.documentElement.style.scrollPaddingBottom).not.toBe("");
  await expectAccessible();
  await user.tab();
  await user.keyboard("{Enter}"); // Discard
  expect(bar()).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
  expect(document.documentElement.style.scrollPaddingBottom).toBe("");
});

test("a blocked or busy SaveBar does nothing, also as a submit button", async () => {
  const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
  const { rerender } = render(<form onSubmit={onSubmit}><SaveBar open blockedReason="Name it first." /></form>);
  const save = button("Save");
  expect(document.getElementById(save.getAttribute("aria-describedby")!)!.textContent).toBe("Name it first.");
  await user.click(save);
  rerender(<form onSubmit={onSubmit}><SaveBar open busy /></form>);
  await user.click(button("Saving"));
  expect(onSubmit).not.toHaveBeenCalled();
  rerender(<form onSubmit={onSubmit}><SaveBar open /></form>);
  await user.click(button("Save"));
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

/* ============================================================
   UnsavedChanges
   ============================================================ */
const log: string[] = [];
let state: UnsavedChangesState;
function Section({ id, fails, ...options }: { id: string; fails?: boolean; manual?: boolean; blockedReason?: string }) {
  const [dirty, setDirty] = useState(false);
  const section = useDirtySection({
    id, label: id.toUpperCase(), dirty, discard: () => setDirty(false), ...options,
    save: async () => {
      log.push(id);
      await Promise.resolve();
      if (fails) throw new Error(`no ${id}`);
      setDirty(false);
    },
  });
  return (
    <section ref={section.ref}>
      <label><input type="checkbox" checked={dirty} onChange={(e) => setDirty(e.target.checked)} />{id}</label>
      <button onClick={() => void section.save()}>only {id}</button>
      {section.error instanceof Error && <p>{section.error.message}</p>}
    </section>
  );
}
function Probe() { state = useUnsavedChanges(); return null; }
const change = async (...ids: string[]) => { for (const id of ids) await user.click(screen.getByRole("checkbox", { name: id })); };
const dirty = () => screen.getAllByRole<HTMLInputElement>("checkbox").filter((c) => c.checked).map((c) => c.parentElement!.textContent);
function page(children: React.ReactNode, props: UnsavedChangesProps = {}) {
  log.length = 0;
  return render(<StrictMode><UnsavedChanges {...props}>{children}<Probe /></UnsavedChanges></StrictMode>);
}

test("saves in page order, stops at the first failure and leaves the rest", async () => {
  const onSaved = vi.fn(), onSaveError = vi.fn();
  const tree = (fails: boolean, late: boolean) => <>{late && <Section id="a" />}<Section id="b" fails={fails} /><Section id="c" /></>;
  const props = { onSaved, onSaveError };
  const { rerender } = page(tree(true, false), props);
  const show = (fails: boolean) => rerender(<StrictMode><UnsavedChanges {...props}>{tree(fails, true)}<Probe /></UnsavedChanges></StrictMode>);
  show(true); // "a" comes later, but stands first
  await change("c", "b", "a");
  expect(bar()!.textContent).toContain("Changes in 3 sections");
  expect(bar()!.textContent).toContain("A, B, and C");
  await user.click(button("Save"));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Could not save: B"));
  expect([log, dirty()]).toEqual([["a", "b"], ["b", "c"]]);
  expect(onSaveError).toHaveBeenCalledExactlyOnceWith(new Error("no b"), { id: "b", label: "B", manual: false });
  expect(screen.getByText("no b")).toBeTruthy();
  expect(onSaved).not.toHaveBeenCalled();
  await waitFor(() => button("Save"));
  await expectAccessible();

  show(false);
  await user.dblClick(button("Save"));
  await waitFor(() => expect(bar()).toBeNull());
  expect(log).toEqual(["a", "b", "b", "c"]); // once each
  expect(onSaved).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("no b")).toBeNull();
});

test("discard empties every section, and the failure goes with it", async () => {
  page(<><Section id="a" fails /><Section id="b" /></>);
  await change("a", "b");
  await user.click(button("Save"));
  await waitFor(() => button("Save"));
  await user.click(button("Discard"));
  expect([dirty(), bar(), screen.queryByText("no a")]).toEqual([[], null, null]);
});

test("a manual section is saved by its own button only", async () => {
  page(<><Section id="a" /><Section id="post" manual /></>);
  await change("post");
  expect([bar(), state.dirty, state.sections]).toEqual([null, true, [{ id: "post", label: "POST", manual: true }]]);
  await change("a");
  await act(() => state.saveAll());
  expect([log, dirty()]).toEqual([["a"], ["post"]]);
  await user.click(button("only post"));
  await waitFor(() => expect(dirty()).toEqual([]));
});

test("one blocked section holds back all of them, with the reason", async () => {
  page(<><Section id="a" /><Section id="b" blockedReason="B needs a name." /></>);
  await change("a");
  expect(screen.queryByText("B needs a name.")).toBeNull(); // not changed, not in the way
  await change("b");
  expect(screen.getByText("B needs a name.")).toBeTruthy();
  await user.click(button("Save"));
  expect(await act(() => state.saveAll())).toBe(false);
  expect(log).toEqual([]);
});

test("a section that is gone is not waited for", async () => {
  const { rerender } = page(<Section id="a" />);
  await change("a");
  rerender(<StrictMode><UnsavedChanges><p>empty</p><Probe /></UnsavedChanges></StrictMode>);
  expect([bar(), state.dirty]).toEqual([null, false]);
});

/* ============================================================
   Leaving
   ============================================================ */
const unload = () => { const e = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; };
function router() {
  let should = () => false, blocked: (n: BlockedNavigation) => void = () => {};
  const useNavigationBlock: UseNavigationBlock = (a, b) => { should = a; blocked = b; };
  const go = vi.fn(), stay = vi.fn();
  return { useNavigationBlock, go, stay, link: () => act(() => { if (should()) blocked({ leave: go, stay }); else go(); }) };
}

test("leaving asks while something is unsaved, manual sections included", async () => {
  const r = router();
  page(<Section id="a" manual />, { useNavigationBlock: r.useNavigationBlock });
  expect(unload()).toBe(false);
  r.link();
  expect(r.go).toHaveBeenCalledTimes(1);
  await change("a");
  expect(unload()).toBe(true);
  r.link();
  expect(screen.getByRole("alertdialog", { name: "Leave without saving?" })).toBeTruthy();
  await expectAccessible();
  await user.click(button("Stay"));
  expect([screen.queryByRole("alertdialog"), r.go.mock.calls.length, r.stay.mock.calls.length]).toEqual([null, 1, 1]);
  r.link();
  await user.click(button("Leave"));
  expect([r.go.mock.calls.length, r.stay.mock.calls.length, unload()]).toEqual([2, 1, false]);
});

test("release lets one save go elsewhere, and the next change is guarded again", () => {
  const r = router();
  const { result, rerender } = renderHook(({ dirty }) => useUnsavedGuard(dirty, r), { initialProps: { dirty: true } });
  act(() => result.current.release());
  expect(unload()).toBe(false);
  r.link();
  expect([r.go.mock.calls.length, result.current.blocked]).toEqual([1, false]);
  rerender({ dirty: false });
  rerender({ dirty: true });
  r.link();
  expect(result.current.blocked).toBe(true);
  rerender({ dirty: false }); // saved meanwhile
  expect([result.current.blocked, r.stay.mock.calls.length, r.go.mock.calls.length]).toEqual([false, 1, 1]);
});
