import { Sparkline } from "amo-ui";
import { daily } from "../../chart-data";

export default function SparklineDemo() {
  return (
    <p style={{ margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
      Joins this fortnight
      <Sparkline
        values={daily.map((d) => d.joins)}
        names={daily.map((d) => d.day)}
        label="Joins, last 14 days"
        area
        height={24}
        style={{ width: 140 }}
      />
    </p>
  );
}
