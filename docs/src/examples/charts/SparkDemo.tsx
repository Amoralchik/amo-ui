import { AutoGrid, Sparkline, Stat } from "amo-ui";
import { daily } from "../../chart-data";

export default function SparkDemo() {
  return (
    <div style={{ display: "grid", gap: 20, width: "100%" }}>
      <AutoGrid min={200} ruled>
        <Stat label="Messages" value="17,420" delta="+8% vs last week" trend="up" spark={daily.map((d) => d.messages)} sparkLabel="Last 14 days, rising" />
        <Stat label="Voice minutes" value="8,960" delta="−3% vs last week" trend="down" spark={daily.map((d) => d.voice)} sparkLabel="Last 14 days, flat" />
        <Stat label="New members" value="196" delta="same as last week" spark={daily.map((d) => d.joins)} sparkLabel="Last 14 days" />
      </AutoGrid>
      <p style={{ margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
        Joins this fortnight
        <Sparkline values={daily.map((d) => d.joins)} style={{ width: 120 }} height={20} area color="var(--amo-chart-1)" label="Joins, last 14 days" />
      </p>
    </div>
  );
}
