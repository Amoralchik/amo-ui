import { Card, ComboChart } from "amo-ui";
import { growth } from "../../chart-data";

export default function ComboDemo() {
  return (
    <Card title="Members" style={{ width: "100%" }}>
      <ComboChart
        label="Total members, with joins and leaves per day"
        data={growth}
        x="day"
        series={[
          { key: "joins", label: "Joins", color: 1 },
          { key: "leaves", label: "Leaves", color: 2 },
          { key: "total", label: "Total", type: "line", axis: "end", color: "var(--amo-chart-ink)" },
        ]}
        axes={{ start: { label: "Per day" }, end: { label: "Total members", zero: false } }}
        stacked
        height={260}
        showTable
      />
    </Card>
  );
}
