import { Card, LineChart, durationTicks, formatDuration } from "amo-ui";
import { voiceTime } from "../../chart-data";

export default function DurationDemo() {
  return (
    <Card title="Time in voice" style={{ width: "100%" }}>
      <LineChart
        label="Time in voice per day, last 14 days"
        data={voiceTime}
        x="day"
        series={[{ key: "minutes", label: "Voice", color: "accent" }]}
        yTicks={(max) => durationTicks(max, "min")}
        yFormat={(minutes) => formatDuration(minutes, "min")}
        area
        average
      />
    </Card>
  );
}
