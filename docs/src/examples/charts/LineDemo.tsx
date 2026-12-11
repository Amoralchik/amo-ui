import { Card, LineChart } from "amo-ui";
import { daily } from "../../chart-data";

export default function LineDemo() {
  return (
    <Card title="Messages per day" style={{ width: "100%" }}>
      <LineChart
        label="Messages per day, last 14 days"
        data={daily}
        x="day"
        series={[{ key: "messages", label: "Messages" }]}
        area
        referenceLines={[{ value: 1300, label: "Avg" }]}
      />
    </Card>
  );
}
