import { Card, LineChart } from "amo-ui";
import { daily } from "../../chart-data";

export default function MultiLineDemo() {
  return (
    <Card title="Text vs voice" style={{ width: "100%" }}>
      <LineChart
        label="Messages and voice minutes per day"
        data={daily}
        x="day"
        series={[{ key: "messages", label: "Messages" }, { key: "voice", label: "Voice minutes" }]}
        height={240}
        showTable
      />
    </Card>
  );
}
