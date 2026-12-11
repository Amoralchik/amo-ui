import { Card, Histogram } from "amo-ui";
import { hours } from "../../chart-data";

export default function HistogramDemo() {
  return (
    <Card title="Messages by hour" style={{ width: "100%" }}>
      <Histogram label="Messages by hour of day, server time" bins={hours} valueLabel="Messages" height={180} />
    </Card>
  );
}
