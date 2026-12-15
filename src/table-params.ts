import type { SortState } from "./components/Data";

/** What a data table keeps in the URL. */
export interface TableParams<K extends string = string> {
  /** null means unsorted. */
  sort: SortState<K> | null;
  /** 1-based. */
  page: number;
  /** The search text. */
  query: string;
}

export interface TableParamsOptions<K extends string = string> {
  /** Your table's columns. A sort by any other key, or by one that can't sort, is ignored. */
  columns: readonly { key: K; sortable?: boolean; sortValue?: unknown }[];
  /** Put before each name, for two tables on one page: "m-" gives "m-sort", "m-page" and "m-q". */
  prefix?: string;
  /** The sort without a parameter. Pass the same one as `defaultSort` to the table. */
  defaultSort?: SortState<K> | null;
}

/** Anything with a query string: "?sort=name", URLSearchParams, or what a router returns. */
type Search = string | { toString(): string };

/**
 * Read a table's sort, page and search text from the URL. Bad values fall back to the defaults.
 * ```ts
 * const { sort, page, query } = readTableParams(location.search, { columns });
 * ```
 */
export function readTableParams<K extends string = string>(search: Search, { columns, prefix = "", defaultSort = null }: TableParamsOptions<K>): TableParams<K> {
  const params = new URLSearchParams(search.toString());
  const raw = params.get(`${prefix}sort`);
  const page = params.get(`${prefix}page`) ?? "";
  const find = (key: string) => columns.find((c) => c.key === key && (c.sortable || c.sortValue !== undefined))?.key;
  let sort = defaultSort;
  if (raw === "") sort = null; // sorting turned off, where the default is on
  else if (raw !== null) {
    const up = find(raw);
    const down = raw.startsWith("-") ? find(raw.slice(1)) : undefined;
    if (up !== undefined) sort = { key: up, direction: "ascending" };
    else if (down !== undefined) sort = { key: down, direction: "descending" };
  }
  return { sort, page: /^[1-9]\d{0,8}$/.test(page) ? Number(page) : 1, query: params.get(`${prefix}q`) ?? "" };
}

/**
 * The same URL parameters with a table's state written in: "sort=-level&page=2&q=fox". Values that
 * are the default are left out, and parameters of other parts of the page stay as they are.
 * ```ts
 * navigate({ search: writeTableParams(location.search, { page: 2 }, { columns }).toString() });
 * ```
 */
export function writeTableParams<K extends string = string>(search: Search, state: Partial<TableParams<K>>, options: TableParamsOptions<K>): URLSearchParams {
  const { prefix = "", defaultSort = null } = options;
  const { sort, page, query } = { ...readTableParams(search, options), ...state };
  const params = new URLSearchParams(search.toString());
  const put = (name: string, value: string | null) => {
    if (value === null) params.delete(prefix + name);
    else params.set(prefix + name, value);
  };
  const same = sort?.key === defaultSort?.key && sort?.direction === defaultSort?.direction;
  put("sort", same ? null : sort ? `${sort.direction === "descending" ? "-" : ""}${sort.key}` : "");
  put("page", page > 1 ? String(page) : null);
  put("q", query || null);
  return params;
}
