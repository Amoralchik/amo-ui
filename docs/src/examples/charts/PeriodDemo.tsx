import { Card, LineChart, alignPeriods } from "amo-ui";
import { daily } from "../../chart-data";

export default function PeriodDemo() {
  return (
    <Card title="Messages, week over week" style={{ width: "100%" }}>
      <LineChart
        label="Messages per day, this week and last week"
        summary="Behind last week until Dec 12, ahead since."
        data={alignPeriods(daily.slice(7), daily.slice(0, 7))}
        x="day"
        series={[
          { key: "messages", label: "This week", color: "accent" },
          { key: "previous_messages", label: "Last week", x: "previous_day", color: "var(--amo-chart-ink)", dashed: true },
        ]}
        showTable
      />
    </Card>
  );
}
