import { useEffect, useState } from "react";
import { DataTable, type DataTableColumn, type SortState } from "amo-ui";
import { members, type Member } from "../../member-data";

type Col = "name" | "level" | "messages";
const columns: DataTableColumn<Member, Col>[] = [
  { key: "name", header: "Member", rowHeader: true, sortable: true },
  { key: "level", header: "Level", align: "end", sortable: true, firstSort: "descending" },
  { key: "messages", header: "Messages", align: "end", sortable: true, firstSort: "descending" },
];
interface Request { query: string; sort: SortState<Col> | null; page: number; size: number }

/** Stands in for your API: searches, sorts and cuts one page, after a delay. */
function fetchMembers({ query, sort, page, size }: Request, signal: AbortSignal) {
  return new Promise<{ rows: Member[]; total: number }>((done) => {
    const t = setTimeout(() => {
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

  useEffect(() => {
    const ctl = new AbortController();
    setLoading(true);
    void fetchMembers({ query, sort, page, size: 5 }, ctl.signal).then((d) => { setData(d); setLoading(false); });
    return () => ctl.abort();
  }, [query, sort, page]);

  return (
    <DataTable
      label="Members from a server"
      manual
      columns={columns}
      rows={data.rows}
      total={data.total}
      rowKey={(m) => m.id}
      loading={loading}
      query={query}
      onQueryChange={setQuery}
      sort={sort}
      onSortChange={setSort}
      page={page}
      onPageChange={setPage}
      pageSize={5}
      pageSizes={[]}
      columnMenu={false}
      dense
    />
  );
}
