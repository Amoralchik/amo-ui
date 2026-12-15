import { Card, DonutChart } from "amo-ui";
import { channels } from "../../chart-data";

export default function DonutDemo() {
  return (
    <Card title="Share of messages" style={{ width: "100%" }}>
      <DonutChart label="Share of messages by channel" parts={channels} centerLabel="messages" maxParts={5} />
    </Card>
  );
}
