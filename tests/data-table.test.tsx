import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { DataTable, toCSV, type DataTableColumn, type DataTableProps } from "amo-ui";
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
  await user.type(screen.getByRole("searchbox"), "z");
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
