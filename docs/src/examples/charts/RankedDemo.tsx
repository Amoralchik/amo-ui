import { Card, SegmentedBar } from "amo-ui";
import { channels } from "../../chart-data";

export default function RankedDemo() {
  return (
    <Card title="Top channels" style={{ width: "100%" }}>
      <SegmentedBar
        label="Share of messages by channel"
        size="tall"
        ramp="accent"
        parts={channels.slice(0, 4)}
        rest={{ label: "18 more channels", value: 2350 }}
      />
    </Card>
  );
}
