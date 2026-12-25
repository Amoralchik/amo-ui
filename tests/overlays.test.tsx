import { useState } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import {
  AlertDialog, Button, Combobox, CommandPalette, ContextMenu, Dialog, DropdownMenu, Input, Popover, SelectMenu, Sheet,
  type Command, type DialogProps, type MenuEntry, type OpenChangeDetails,
} from "amo-ui";
import { expectAccessible } from "./axe";

const role = screen.getByRole;
const gone = screen.queryByRole;

/** A button that opens a dialog, so focus has somewhere to return to. */
function Opener({ as: Modal = Dialog, ...props }: Partial<DialogProps> & { as?: typeof Dialog }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Modal title="Rename node" {...props} open={open} onOpenChange={setOpen} />
    </>
  );
}

describe.each([["Dialog", Dialog], ["Sheet", Sheet as typeof Dialog]])("%s", (_name, Modal) => {
  test("moves focus in, closes on Esc and returns focus", async () => {
    const user = userEvent.setup();
    render(<Opener as={Modal} description="Pick a new name."><Input aria-label="Name" /></Opener>);
    await user.click(role("button", { name: "Open" }));
    const dialog = role("dialog", { name: "Rename node" });
    expect(dialog).toHaveProperty("open", true);
    expect(dialog.contains(document.activeElement)).toBe(true);
    await expectAccessible();
    await user.keyboard("{Escape}");
    expect(gone("dialog")).toBeNull();
    expect(document.activeElement).toBe(role("button", { name: "Open" }));
  });

  test("an autoFocus field wins over the close button", async () => {
    const user = userEvent.setup();
    render(<Opener as={Modal}><Input aria-label="Name" /><Input aria-label="Alias" autoFocus /></Opener>);
    await user.click(role("button", { name: "Open" }));
    expect(document.activeElement).toBe(role("textbox", { name: "Alias" }));
    await user.keyboard("{Escape}");
    expect(document.activeElement).toBe(role("button", { name: "Open" }));
  });

  test("closes from its button and from the backdrop, not from inside", async () => {
    const user = userEvent.setup();
    render(<Opener as={Modal}><p>Body</p></Opener>);
    await user.click(role("button", { name: "Open" }));
    await user.click(screen.getByText("Body"));
    await user.click(role("button", { name: "Close" }));
    expect(gone("dialog")).toBeNull();
    await user.click(role("button", { name: "Open" }));
    await user.click(role("dialog")); // the <dialog> box itself is the backdrop
    expect(gone("dialog")).toBeNull();
  });

  test("a hidden title and description still name and describe it, and label={false} leaves the bar empty", async () => {
    const user = userEvent.setup();
    const { container } = render(<Opener as={Modal} description="Pick a new name." hideTitle hideDescription label={false} />);
    await user.click(role("button", { name: "Open" }));
    const dialog = role("dialog", { name: "Rename node", description: "Pick a new name." });
    expect(dialog.querySelector("h2")!.className).toBe("amo-sr-only");
    expect(dialog.querySelector("p")!.className).toBe("amo-sr-only");
    const bar = container.querySelector(".amo-dialog__head")!;
    expect(bar.textContent).toBe("✕");
    expect(within(bar as HTMLElement).getByRole("button", { name: "Close" })).toBeTruthy();
    await expectAccessible();
  });

  test("your own header replaces the title, which still names it", async () => {
    const user = userEvent.setup();
    render(<Opener as={Modal} description="Pick a new name." header={<div><strong>Rename</strong> <Button size="sm">Help</Button></div>} />);
    await user.click(role("button", { name: "Open" }));
    const dialog = role("dialog", { name: "Rename node", description: "Pick a new name." });
    expect(within(dialog).getByRole("button", { name: "Help" })).toBeTruthy();
    expect(within(dialog).getByRole("heading", { name: "Rename node" }).className).toBe("amo-sr-only");
    await expectAccessible();
  });

  test("dismissible={false} ignores Esc and the backdrop", async () => {
    const user = userEvent.setup();
    render(<Opener as={Modal} dismissible={false} />);
    await user.click(role("button", { name: "Open" }));
    await user.keyboard("{Escape}");
    await user.click(role("dialog"));
    expect(role("dialog")).toBeTruthy();
    expect(gone("button", { name: "Close" })).toBeNull();
  });
});

