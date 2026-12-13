import { useEffect, useState } from "react";
import { Button, DataTable, type DataTableColumn, type SortState } from "amo-ui";
import { members, type Member } from "../../member-data";

type Col = "name" | "role" | "level" | "messages";
const columns: DataTableColumn<Member, Col>[] = [
  { key: "name", header: "Member", rowHeader: true, sortable: true },
  { key: "role", header: "Role" },
  { key: "level", header: "Level", numeric: true, sortable: true, firstSort: "descending" },
  { key: "messages", header: "Messages", numeric: true, sortable: true, firstSort: "descending" },
];
interface Request { query: string; sort: SortState<Col> | null; page: number; size: number; offline: boolean }

/** Stands in for your API: searches, sorts and cuts one page, after a delay. */
function fetchMembers({ query, sort, page, size, offline }: Request, signal: AbortSignal) {
  return new Promise<{ rows: Member[]; total: number }>((done, fail) => {
    const t = setTimeout(() => {
      if (offline) return fail(new Error("The server did not answer."));
      const found = members.filter((m) => m.name.toLowerCase().includes(query.trim().toLowerCase()));
      if (sort) {
        const dir = sort.direction === "ascending" ? 1 : -1;
        found.sort((a, b) => (a[sort.key] < b[sort.key] ? -dir : a[sort.key] > b[sort.key] ? dir : 0));
      }
      done({ rows: found.slice((page - 1) * size, page * size), total: found.length });
    }, 600);
    signal.addEventListener("abort", () => clearTimeout(t));
  });
}

export default function ServerTableDemo() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState<Col> | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ rows: Member[]; total: number }>({ rows: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [offline, setOffline] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    const ctl = new AbortController();
    setLoading(true);
    void fetchMembers({ query, sort, page, size: 5, offline }, ctl.signal)
      .then((d) => { setData(d); setError(null); }, setError)
      .finally(() => setLoading(false));
    return () => ctl.abort();
  }, [query, sort, page, offline, tries]);

  return (
    <DataTable
      label="Members from a server"
      manual
      columns={columns}
      rows={data.rows}
      total={data.total}
      rowKey={(m) => m.id}
      loading={loading}
      error={error}
      onRetry={() => { setOffline(false); setTries(tries + 1); }}
      query={query}
      onQueryChange={setQuery}
      sort={sort}
      onSortChange={setSort}
      page={page}
      onPageChange={setPage}
      pageSize={5}
      pageSizes={[]}
      pager="range"
      columnMenu={false}
      cards
      dense
      toolbar={<Button size="sm" variant="ghost" onClick={() => { setOffline(true); setPage(1); }}>Go offline</Button>}
    />
  );
}
