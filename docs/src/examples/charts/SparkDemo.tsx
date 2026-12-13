import { AutoGrid, Sparkline, Stat } from "amo-ui";
import { daily } from "../../chart-data";

const days = daily.map((d) => d.day);

export default function SparkDemo() {
  return (
    <div style={{ display: "grid", gap: 20, width: "100%" }}>
      <AutoGrid min={200} ruled>
        <Stat label="Messages" value="17,420" delta="+8% vs last week" trend="up" spark={daily.map((d) => d.messages)} sparkLabel="Messages, last 14 days, rising" sparkNames={days} />
        <Stat label="Voice minutes" value="8,960" delta="−3% vs last week" trend="down" spark={daily.map((d) => d.voice)} sparkLabel="Voice minutes, last 14 days, flat" sparkNames={days} sparkFormat={(v) => `${v} min`} />
        <Stat label="New members" value="196" delta="same as last week" spark={daily.map((d) => d.joins)} sparkLabel="New members, last 14 days" sparkNames={days} />
      </AutoGrid>
      <p style={{ margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
        Joins this fortnight
        <Sparkline values={daily.map((d) => d.joins)} style={{ width: 120 }} height={20} area color="var(--amo-chart-1)" label="Joins, last 14 days" names={days} />
      </p>
    </div>
  );
}