test("AlertDialog starts on Cancel, Esc cancels, and busy blocks Esc", async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  const props = { open: true, onOpenChange, onConfirm: vi.fn(), title: "Wipe memory?", confirmLabel: "Wipe" };
  const { rerender } = render(<AlertDialog {...props}><Input aria-label="Reason" /></AlertDialog>);
  expect(role("alertdialog", { name: "Wipe memory?" }).contains(role("button", { name: "Cancel" }))).toBe(true);
  expect(document.activeElement).toBe(role("button", { name: "Cancel" }));
  rerender(<AlertDialog {...props} busy />);
  await user.keyboard("{Escape}");
  expect(onOpenChange).not.toHaveBeenCalled();
  rerender(<AlertDialog {...props} />);
  await user.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, expect.objectContaining({ reason: "escape" }));
  expect(props.onConfirm).not.toHaveBeenCalled();
  await user.click(role("button", { name: "Cancel" }));
  expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason: "cancel-button" }));
});

describe("onOpenChange says why, and can say no", () => {
  const reasons = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls.map(([open, d]) => `${open} ${(d as OpenChangeDetails).reason}`);

  test.each([["Dialog", Dialog], ["Sheet", Sheet as typeof Dialog]])("%s: Esc, ✕ and the backdrop", async (_name, Modal) => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Modal open title="Rename node" onOpenChange={onOpenChange}><p>Body</p></Modal>);
    await user.keyboard("{Escape}");
    await user.click(role("button", { name: "Close" }));
    await user.click(role("dialog"));
    expect(reasons(onOpenChange)).toEqual(["false escape", "false close-button", "false outside"]);
    // Nobody set open to false, so it is still on screen: the browser did not close it on Esc.
    expect(role("dialog", { name: "Rename node" })).toHaveProperty("open", true);
  });

  test("a dialog with unsaved work stays open on Esc", async () => {
    const user = userEvent.setup();
    function Editor() {
      const [open, setOpen] = useState(true);
      const [dirty, setDirty] = useState(true);
      return (
        <Dialog open={open} title="Rename node" onOpenChange={(next, d) => { if (d.reason === "escape" && dirty) d.cancel(); else setOpen(next); }}>
          <Button onClick={() => setDirty(false)}>Save</Button>
        </Dialog>
      );
    }
    render(<Editor />);
    await user.keyboard("{Escape}");
    expect(role("dialog")).toHaveProperty("open", true);
    await user.click(role("button", { name: "Save" }));
    await user.keyboard("{Escape}");
    expect(gone("dialog")).toBeNull();
  });

  test("Popover: trigger, Esc and outside, and cancel() keeps it open", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn((_open: boolean, d: OpenChangeDetails) => { if (d.reason === "outside") d.cancel(); });
    render(<><Popover label="Filters" trigger={<Button>Filters</Button>} onOpenChange={onOpenChange}><Input aria-label="Name" /></Popover><Button>Outside</Button></>);
    await user.click(role("button", { name: "Filters" }));
    await user.click(role("button", { name: "Outside" }));
    expect(role("dialog", { name: "Filters" })).toBeTruthy();
    expect(document.activeElement).toBe(role("button", { name: "Outside" }));
    await user.click(role("textbox", { name: "Name" }));
    await user.keyboard("{Escape}");
    expect(gone("dialog")).toBeNull();
    expect(document.activeElement).toBe(role("button", { name: "Filters" }));
    expect(reasons(onOpenChange)).toEqual(["true trigger", "false outside", "false escape"]);
    expect(onOpenChange.mock.calls[1]![1].event).toBeInstanceOf(Event);
  });

  test("DropdownMenu: a canceled pick keeps the menu open", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onOpenChange = vi.fn((_open: boolean, d: OpenChangeDetails) => { if (d.reason === "select") d.cancel(); });
    render(<DropdownMenu trigger={<Button>Node</Button>} items={[{ label: "Restart", onSelect }]} onOpenChange={onOpenChange} />);
    await user.click(role("button", { name: "Node" }));
    await user.click(role("menuitem", { name: "Restart" }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(role("menu")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(gone("menu")).toBeNull();
    expect(reasons(onOpenChange)).toEqual(["true trigger", "false select", "false escape"]);
  });

  test("CommandPalette: a canceled pick runs nothing", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onOpenChange = vi.fn((_open: boolean, d: OpenChangeDetails) => d.cancel());
    render(<CommandPalette open onOpenChange={onOpenChange} commands={[{ id: "a", label: "Restart", onSelect }]} />);
    await user.keyboard("{Enter}");
    await user.keyboard("{Escape}");
    expect(reasons(onOpenChange)).toEqual(["false select", "false escape"]);
    expect(role("dialog")).toHaveProperty("open", true);
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe("Popover", () => {
  const ui = (
    <>
      <Popover label="Filters" trigger={<Button>Filters</Button>}><Input aria-label="Name" /></Popover>
      <Button>Outside</Button>
    </>
  );
  test("focuses its first control; Esc closes it and returns focus", async () => {
    const user = userEvent.setup();
    render(ui);
    const trigger = role("button", { name: "Filters" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await user.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(role("textbox", { name: "Name" }));
    await expectAccessible();
    await user.keyboard("{Escape}");
    expect(gone("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
  test("an outside click closes it and leaves focus where the user clicked", async () => {
    const user = userEvent.setup();
    render(ui);
    await user.click(role("button", { name: "Filters" }));
    await user.click(role("button", { name: "Outside" }));
    expect(gone("dialog")).toBeNull();
    expect(document.activeElement).toBe(role("button", { name: "Outside" }));
  });
});

describe("DropdownMenu", () => {
  const setup = () => {
    const onSelect = vi.fn();
    const onCheckedChange = vi.fn();
    const items: MenuEntry[] = [
      { label: "Rename", onSelect: () => onSelect("rename") },
      { label: "Restart", onSelect: () => onSelect("restart"), disabled: true },
      { type: "separator" },
      { type: "checkbox", label: "Pinned", checked: false, onCheckedChange },
      { label: "Delete", tone: "danger", onSelect: () => onSelect("delete") },
    ];
    render(<DropdownMenu trigger={<Button>Actions</Button>} items={items} />);
    return { user: userEvent.setup(), trigger: role("button", { name: "Actions" }), onSelect, onCheckedChange };
  };
  const focused = () => document.activeElement?.textContent;

  test("arrows wrap and skip disabled items; Home and End jump", async () => {
    const { user, trigger } = setup();
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(role("menu", { name: "Actions" })).toBeTruthy();
    expect(focused()).toBe("Rename");
    await expectAccessible();
    await user.keyboard("{ArrowDown}");
    expect(focused()).toBe("Pinned");
    await user.keyboard("{End}");
    expect(focused()).toBe("Delete");
    await user.keyboard("{ArrowDown}");
    expect(focused()).toBe("Rename");
    await user.keyboard("{ArrowUp}{Home}");
    expect(focused()).toBe("Rename");
  });
  test("ArrowUp on the trigger opens on the last item", async () => {
    const { user, trigger } = setup();
    trigger.focus();
    await user.keyboard("{ArrowUp}");
    expect(focused()).toBe("Delete");
  });
  test("typing jumps to a match", async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    await user.keyboard("de");
    expect(focused()).toBe("Delete");
  });
  test("Enter selects, closes and returns focus; a checkbox keeps the menu open", async () => {
    const { user, trigger, onSelect, onCheckedChange } = setup();
    await user.click(trigger);
    await user.click(role("menuitemcheckbox", { name: "Pinned" }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(gone("menu")).toBeTruthy();
    await user.keyboard("{End}{Enter}");
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("delete");
    expect(gone("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
  test("a disabled item does nothing", async () => {
    const { user, trigger, onSelect } = setup();
    await user.click(trigger);
    await user.click(role("menuitem", { name: "Restart" }));
    expect(onSelect).not.toHaveBeenCalled();
    expect(gone("menu")).toBeTruthy();
  });
});

test("ContextMenu opens on right click and from the keyboard", async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  render(<ContextMenu items={[{ label: "Copy", onSelect }]}><Button>Row</Button></ContextMenu>);
  const row = role("button", { name: "Row" });
  await user.pointer({ keys: "[MouseRight]", target: row });
  await user.click(role("menuitem", { name: "Copy" }));
  expect(onSelect).toHaveBeenCalledOnce();
  row.focus();
  await user.keyboard("{Shift>}{F10}{/Shift}");
  expect(document.activeElement).toBe(role("menuitem", { name: "Copy" }));
  await user.keyboard("{Escape}");
  expect(gone("menu")).toBeNull();
  expect(document.activeElement).toBe(row);
});

const regions = [
  { value: "eu", label: "Frankfurt" },
  { value: "us", label: "Virginia", disabled: true },
  { value: "ap", label: "Tokyo" },
  { value: "sa", label: "Toronto" },
];
/** The option the trigger or input points at. */
const activeOption = () =>
  document.getElementById(document.activeElement?.getAttribute("aria-activedescendant") ?? "")?.querySelector(".amo-listbox__text")?.textContent;

describe("SelectMenu", () => {
  const setup = () => {
    const onValueChange = vi.fn();
    render(<SelectMenu aria-label="Region" name="region" options={regions} defaultValue="eu" onValueChange={onValueChange} />);
    return { user: userEvent.setup(), onValueChange, box: role("combobox", { name: "Region" }) };
  };
  test("opens on the selected option and picks with the keyboard", async () => {
    const { user, box, onValueChange } = setup();
    box.focus();
    await user.keyboard("{ArrowDown}");
    expect(box.getAttribute("aria-expanded")).toBe("true");
    expect(activeOption()).toBe("Frankfurt");
    await expectAccessible();
    await user.keyboard("{ArrowDown}"); // skips the disabled one
    expect(activeOption()).toBe("Tokyo");
    await user.keyboard("{End}");
    expect(activeOption()).toBe("Toronto");
    await user.keyboard("{Home}{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("ap");
    expect(gone("listbox")).toBeNull();
    expect(box.textContent).toContain("Tokyo");
    expect(document.querySelector<HTMLInputElement>("input[name=region]")?.value).toBe("ap");
    expect(document.activeElement).toBe(box);
  });
  test("Esc and outside clicks close without picking", async () => {
    const { user, box, onValueChange } = setup();
    await user.click(box);
    await user.keyboard("{ArrowDown}{Escape}");
    expect(gone("listbox")).toBeNull();
    await user.click(box);
    await user.click(document.body);
    expect(gone("listbox")).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });
  test("typing picks while closed, like a native select", async () => {
    const { user, box, onValueChange } = setup();
    box.focus();
    await user.keyboard("tor");
    expect(onValueChange).toHaveBeenLastCalledWith("sa");
  });
});

describe("Combobox", () => {
  const setup = () => {
    const onValueChange = vi.fn();
    render(<Combobox aria-label="Region" options={regions} onValueChange={onValueChange} empty="No region" />);
    return { user: userEvent.setup(), onValueChange, box: role<HTMLInputElement>("combobox", { name: "Region" }) };
  };
  test("filters as you type and picks with Enter", async () => {
    const { user, box, onValueChange } = setup();
    await user.type(box, "to");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Tokyo", "Toronto"]);
    await expectAccessible();
    await user.keyboard("{ArrowDown}");
    expect(activeOption()).toBe("Toronto");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("sa");
    expect(box.value).toBe("Toronto");
    expect(gone("listbox")).toBeNull();
  });
  test("says when nothing matches", async () => {
    const { user, box } = setup();
    await user.type(box, "zzz");
    expect(screen.getByText("No region")).toBeTruthy();
    expect(box.hasAttribute("aria-activedescendant")).toBe(false);
  });
  test("Esc closes, then clears; leaving drops unfinished text", async () => {
    const { user, box } = setup();
    await user.type(box, "tok{Enter}");
    await user.clear(box);
    await user.type(box, "to{Escape}");
    expect(gone("listbox")).toBeNull();
    expect(box.value).toBe("Tokyo");
    await user.keyboard("{Escape}");
    expect(box.value).toBe("");
    await user.type(box, "fra");
    await user.tab();
    expect(box.value).toBe("Tokyo");
  });
});

// A modal <dialog> closes on Esc unless the key press is prevented, so an inner layer has to do that.
describe("Esc closes one layer at a time", () => {
  const menu = <DropdownMenu trigger={<Button>Actions</Button>} items={[{ label: "Rename" }]} />;
  test.each([
    ["DropdownMenu", menu, "button", "menu"],
    ["SelectMenu", <SelectMenu aria-label="Region" options={regions} />, "combobox", "listbox"],
  ] as const)("%s inside a Dialog", async (_name, inner, trigger, layer) => {
    const user = userEvent.setup();
    render(<Opener>{inner}</Opener>);
    await user.click(role("button", { name: "Open" }));
    await user.click(within(role("dialog")).getByRole(trigger, { name: /Actions|Region/ }));
    expect(gone(layer)).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(gone(layer)).toBeNull();
    expect(gone("dialog", { name: "Rename node" })).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(gone("dialog")).toBeNull();
  });
  test("a menu inside a Popover", async () => {
    const user = userEvent.setup();
    render(<Popover label="Panel" trigger={<Button>Panel</Button>}>{menu}</Popover>);
    await user.click(role("button", { name: "Panel" }));
    await user.click(role("button", { name: "Actions" }));
    await user.keyboard("{Escape}");
    expect(gone("menu")).toBeNull();
    expect(gone("dialog", { name: "Panel" })).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(gone("dialog")).toBeNull();
  });
});

test("CommandPalette filters, skips disabled commands, and runs one after closing", async () => {
  const user = userEvent.setup();
  const ran = vi.fn();
  const commands: Command[] = [
    { id: "a", label: "Open logs", onSelect: () => ran("logs", gone("dialog")) },
    { id: "b", label: "Open billing", disabled: true, onSelect: () => ran("billing") },
    { id: "c", label: "Open settings", keywords: ["preferences"], onSelect: () => ran("settings", gone("dialog")) },
  ];
  function App() {
    const [open, setOpen] = useState(false);
    return <><Button onClick={() => setOpen(true)}>Search</Button><CommandPalette open={open} onOpenChange={setOpen} commands={commands} /></>;
  }
  render(<App />);
  await user.click(role("button", { name: "Search" }));
  const box = role("combobox");
  expect(document.activeElement).toBe(box);
  await expectAccessible();
  await user.keyboard("{ArrowDown}");
  expect(role("option", { selected: true }).textContent).toContain("Open settings");
  await user.type(box, "pref");
  expect(screen.getAllByRole("option")).toHaveLength(1);
  await user.keyboard("{Enter}");
  await waitFor(() => expect(ran).toHaveBeenCalledExactlyOnceWith("settings", null));
  expect(document.activeElement).toBe(role("button", { name: "Search" }));
});

test("AlertDialog takes label={false}", async () => {
  const { container } = render(<AlertDialog open onOpenChange={() => {}} onConfirm={() => {}} title="Delete?" label={false} />);
  expect(container.ownerDocument.querySelector(".amo-dialog__head")!.textContent).toBe("");
  expect(role("alertdialog", { name: "Delete?" })).toBeTruthy();
});

test("SelectMenu groups: headings name their options, and the keyboard and typeahead skip them", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <SelectMenu
      aria-label="Channel" onValueChange={onValueChange}
      options={[
        { value: "all", label: "All channels" },
        { type: "separator" },
        { type: "group", label: "Text", options: [{ value: "general", label: "general" }, { value: "memes", label: "memes" }] },
        { type: "group", label: "Voice", options: [{ value: "lounge", label: "lounge" }] },
      ]}
    />,
  );
  await user.click(role("combobox", { name: "Channel" }));
  const list = role("listbox");
  expect(within(list).getAllByRole("option").map((o) => o.textContent)).toEqual(["All channels", "general", "memes", "lounge"]);
  const text = within(list).getByRole("group", { name: "Text" });
  expect(within(text).getAllByRole("option").map((o) => o.textContent)).toEqual(["general", "memes"]);
  await expectAccessible();
  await user.keyboard("{ArrowDown}");
  expect(role("option", { name: "general" }).hasAttribute("data-active")).toBe(true);
  await user.keyboard("{End}");
  expect(role("option", { name: "lounge" }).hasAttribute("data-active")).toBe(true);
  await user.keyboard("m{Enter}");
  expect(onValueChange).toHaveBeenLastCalledWith("memes");
  expect(role("combobox", { name: "Channel" }).textContent).toContain("memes");
});

test("Popover matchWidth is at least as wide as its trigger, and offset reaches DropdownMenu", async () => {
  const user = userEvent.setup();
  const rect = { left: 10, top: 10, width: 180, height: 40, right: 190, bottom: 50, x: 10, y: 10, toJSON: () => "" };
  render(
    <>
      <Popover matchWidth label="Filters" trigger={<Button ref={(el) => { if (el) el.getBoundingClientRect = () => rect; }}>Filters</Button>}><p>Body</p></Popover>
      <DropdownMenu offset={20} trigger={<Button ref={(el) => { if (el) el.getBoundingClientRect = () => rect; }}>More</Button>} items={[{ label: "Rename", onSelect: () => {} }]} />
    </>,
  );
  await user.click(role("button", { name: "Filters" }));
  expect(role("dialog", { name: "Filters" }).style.minWidth).toBe("180px");
  await user.keyboard("{Escape}");
  const view = document.documentElement;
  Object.defineProperty(view, "clientWidth", { configurable: true, value: 1000 });
  Object.defineProperty(view, "clientHeight", { configurable: true, value: 800 });
  try {
    await user.click(role("button", { name: "More" }));
    expect(role("menu").closest<HTMLElement>(".amo-pop")!.style.top).toBe("70px"); // 50 + 20
  } finally {
    delete (view as { clientWidth?: number }).clientWidth;
    delete (view as { clientHeight?: number }).clientHeight;
  }
});
