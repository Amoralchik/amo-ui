import { ChartLegend } from "amo-ui";

export default function LegendDemo() {
  return (
    <ChartLegend
      items={[
        { label: "Messages", color: "var(--amo-chart-1)", kind: "line" },
        { label: "Messages, last week", color: "var(--amo-chart-1)", kind: "line", dashed: true },
        { label: "Voice", color: "var(--amo-chart-2)" },
      ]}
    />
  );
}
