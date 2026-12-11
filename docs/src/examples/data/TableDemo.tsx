import { Status, Table, Tag, type TableColumn } from "amo-ui";

interface Node { id: string; name: string; region: string; load: number; latency: number; status: "stable" | "fault" | "init" }

const nodes: Node[] = [
  { id: "trs-933", name: "Typhoon", region: "EU-W", load: 72, latency: 0.8, status: "stable" },
  { id: "xrt-2307", name: "Off-grid", region: "—", load: 0, latency: 0, status: "fault" },
  { id: "arc-108", name: "Archive", region: "US-E", load: 31, latency: 12.4, status: "stable" },
  { id: "sxg-054", name: "Surge", region: "AP-S", load: 94, latency: 41.2, status: "init" },
  { id: "core-07", name: "Core", region: "EU-C", load: 58, latency: 3.1, status: "stable" },
];

type Col = "id" | "name" | "region" | "load" | "latency" | "status";
const columns: TableColumn<Node, Col>[] = [
  { key: "id", header: "Node", mono: true, rowHeader: true, sortable: true },
  { key: "name", header: "Name", sortable: true },
  { key: "region", header: "Region", render: (n) => <Tag>{n.region}</Tag> },
  { key: "load", header: "Load", align: "end", sortable: true, render: (n) => `${n.load}%` },
  { key: "latency", header: "Latency", align: "end", mono: true, sortValue: (n) => (n.status === "fault" ? null : n.latency), render: (n) => (n.status === "fault" ? "—" : `${n.latency.toFixed(1)} ms`) },
  {
    key: "status", header: "Status",
    sortValue: (n) => ({ fault: 0, init: 1, stable: 2 })[n.status],
    render: (n) => <Status tone={n.status === "stable" ? "ok" : n.status === "fault" ? "fault" : "accent"} live={n.status === "init"}>{n.status}</Status>,
  },
];

export default function TableDemo() {
  return (
    <Table<Node, Col>
      caption="Nodes / 5 registered"
      columns={columns}
      rows={nodes}
      rowKey={(n) => n.id}
      defaultSort={{ key: "load", direction: "descending" }}
      isSelected={(n) => n.id === "core-07"}
      numbered
      style={{ minWidth: 560 }}
    />
  );
}
