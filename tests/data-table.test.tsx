import { useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DataTable, readTableParams, toCSV, writeTableParams, type DataTableColumn, type DataTableProps } from "amo-ui";
import { expectAccessible } from "./axe";

interface Member { id: string; name: string; level: number | null; role: "admin" | "member" }
// 12 members: M1 … M12. Every third one is an admin, and M5 has no level.
const rows: Member[] = Array.from({ length: 12 }, (_, i) => ({
  id: `m${i + 1}`, name: `M${i + 1}`, level: i === 4 ? null : (i * 7) % 12, role: i % 3 === 0 ? "admin" : "member",
}));
const columns: DataTableColumn<Member>[] = [
  { key: "name", header: "Name", rowHeader: true, sortable: true },
  { key: "level", header: "Level", sortable: true },
  { key: "role", header: "Role" },
];
const setup = (props: Partial<DataTableProps<Member>> = {}) => {
  render(<DataTable label="Members" columns={columns} rows={rows} rowKey={(r) => r.id} defaultPageSize={5} pageSizes={[5, 10]} {...props} />);
  return userEvent.setup();
};
const names = () => screen.queryAllByRole("rowheader").map((c) => c.textContent);
const status = () => screen.getByRole("status").textContent;
const press = (name: string | RegExp) => screen.getByRole("button", { name });

test("sorts a column both ways, numbers as numbers, missing values last", async () => {
  const user = setup({ pageSize: false });
  await user.click(press(/Name/));
  expect(names().slice(0, 3)).toEqual(["M1", "M2", "M3"]); // not M1, M10, M11
  expect(screen.getByRole("columnheader", { name: /Name/ }).getAttribute("aria-sort")).toBe("ascending");
  await user.click(press(/Name/));
  expect(names()[0]).toBe("M12");
  await user.click(press(/Level/));
  expect(names().at(-1)).toBe("M5");
  await user.click(press(/Level/));
  expect(names().at(-1)).toBe("M5");
});

test("pages through the rows, and searching goes back to page one", async () => {
  const user = setup();
  expect(status()).toBe("1–5 of 12");
  await user.click(press("Next page"));
  expect(names()).toEqual(["M6", "M7", "M8", "M9", "M10"]);
  await user.type(screen.getByRole("searchbox", { name: "Search Members" }), "m1");
  expect(names()).toEqual(["M1", "M10", "M11", "M12"]);
  expect(status()).toBe("1–4 of 4");
});

test("a new page size keeps the first visible row in view", async () => {
  const user = setup();
  await user.click(press("Next page"));
  await user.click(press("Next page"));
  expect(names()[0]).toBe("M11");
  await user.selectOptions(screen.getByRole("combobox", { name: "Rows" }), "10");
  expect(names()).toEqual(["M11", "M12"]);
});

test("filters combine, and an empty result can be cleared", async () => {
  const user = setup({ filters: [{ key: "role", label: "Role", options: [{ value: "admin" }, { value: "member" }] }] });
  await user.click(press("Role"));
  await user.click(screen.getByRole("menuitemcheckbox", { name: "admin" }));
  await user.keyboard("{Escape}");
  expect(names()).toEqual(["M1", "M4", "M7", "M10"]);
  await user.type(screen.getByRole("searchbox"), "nobody");
  expect(status()).toBe("0 rows");
  await user.click(press("Clear filters"));
  expect(status()).toBe("1–5 of 12");
});

describe("selection", () => {
  test("picks a page, then everything, and hands the rows to bulk actions", async () => {
    const bulk = vi.fn((s: { keys: readonly string[] }) => <span>{s.keys.length} picked</span>);
    const user = setup({ selectable: true, bulkActions: bulk });
    const all = screen.getByRole<HTMLInputElement>("checkbox", { name: "Select all rows on this page" });
    await user.click(screen.getByRole("checkbox", { name: "Select M2" }));
    expect(all.indeterminate).toBe(true);
    await user.click(all);
    expect(screen.getByText("5 picked")).toBeTruthy();
    await user.click(press("Select all 12"));
    expect(screen.getByText("12 picked")).toBeTruthy();
    await expectAccessible();
    await user.click(press("Clear"));
    expect(screen.queryByText(/picked/)).toBeNull();
  });
  test("exports the selected rows only", async () => {
    const onExport = vi.fn();
    const user = setup({ selectable: true, onExport });
    await user.click(screen.getByRole("checkbox", { name: "Select M3" }));
    await user.click(press("Export 1"));
    expect(onExport).toHaveBeenCalledExactlyOnceWith("Name,Level,Role\r\nM3,2,member", [rows[2]]);
  });
});

test("hidden columns are remembered, and broken storage is ignored", async () => {
  localStorage.setItem("cols", "{nope");
  const user = setup({ storageKey: "cols" });
  await user.click(press("Columns"));
  await user.click(screen.getByRole("menuitemcheckbox", { name: "Level" }));
  expect(screen.queryByRole("columnheader", { name: /Level/ })).toBeNull();
  expect(localStorage.getItem("cols")).toBe('["level"]');
  await user.click(screen.getByRole("menuitem", { name: "Reset columns" }));
  expect(screen.getByRole("columnheader", { name: /Level/ })).toBeTruthy();
  expect(localStorage.getItem("cols")).toBeNull();
});

