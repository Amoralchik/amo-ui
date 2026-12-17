import { Card, ComboChart, formatValue } from "amo-ui";
import { growth } from "../../chart-data";

const days = growth.map((d) => ({ ...d, net: d.joins + d.leaves }));

export default function OneScaleDemo() {
  return (
    <Card title="Joins and leaves" style={{ width: "100%" }}>
      <ComboChart
        label="Joins and leaves per day, with the net change"
        data={days}
        x="day"
        series={[
          { key: "joins", label: "Joins" },
          { key: "leaves", label: "Leaves", format: (v) => `${-v} left` },
          { key: "net", label: "Net", type: "line", color: "var(--amo-chart-ink)", dashed: true },
        ]}
        axes={{ start: { label: "Members per day", integer: true } }}
        xTitle={(day) => `${day}, 2026`}
        tooltipRows={(row) => [{ label: "Members", value: formatValue(Number(row.total), 0) }]}
        stacked
        height={240}
      />
    </Card>
  );
}
