import { Card, DonutChart, SegmentedBar } from "amo-ui";
import { channels } from "../../chart-data";

export default function DonutDemo() {
  return (
    <div style={{ display: "grid", gap: 16, width: "100%" }}>
      <Card title="Share of messages">
        <DonutChart label="Share of messages by channel" parts={channels} centerLabel="messages" maxParts={5} />
      </Card>
      <Card title="Text vs voice">
        <SegmentedBar label="Activity by kind" size="tall" parts={[{ label: "Text", value: 17420 }, { label: "Voice", value: 8960 }, { label: "Stage", value: 1310 }]} />
      </Card>
    </div>
  );
}