test("manual mode shows rows as given and reports what to fetch", async () => {
  const onSortChange = vi.fn();
  const onQueryChange = vi.fn();
  const onPageChange = vi.fn();
  function Server() {
    const [page, setPage] = useState(1);
    return (
      <DataTable
        label="Members" manual total={40} columns={columns} rows={[rows[3]!, rows[1]!]} rowKey={(r) => r.id} pageSize={2}
        page={page} onPageChange={(p) => { setPage(p); onPageChange(p); }} onSortChange={onSortChange} onQueryChange={onQueryChange}
      />
    );
  }
  const user = userEvent.setup();
  render(<Server />);
  expect(status()).toBe("1–2 of 40");
  await user.click(press("Next page"));
  expect(onPageChange).toHaveBeenLastCalledWith(2);
  expect(status()).toBe("3–4 of 40");
  await user.click(press(/Name/));
  expect(onSortChange).toHaveBeenLastCalledWith({ key: "name", direction: "ascending" });
  expect(onPageChange).toHaveBeenLastCalledWith(1);
  await user.type(screen.getByRole("searchbox"), "z{Enter}");
  expect(onQueryChange).toHaveBeenLastCalledWith("z");
  expect(names()).toEqual(["M4", "M2"]); // order and rows untouched
});

test("the first load shows placeholders, not rows", async () => {
  setup({ rows: [], loading: true });
  expect(status()).toBe("Loading…");
  const table = screen.getByRole("table", { name: "Members" });
  expect(table.getAttribute("aria-busy")).toBe("true");
  expect(within(table).getAllByRole("row").length).toBeGreaterThan(1);
  await expectAccessible();
});

describe("toCSV", () => {
  type Row = { a: unknown; b?: unknown };
  const cols: DataTableColumn<Row>[] = [{ key: "a", header: "A" }, { key: "b", header: <b>x</b>, label: "B, total" }];
  test("quotes commas, quotes and line breaks", () => {
    expect(toCSV(cols, [{ a: 'say "hi"', b: "x\ny" }])).toBe('A,"B, total"\r\n"say ""hi""","x\ny"');
  });
  test("defuses text a spreadsheet would run as a formula, but keeps negative numbers", () => {
    expect(toCSV(cols, [{ a: "=SUM(A1)", b: -4 }, { a: "@x", b: "-4" }])).toBe("A,\"B, total\"\r\n'=SUM(A1),-4\r\n'@x,'-4");
  });
  test("leaves missing values and objects empty, and writes dates as ISO", () => {
    expect(toCSV(cols, [{ a: null, b: {} }, { a: new Date(Date.UTC(2026, 0, 2)), b: 0 }])).toBe('A,"B, total"\r\n,\r\n2026-01-02T00:00:00.000Z,0');
  });
  test("csvValue={false} drops a column", () => {
    expect(toCSV([{ key: "a", header: "A" }, { key: "b", header: "B", csvValue: false }], [{ a: 1, b: 2 }])).toBe("A\r\n1");
  });
});

describe("search delay", () => {
  const type = (text: string) => fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });
  const text = () => screen.getByRole<HTMLInputElement>("searchbox").value;
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  const table = (props: Partial<DataTableProps<Member>>) => <DataTable label="Members" manual total={40} columns={columns} rows={rows} rowKey={(r) => r.id} {...props} />;
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  test("manual mode reports once per pause in typing", () => {
    const onQueryChange = vi.fn();
    render(table({ onQueryChange }));
    for (const part of ["m", "mo", "mos"]) { type(part); wait(200); }
    expect(text()).toBe("mos");
    expect(onQueryChange).not.toHaveBeenCalled();
    wait(50);
    expect(onQueryChange.mock.calls).toEqual([["mos"]]);
    type("moss");
    wait(250);
    expect(onQueryChange.mock.calls).toEqual([["mos"], ["moss"]]);
  });

  test("Enter reports at once, and not again after the pause", () => {
    const onQueryChange = vi.fn();
    render(table({ onQueryChange }));
    type("moss");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });
    expect(onQueryChange.mock.calls).toEqual([["moss"]]);
    wait(1000);
    expect(onQueryChange).toHaveBeenCalledOnce();
  });

  test("a change from outside replaces the text and what was waiting", () => {
    const onQueryChange = vi.fn();
    const { rerender } = render(table({ query: "a", onQueryChange }));
    type("ab");
    rerender(table({ query: "from the URL", onQueryChange }));
    expect(text()).toBe("from the URL");
    wait(1000);
    expect(onQueryChange).not.toHaveBeenCalled();
  });

  test("our own change coming back late doesn't undo later typing", () => {
    const onQueryChange = vi.fn();
    const { rerender } = render(table({ query: "", onQueryChange }));
    type("a");
    wait(250);
    type("ab");
    rerender(table({ query: "a", onQueryChange }));
    expect(text()).toBe("ab");
    wait(250);
    expect(onQueryChange.mock.calls).toEqual([["a"], ["ab"]]);
  });

  test("leaving the page drops a waiting search", () => {
    const onQueryChange = vi.fn();
    const { unmount } = render(table({ onQueryChange }));
    type("a");
    unmount();
    wait(1000);
    expect(onQueryChange).not.toHaveBeenCalled();
  });
});

