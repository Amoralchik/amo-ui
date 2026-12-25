import { isValidElement, useEffect, useId, useMemo, useRef, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { formatNumber } from "../format";
import { cx, px, type Length } from "../utils";
import { Button, IconButton } from "./Button";
import { Table, cellValue, sortRows, type SortState, type TableColumn } from "./Data";
import { DataState, Skeleton, errorText } from "./Display";
import { Alert } from "./Feedback";
import { Checkbox, Input, Select } from "./Form";
import { Pagination } from "./Navigation";
import { DropdownMenu, type MenuEntry } from "./Overlay";
import { useWords } from "./Provider";

export interface DataTableColumn<T, K extends string = string> extends TableColumn<T, K> {
  /** Plain-text name for the columns menu and CSV header, when `header` is not a string. */
  label?: string;
  /** Text the search box matches. Default: row[key]. false leaves the column out. */
  searchValue?: ((row: T) => string | number | null | undefined) | false;
  /** Value written to CSV. Default: row[key]. false leaves the column out. */
  csvValue?: ((row: T) => string | number | boolean | null | undefined) | false;
  /** Whether the columns menu can hide it. Default true, false for the row header. */
  hideable?: boolean;
  /** Hidden until it is turned on in the columns menu. */
  defaultHidden?: boolean;
}

/* ============================================================
   CSV
   ============================================================ */
const columnLabel = (c: { label?: string; header: ReactNode; key: string }): string =>
  c.label ?? (typeof c.header === "string" ? c.header : c.key);
const plain = (v: unknown): string => (v == null || typeof v === "object" || typeof v === "function" ? "" : String(v));

function csvCell(v: unknown): string {
  let s = v instanceof Date ? v.toISOString() : plain(v);
  // Text starting like a formula would run when a spreadsheet opens the file; a leading ' keeps it text.
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rows as CSV text (CRLF lines, quoted where needed, formula-like text defused). */
export function toCSV<T, K extends string = string>(columns: readonly DataTableColumn<T, K>[], rows: readonly T[]): string {
  const cols = columns.filter((c) => c.csvValue !== false);
  const lines = [cols.map((c) => csvCell(columnLabel(c)))];
  for (const row of rows) lines.push(cols.map((c) => csvCell(c.csvValue ? c.csvValue(row) : cellValue(row, c.key))));
  return lines.map((l) => l.join(",")).join("\r\n");
}

function download(name: string, text: string) {
  // The BOM makes Excel read it as UTF-8.
  const url = URL.createObjectURL(new Blob(["﻿", text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name.endsWith(".csv") ? name : `${name}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ============================================================
   Data table
   ============================================================ */
export interface DataTableFilter<T> {
  /** The field it filters by. */
  key: string;
  /** The visible text. */
  label: string;
  /** The choices. Several in one filter mean "or". */
  options: readonly { value: string; label?: string }[];
  /** Does the row have this option? Default: row[key] equals the value. */
  match?: (row: T, value: string) => boolean;
}
export type FilterValues = Readonly<Record<string, readonly string[]>>;

export interface DataTableSelection<T> {
  /** Keys of the selected rows. */
  keys: readonly string[];
  /** The selected rows among `rows` (with a server-side table: those on this page). */
  rows: readonly T[];
  /** Selects nothing. */
  clear: () => void;
}

export interface DataTableProps<T, K extends string = string> extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Accessible name of the table: "Members". */
  label: string;
  /** Everything a `Table` column takes, and more. */
  columns: readonly DataTableColumn<T, K>[];
  /** The data. With `manual`: one page of it. */
  rows: readonly T[];
  /** Stable unique key; selection is kept by it. */
  rowKey: (row: T) => string;
  /** Name of a row for its checkbox. Default: the row-header cell, else the key. */
  rowLabel?: (row: T) => string;

  /** Controlled sorting. */
  sort?: SortState<K> | null;
  /** First sorting, when uncontrolled. */
  defaultSort?: SortState<K> | null;
  /** Called when the sorting changes. null means unsorted. */
  onSortChange?: (sort: SortState<K> | null) => void;

  /** Search box. Default true. */
  searchable?: boolean;
  /** Shown in the empty search field. */
  searchPlaceholder?: string;
  /** Controlled search text. */
  query?: string;
  /** Called with the search text. */
  onQueryChange?: (query: string) => void;
  /** Milliseconds without typing before the search applies. Enter applies it at once. Default 250 with `manual`, else 0. */
  searchDelay?: number;

  /** Menus of checkboxes: options inside one filter are "or", filters combine with "and". */
  filters?: readonly DataTableFilter<T>[];
  /** Controlled filters, by their key. */
  filterValues?: FilterValues;
  /** Called when a filter changes. */
  onFilterValuesChange?: (values: FilterValues) => void;

  /** Rows per page, or false for one long list. */
  pageSize?: number | false;
  /** Default 10. */
  defaultPageSize?: number;
  /** Called when another page size is chosen. */
  onPageSizeChange?: (size: number) => void;
  /** Choices for rows per page. Default [10, 25, 50]; [] hides the control. */
  pageSizes?: readonly number[];
  /** Current page, 1-based. */
  page?: number;
  /** Called with the page to show. */
  onPageChange?: (page: number) => void;
  /** "pages": numbered pages. "range": only previous and next beside "1–25 of 340", for dense lists. Default "pages". */
  pager?: "pages" | "range";

  /** A box in front of every row. */
  selectable?: boolean;
  /** Controlled selection: row keys. */
  selected?: readonly string[];
  /** Selected at first, when uncontrolled. */
  defaultSelected?: readonly string[];
  /** Called with the selected keys. */
  onSelectedChange?: (keys: readonly string[]) => void;
  /** Buttons shown while rows are selected. */
  bulkActions?: (selection: DataTableSelection<T>) => ReactNode;

  /** Columns menu. Default true. */
  columnMenu?: boolean;
  /** localStorage key that remembers hidden columns. */
  storageKey?: string;
  /** Keep the first column in view on sideways scroll. */
  pinFirst?: boolean;

  /** File name for the Export button: every row that passes the filters, or the selected ones. */
  exportName?: string;
  /** Handle the export yourself instead of downloading. */
  onExport?: (csv: string, rows: readonly T[]) => void;

  /**
   * Server-side mode: `rows` is the current page, already searched, sorted and cut. Give `total`
   * (all matching rows) and fetch from the on…Change callbacks.
   */
  manual?: boolean;
  /** With `manual`: how many rows the server has. */
  total?: number;
  /** Skeleton rows on the first load; after that the old rows dim. */
  loading?: boolean;
  /** The load failed: an Error or a sentence. Shown instead of an empty table, or above the rows already there. */
  error?: unknown;
  /** Adds a "Try again" button to the error. */
  onRetry?: () => void;
  /** Shown when there are no rows at all. */
  empty?: ReactNode;
  /** Extra controls at the right of the toolbar. */
  toolbar?: ReactNode;
  /** Lower rows. */
  dense?: boolean;
  /** Shades every second row. */
  striped?: boolean;
  /** Scrolls from this height on. */
  maxHeight?: Length;
  /** Narrower than this, the table scrolls sideways. */
  minWidth?: Length;
  /**
   * Where the table has less than 640px, show each row as a card: the row header as its title, the other
   * columns as label and value. The toolbar then gets a Sort menu, as cards have no headers to click.
   */
  cards?: boolean;
}

function useControlled<V>(value: V | undefined, initial: V, onChange?: (v: V) => void): [V, (v: V) => void] {
  const [inner, setInner] = useState(initial);
  return [value === undefined ? inner : value, (v) => { if (value === undefined) setInner(v); onChange?.(v); }];
}

/** The search field's own text, handed on after a pause in typing. */
function useDelayedText(value: string, delay: number, commit: (text: string) => void) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const known = useRef(value); // what we sent or received last
  const latest = useRef({ value, commit });
  useEffect(() => { latest.current = { value, commit }; });
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    // Only a change from outside replaces the text: our own comes back while the user may type on.
    if (value === known.current) return;
    known.current = value;
    clearTimeout(timer.current);
    setDraft(value);
  }, [value]);
  const send = (text: string) => {
    clearTimeout(timer.current);
    known.current = text;
    if (text !== latest.current.value) latest.current.commit(text);
  };
  return {
    text: delay > 0 ? draft : value,
    type: (text: string) => {
      setDraft(text);
      clearTimeout(timer.current);
      if (delay > 0) timer.current = setTimeout(() => send(text), delay);
      else send(text);
    },
    send,
    /** Drop text that is not sent yet. */
    clear: () => { clearTimeout(timer.current); setDraft(""); },
  };
}

const SELECT = "__select";
const SELECT_WIDTH = 44;

/**
 * Table with search, filters, a columns menu, row selection with bulk actions, paging and CSV
 * export. Works on the rows it is given, or drives a server with `manual`.
 */
export function DataTable<T, K extends string = string>({
  label, columns, rows, rowKey, rowLabel, sort: sortProp, defaultSort = null, onSortChange,
  searchable = true, searchPlaceholder, query: queryProp, onQueryChange, searchDelay,
  filters, filterValues: filterProp, onFilterValuesChange,
  pageSize: sizeProp, defaultPageSize = 10, onPageSizeChange, pageSizes = [10, 25, 50], page: pageProp, onPageChange, pager = "pages",
  selectable, selected: selectedProp, defaultSelected = [], onSelectedChange, bulkActions,
  columnMenu = true, storageKey, pinFirst, exportName, onExport, manual, total, loading, error, onRetry, empty: emptyProp,
  toolbar, dense, striped, maxHeight, minWidth, cards, className, ...rest
}: DataTableProps<T, K>) {
  const { labels: { dataTable: t, dataState, pagination }, locale } = useWords();
  const num = (n: number) => formatNumber(n, locale);
  const empty = emptyProp === undefined ? t.empty : emptyProp;
  // Inside, keys are plain strings: the checkbox column adds one of its own.
  const cols = columns as readonly unknown[] as readonly DataTableColumn<T>[];
  type Col = DataTableColumn<T>;
  const body = useRef<HTMLDivElement>(null);
  const sizeId = useId();

  const [sort, setSort] = useControlled<SortState<K> | null>(sortProp, defaultSort, onSortChange);
  const [query, setQuery] = useControlled(queryProp, "", onQueryChange);
  const [values, setValues] = useControlled<FilterValues>(filterProp, {}, onFilterValuesChange);
  const [size, setSize] = useControlled<number | false>(sizeProp, defaultPageSize, (n) => { if (n) onPageSizeChange?.(n); });
  const [rawPage, setPage] = useControlled(pageProp, 1, onPageChange);
  const [selected, setSelected] = useControlled<readonly string[]>(selectedProp, defaultSelected, onSelectedChange);

  const toFirst = () => { if (rawPage !== 1) setPage(1); };
  const search = useDelayedText(query, searchDelay ?? (manual ? 250 : 0), (text) => { setQuery(text); toFirst(); });

  // Hidden columns. Storage is read after mount so prerendered markup matches.
  const defaultHidden = () => cols.filter((c) => c.defaultHidden).map((c) => c.key);
  const [hidden, setHiddenState] = useState<readonly string[]>(defaultHidden);
  const canHide = (c: Col) => c.hideable ?? !c.rowHeader;
  const applyHidden = (next: readonly string[]) => {
    setHiddenState(next);
    // Rows in the order of a column nobody can see look random.
    const gone = sort && next.includes(sort.key) && !hidden.includes(sort.key) && cols.some((c) => c.key === sort.key && canHide(c));
    if (!gone || (sort.key === defaultSort?.key && sort.direction === defaultSort.direction)) return;
    setSort(defaultSort);
    toFirst();
  };
  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (Array.isArray(saved)) applyHidden(saved.filter((k): k is string => typeof k === "string"));
    } catch { /* blocked or broken storage: keep the defaults */ }
  }, [storageKey]);
  const setHidden = (next: readonly string[] | null) => {
    applyHidden(next ?? defaultHidden());
    if (!storageKey) return;
    try {
      if (next) localStorage.setItem(storageKey, JSON.stringify(next));
      else localStorage.removeItem(storageKey);
    } catch { /* blocked storage */ }
  };
  const visible = cols.filter((c) => !canHide(c) || !hidden.includes(c.key));

  // Search and filter, then sort, then cut the page.
  const matched = useMemo(() => {
    if (manual) return rows;
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const active = (filters ?? []).filter((f) => values[f.key]?.length);
    if (!terms.length && !active.length) return rows;
    return rows.filter((row) => {
      if (!active.every((f) => values[f.key]!.some((v) => (f.match ? f.match(row, v) : plain(cellValue(row, f.key)) === v)))) return false;
      if (!terms.length) return true;
      const text = cols
        .map((c) => (c.searchValue === false ? "" : plain(c.searchValue ? c.searchValue(row) : cellValue(row, c.key))))
        .join("\n").toLowerCase();
      return terms.every((term) => text.includes(term));
    });
  }, [rows, cols, query, values, filters, manual]);
  const ordered = useMemo(
    () => (manual ? matched : sortRows(matched, cols, sort, locale).map(([r]) => r)),
    [matched, cols, sort, manual, locale],
  );
  const count = manual ? total ?? rows.length : ordered.length;
  const pages = size ? Math.max(1, Math.ceil(count / size)) : 1;
  const page = Math.min(Math.max(1, rawPage), pages);
  const start = size ? (page - 1) * size : 0;
  const shown = manual || !size ? ordered : ordered.slice(start, start + size);

  const anyFilter = Object.values(values).some((v) => v.length > 0);
  const filtering = query.trim() !== "" || anyFilter;
  const setFilter = (key: string, next: readonly string[]) => { setValues({ ...values, [key]: next }); toFirst(); };
  // These buttons disappear once used, so focus moves to the table instead of being lost.
  const refocus = () => body.current?.focus({ preventScroll: true });
  const clearFilters = () => {
    search.clear();
    if (query) setQuery("");
    if (anyFilter) setValues({});
    toFirst();
    refocus();
  };

  // Selection
  const picked = useMemo(() => new Set(selected), [selected]);
  const nameOf = (row: T) => {
    if (rowLabel) return rowLabel(row);
    const head = cols.find((c) => c.rowHeader);
    return (head && plain(cellValue(row, head.key))) || rowKey(row);
  };
  const toggle = (keys: readonly string[], on: boolean) => {
    const next = new Set(selected);
    for (const k of keys) { if (on) next.add(k); else next.delete(k); }
    setSelected([...next]);
  };
  const clearSelection = () => { setSelected([]); refocus(); };
  const pageKeys = shown.map(rowKey);
  const onPage = pageKeys.filter((k) => picked.has(k)).length;
  const selectedRows = selected.length ? rows.filter((r) => picked.has(rowKey(r))) : [];
  const allKeys = !manual && onPage > 0 && onPage === pageKeys.length && ordered.length > pageKeys.length ? ordered.map(rowKey) : [];
  const canSelectAll = allKeys.some((k) => !picked.has(k));

  const doExport = () => {
    const out = selected.length ? sortRows(selectedRows, cols, manual ? null : sort, locale).map(([r]) => r) : ordered;
    const csv = toCSV(visible, out);
    if (onExport) onExport(csv, out);
    else download(exportName ?? label, csv);
  };

  const skeleton = !!loading && rows.length === 0;
  const tableColumns: TableColumn<T, string>[] = visible.map((c, i) => ({
    ...c,
    pin: c.pin ?? (pinFirst && i === 0 ? (selectable ? SELECT_WIDTH - 1 : true) : undefined),
    ...(skeleton && { rowHeader: false, render: () => <Skeleton shape="text" width={i === 0 ? 120 : 56} /> }),
  }));
  if (selectable) {
    tableColumns.unshift({
      key: SELECT,
      width: SELECT_WIDTH,
      pin: pinFirst,
      // In a label of their own, which is the touch target on touch screens.
      header: (
        <label className="amo-check">
          <Checkbox
            aria-label={t.selectPage}
            checked={onPage > 0 && onPage === pageKeys.length}
            indeterminate={onPage > 0 && onPage < pageKeys.length}
            disabled={skeleton || pageKeys.length === 0}
            onChange={(e) => toggle(pageKeys, e.target.checked)}
          />
        </label>
      ),
      render: skeleton ? () => null : (row) => (
        <label className="amo-check">
          <Checkbox aria-label={t.selectRow(nameOf(row))} checked={picked.has(rowKey(row))} onChange={(e) => toggle([rowKey(row)], e.target.checked)} />
        </label>
      ),
    });
  }

  const hideables = cols.filter(canHide);
  const columnItems: MenuEntry[] = [
    ...hideables.map((c): MenuEntry => {
      const on = !hidden.includes(c.key);
      return {
        type: "checkbox",
        key: c.key,
        label: columnLabel(c),
        checked: on,
        disabled: on && visible.length === 1,
        onCheckedChange: (show) => setHidden(show ? hidden.filter((k) => k !== c.key) : [...hidden, c.key]),
      };
    }),
    { type: "separator" },
    { key: "__reset", label: t.resetColumns, onSelect: () => setHidden(null) },
  ];

  // For the cards: picking a new column starts with its own first direction, picking the active one flips it.
  const sortItems = visible.filter((c) => c.sortable || c.sortValue !== undefined).map((c): MenuEntry => {
    const active = sort?.key === c.key ? sort.direction : undefined;
    const next = !active ? c.firstSort ?? "ascending" : active === "ascending" ? "descending" : "ascending";
    return {
      type: "radio",
      key: c.key,
      label: columnLabel(c),
      checked: !!active,
      shortcut: active && <><span className="amo-sr-only">{t[active]}</span><span aria-hidden="true">{active === "ascending" ? "↑" : "↓"}</span></>,
      onSelect: () => { setSort({ key: c.key as K, direction: next }); toFirst(); },
    };
  });
  const sorted = visible.find((c) => c.key === sort?.key);

  const failed = !loading && error != null && error !== false;
  const retry = onRetry && (() => { refocus(); onRetry(); });

  const canExport = exportName !== undefined || !!onExport;
  const sizes = size ? [...new Set([...pageSizes, size])].sort((a, b) => a - b) : [];
  const readout = size && count > 0
    ? t.range(start + 1, Math.min(start + shown.length, count), count, num)
    : t.rows(count, num);

  return (
    <div className={cx("amo-datatable", cards && "amo-datatable--cards", className)} {...rest}>
      <div className="amo-datatable__bar">
        {searchable && (
          <Input
            type="search"
            size="sm"
            className="amo-datatable__search"
            aria-label={t.search(label)}
            placeholder={searchPlaceholder ?? t.searchPlaceholder}
            value={search.text}
            onChange={(e) => search.type(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) search.send(e.currentTarget.value); }}
          />
        )}
        {selected.length > 0 ? (
          <div className="amo-datatable__picked">
            <span className="amo-datatable__count">{t.selected(selected.length, num)}</span>
            {canSelectAll && <Button size="sm" variant="ghost" onClick={() => toggle(allKeys, true)}>{t.selectAll(allKeys.length, num)}</Button>}
            <Button size="sm" variant="ghost" onClick={clearSelection}>{t.clearSelection}</Button>
            <span className="amo-datatable__gap" />
            {bulkActions?.({ keys: selected, rows: selectedRows, clear: clearSelection })}
            {canExport && <Button size="sm" onClick={doExport} disabled={selectedRows.length === 0}>{t.exportSelected(selectedRows.length, num)}</Button>}
          </div>
        ) : (
          <>
            {filters?.map((f) => {
              const on = values[f.key] ?? [];
              return (
                <DropdownMenu
                  key={f.key}
                  trigger={<Button size="sm" variant={on.length ? "ink" : "default"}>{f.label}{on.length ? ` (${on.length})` : ""}</Button>}
                  items={f.options.map((o) => ({
                    type: "checkbox" as const,
                    key: o.value,
                    label: o.label ?? o.value,
                    checked: on.includes(o.value),
                    onCheckedChange: (yes: boolean) => setFilter(f.key, yes ? [...on, o.value] : on.filter((v) => v !== o.value)),
                  }))}
                />
              );
            })}
            {filtering && <Button size="sm" variant="ghost" onClick={clearFilters}>{t.reset}</Button>}
            <span className="amo-datatable__gap" />
            {toolbar}
            {cards && sortItems.length > 0 && (
              <DropdownMenu
                align="end"
                trigger={<Button size="sm" className="amo-datatable__sort">{t.sort}{sorted && `: ${columnLabel(sorted)}`}</Button>}
                items={sortItems}
              />
            )}
            {columnMenu && hideables.length > 0 && (
              <DropdownMenu align="end" trigger={<Button size="sm">{t.columns}</Button>} items={columnItems} />
            )}
            {canExport && <Button size="sm" onClick={doExport} disabled={skeleton || ordered.length === 0}>{t.export}</Button>}
          </>
        )}
      </div>

      <div ref={body} className="amo-datatable__body" role="group" aria-label={label} tabIndex={-1}>
        {failed && rows.length > 0 && (isValidElement(error) ? error : (
          <Alert
            tone="fault"
            className="amo-datatable__fault"
            title={dataState.error}
            actions={retry && <Button size="sm" onClick={retry}>{dataState.retry}</Button>}
          >
            {errorText(error)}
          </Alert>
        ))}
        {failed && rows.length === 0 ? <DataState status="error" error={error} onRetry={retry}>{null}</DataState> : <Table<T, string>
          aria-label={label}
          aria-busy={loading || undefined}
          className={cx(!!loading && !skeleton && "is-stale")}
          columns={tableColumns}
          rows={skeleton ? Array.from({ length: Math.min(size || 5, 10) }, () => ({}) as T) : shown}
          rowKey={skeleton ? undefined : rowKey}
          sort={sort}
          onSortChange={(s) => { setSort(s as SortState<K> | null); toFirst(); }}
          manualSort
          isSelected={selectable && !skeleton ? (r) => picked.has(rowKey(r)) : undefined}
          dense={dense}
          striped={striped}
          maxHeight={maxHeight}
          style={minWidth !== undefined ? { minWidth: px(minWidth) } : undefined}
          empty={filtering ? (
            <span className="amo-datatable__none">
              {t.noMatch}
              <Button size="sm" onClick={clearFilters}>{t.clearFilters}</Button>
            </span>
          ) : empty}
          cardLabel={cards ? (c) => (c.key === SELECT ? t.selectPage : columnLabel(c as Col)) : undefined}
        />}
      </div>

      <div className="amo-datatable__foot">
        <span role="status" className="amo-datatable__count">{skeleton ? t.loading : failed && count === 0 ? "" : <bdi>{readout}</bdi>}</span>
        {pager === "range" && pages > 1 && (
          <nav className="amo-datatable__pager" aria-label={t.pages(label)}>
            <IconButton size="sm" label={pagination.prevPage} icon={<span className="amo-mirror">←</span>} disabled={page <= 1} onClick={() => setPage(page - 1)} />
            <IconButton size="sm" label={pagination.nextPage} icon={<span className="amo-mirror">→</span>} disabled={page >= pages} onClick={() => setPage(page + 1)} />
          </nav>
        )}
        {size !== false && pageSizes.length > 0 && sizes.length > 1 && (
          <span className="amo-datatable__size">
            <label htmlFor={sizeId}>{t.pageSize}</label>
            <Select
              id={sizeId}
              value={String(size)}
              options={sizes.map(String)}
              onChange={(e) => {
                const n = Number(e.target.value);
                setSize(n);
                // Stay on the page that holds the first row now in view.
                const p = Math.floor(start / n) + 1;
                if (p !== rawPage) setPage(p);
              }}
            />
          </span>
        )}
        {pager === "pages" && pages > 1 && <Pagination page={page} count={pages} onPageChange={setPage} aria-label={t.pages(label)} />}
      </div>
    </div>
  );
}
