import { AutoGrid, Card, Empty, Panel, Stat, Status, Table, Text } from "amo-ui";

const NODES = [
  { id: "AMO-01", region: "Kyiv", role: "Gateway", uptime: "99.98%", traffic: "1.2 TB", checked: "12:04:31" },
  { id: "AMO-02", region: "Lisbon", role: "Relay", uptime: "99.91%", traffic: "860 GB", checked: "12:04:29" },
  { id: "AMO-03", region: "Osaka", role: "Archive", uptime: "98.70%", traffic: "94 GB", checked: "12:03:58" },
];

export default function Brackets() {
  return (
    <AutoGrid min={260} gap={6} style={{ width: "100%" }}>
      <Panel frame="brackets" title="Voice" meta={<Status tone="ok">Live</Status>}>
        <Text>Three channels are open right now.</Text>
      </Panel>
      <Card frame="brackets" href="#/foundations/marks" index="ENTRY 012" title="Link panel" text="The brackets take the accent on hover." corner />
      <Stat frame="brackets" label="Messages" value="48,210" delta="+12% vs last week" trend="up" />
      <Empty frame="brackets" size="sm" title="No alerts" description="Nothing needs you." />
      <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
        <Table
          frame="brackets"
          caption="Nodes"
          rows={NODES}
          rowKey={(n) => n.id}
          style={{ minWidth: 820 }}
          columns={[
            { key: "id", header: "Node", mono: true, rowHeader: true },
            { key: "region", header: "Region" },
            { key: "role", header: "Role" },
            { key: "uptime", header: "Uptime", align: "end" },
            { key: "traffic", header: "Traffic", align: "end" },
            { key: "checked", header: "Checked", align: "end", mono: true },
          ]}
        />
      </div>
    </AutoGrid>
  );
}