describe("errors", () => {
  test("without rows the error takes the table's place, and the retry hands focus to it", async () => {
    const onRetry = vi.fn();
    const user = setup({ rows: [], error: new Error("Too slow"), onRetry });
    expect(screen.getByRole("alert").textContent).toContain("Too slow");
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText(/Nothing here yet|0 rows/)).toBeNull();
    await expectAccessible();
    await user.click(press("Try again"));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Members" }));
  });
  test("with rows on screen it stands above them", () => {
    setup({ error: "Offline" });
    expect(screen.getByRole("alert").textContent).toContain("Offline");
    expect(names()).toHaveLength(5);
  });
  test("a new load hides it", () => {
    setup({ rows: [], error: "Offline", loading: true });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(status()).toBe("Loading…");
  });
});

test("hiding the sorted column goes back to the default sort and page one", async () => {
  const onSortChange = vi.fn();
  const user = setup({ defaultSort: { key: "name", direction: "descending" }, onSortChange });
  await user.click(press(/Level/));
  await user.click(press("Next page"));
  await user.click(press("Columns"));
  await user.click(screen.getByRole("menuitemcheckbox", { name: "Role" }));
  expect(onSortChange).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("menuitemcheckbox", { name: "Level" }));
  expect(onSortChange).toHaveBeenLastCalledWith({ key: "name", direction: "descending" });
  expect(names()[0]).toBe("M12");
});

test("the range pager steps and stops at both ends", async () => {
  const user = setup({ pager: "range" });
  const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
  expect(screen.queryByRole("button", { name: /^Page / })).toBeNull();
  expect(button("Previous page").disabled).toBe(true);
  await user.click(button("Next page"));
  await user.click(button("Next page"));
  expect(status()).toBe("11–12 of 12");
  expect(button("Next page").disabled).toBe(true);
  await expectAccessible();
});

describe("cards", () => {
  test("the Sort menu starts a column its own way and flips the active one", async () => {
    const onSortChange = vi.fn();
    const user = setup({ cards: true, onSortChange, columns: [columns[0]!, { ...columns[1]!, firstSort: "descending" }, columns[2]!] });
    const pick = async (name: string | RegExp) => { await user.click(press(/^Sort/)); await user.click(screen.getByRole("menuitemradio", { name })); };
    await pick("Level");
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "level", direction: "descending" });
    expect(press(/^Sort/).textContent).toBe("Sort: Level");
    await pick(/Level/);
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "level", direction: "ascending" });
    await user.click(press(/^Sort/));
    expect(screen.getAllByRole("menuitemradio").map((i) => i.getAttribute("aria-checked"))).toEqual(["false", "true"]);
  });
  test("cells keep their roles and carry their column's name", async () => {
    setup({ cards: true, selectable: true });
    const row = screen.getAllByRole("row")[1]!;
    expect([...row.children].map((c) => [c.getAttribute("role"), c.getAttribute("data-label")])).toEqual([
      ["cell", "Select all rows on this page"], ["rowheader", "Name"], ["cell", "Level"], ["cell", "Role"],
    ]);
    await expectAccessible();
  });
});

describe("URL parameters", () => {
  const options = { columns, defaultSort: { key: "name", direction: "ascending" } } as const;
  test.each([
    ["", { sort: options.defaultSort, page: 1, query: "" }],
    ["?sort=-level&page=3&q=a%20b", { sort: { key: "level", direction: "descending" }, page: 3, query: "a b" }],
    ["?sort=", { sort: null, page: 1, query: "" }],
    ["?sort=role&page=-2", { sort: options.defaultSort, page: 1, query: "" }], // role can't sort
    ["?sort=password&page=1e9", { sort: options.defaultSort, page: 1, query: "" }],
  ] as const)("reads %j", (search, state) => expect(readTableParams(search, options)).toEqual(state));

  test("writes only what differs, keeps the rest, and reads back the same", () => {
    const write = (search: string, state: object) => writeTableParams(search, state, options).toString();
    expect(write("?tab=voice&page=2", { page: 1 })).toBe("tab=voice");
    expect(write("?page=2", { sort: { key: "level", direction: "descending" } })).toBe("page=2&sort=-level");
    expect(write("?sort=-level&q=x", { sort: options.defaultSort, query: "" })).toBe("");
    expect(write("", { sort: null })).toBe("sort=");
    expect(readTableParams(write("", { sort: null, page: 4, query: "ї & =" }), options)).toEqual({ sort: null, page: 4, query: "ї & =" });
  });

  test("a prefix keeps two tables apart", () => {
    const params = writeTableParams("?page=2", { page: 5 }, { columns, prefix: "m-" });
    expect(params.toString()).toBe("page=2&m-page=5");
    expect(readTableParams(params, { columns }).page).toBe(2);
    expect(readTableParams(params, { columns, prefix: "m-" }).page).toBe(5);
  });
});
