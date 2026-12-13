import { Card, Heatmap } from "amo-ui";
import { HOURS, WEEKDAYS, heat } from "../../chart-data";

export default function HeatmapAccentDemo() {
  return (
    <Card title="Weekly rhythm" style={{ width: "100%" }}>
      <Heatmap
        label="Messages by weekday and hour, with totals"
        summary="Weekend evenings are the busiest, around 20:00."
        rows={WEEKDAYS}
        columns={HOURS}
        values={heat}
        columnLabelEvery={3}
        ramp="accent"
        rowTotal={{ label: "Total", value: (hours) => hours.reduce((sum, n) => sum + n, 0) }}
      />
    </Card>
  );
}
