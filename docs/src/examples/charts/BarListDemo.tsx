import { BarList, Card } from "amo-ui";
import { channels } from "../../chart-data";

export default function BarListDemo() {
  const total = channels.reduce((s, c) => s + c.value, 0);
  return (
    <Card title="Top channels" style={{ width: "100%" }}>
      <BarList
        highlight={0}
        items={channels.map((c) => ({
          label: c.label,
          href: "#/components/bar-list",
          value: c.value,
          hint: `${c.value.toLocaleString("en-US")} · ${Math.round((c.value / total) * 100)}%`,
        }))}
      />
    </Card>
  );
}
