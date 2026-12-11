import { BarChart, Card } from "amo-ui";
import { weekly } from "../../chart-data";

export default function StackedDemo() {
  return (
    <Card title="Activity mix by week" style={{ width: "100%" }}>
      <BarChart
        label="Weekly activity by kind"
        data={weekly}
        x="week"
        stacked
        series={[{ key: "text", label: "Text" }, { key: "voice", label: "Voice" }, { key: "stage", label: "Stage" }]}
        height={240}
      />
    </Card>
  );
}
