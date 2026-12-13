import { useState } from "react";
import { Button, DataTable, Status, Tag, type DataTableColumn } from "amo-ui";
import { members, type Member } from "../../member-data";

type Col = "name" | "role" | "status" | "level" | "messages" | "voiceMin" | "topChannel" | "joined";
const hours = (min: number) => `${Math.floor(min / 60)}h ${min % 60}m`;

const columns: DataTableColumn<Member, Col>[] = [
  { key: "name", header: "Member", rowHeader: true, sortable: true },
  { key: "role", header: "Role", sortable: true, render: (m) => (m.role === "Member" ? m.role : <Tag>{m.role}</Tag>) },
  { key: "status", header: "Status", render: (m) => <Status tone={m.status === "online" ? "ok" : m.status === "idle" ? "accent" : undefined}>{m.status}</Status> },
  { key: "level", header: "Level", numeric: true, sortable: true, firstSort: "descending" },
  { key: "messages", header: "Messages", numeric: true, sortable: true, firstSort: "descending", render: (m) => m.messages.toLocaleString("en-US") },
  { key: "voiceMin", header: "Voice", label: "Voice minutes", numeric: true, sortable: true, firstSort: "descending", render: (m) => hours(m.voiceMin) },
  { key: "topChannel", header: "Top channel", render: (m) => <bdi>#{m.topChannel}</bdi> },
  { key: "joined", header: "Joined", mono: true, sortable: true, defaultHidden: true },
];

export default function DataTableDemo() {
  const [said, setSaid] = useState("");
  return (
    <div style={{ display: "grid", gap: 12, width: "100%", minWidth: 0 }}>
      <DataTable
        label="Members"
        columns={columns}
        rows={members}
        rowKey={(m) => m.id}
        defaultSort={{ key: "messages", direction: "descending" }}
        searchPlaceholder="Name, role, channel"
        filters={[
          { key: "role", label: "Role", options: [{ value: "Admin" }, { value: "Mod" }, { value: "Member" }] },
          { key: "status", label: "Status", options: [{ value: "online", label: "Online" }, { value: "idle", label: "Idle" }, { value: "offline", label: "Offline" }] },
        ]}
        selectable
        bulkActions={({ rows, clear }) => (
          <Button size="sm" onClick={() => { setSaid(`Gave a role to ${rows.map((r) => r.name).join(", ")}`); clear(); }}>Give role</Button>
        )}
        pinFirst
        storageKey="amo-docs-members"
        exportName="members"
        minWidth={820}
      />
      {said && <p role="status" className="amo-micro">{said}</p>}
    </div>
  );
}
