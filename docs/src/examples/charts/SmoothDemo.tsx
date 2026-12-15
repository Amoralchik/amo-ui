import { Card, LineChart } from "amo-ui";
import { activity, tracks } from "../../chart-data";

export default function SmoothDemo() {
  return (
    <Card title="Activity, smoothed" style={{ width: "100%" }}>
      <LineChart
        label="Activity per day by kind, smoothed"
        data={activity}
        x="day"
        series={tracks}
        curve="smooth"
        area="gradient"
        toggleable
        defaultVisible={["messages", "voice"]}
        height={240}
      />
    </Card>
  );
}
