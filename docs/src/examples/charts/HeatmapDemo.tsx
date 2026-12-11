import { Card, Heatmap } from "amo-ui";
import { HOURS, WEEKDAYS, heat } from "../../chart-data";

export default function HeatmapDemo() {
  return (
    <Card title="When the server is busy" style={{ width: "100%" }}>
      <Heatmap label="Messages by weekday and hour" rows={WEEKDAYS} columns={HOURS} values={heat} columnLabelEvery={3} />
    </Card>
  );
}
