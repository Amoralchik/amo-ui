import { BarChart, Card } from "amo-ui";
import { daily } from "../../chart-data";

export default function BarDemo() {
  return (
    <Card title="New members" style={{ width: "100%" }}>
      <BarChart
        label="New members per day; today highlighted"
        data={daily}
        x="day"
        series={[{ key: "joins", label: "Joins" }]}
        valueLabels
        highlight={(_, i) => i === daily.length - 1}
        height={200}
      />
    </Card>
  );
}
