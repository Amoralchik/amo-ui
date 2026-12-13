import { Card, LineChart } from "amo-ui";
import { activity, tracks } from "../../chart-data";

export default function ToggleDemo() {
  return (
    <Card title="Activity" style={{ width: "100%" }}>
      <LineChart
        label="Activity per day by kind"
        data={activity}
        x="day"
        series={tracks}
        toggleable
        defaultVisible={["messages", "voice"]}
        storageKey="docs-chart-tracks"
        height={240}
      />
    </Card>
  );
}
