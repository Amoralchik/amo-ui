import { useState } from "react";
import { Tabs, Text } from "amo-ui";

type Range = "24h" | "7d" | "30d";

export default function TabsBoxed() {
  const [range, setRange] = useState<Range>("7d");
  return (
    <Tabs<Range>
      variant="boxed"
      label="Range"
      value={range}
      onChange={setRange}
      items={(["24h", "7d", "30d"] as const).map((v) => ({
        value: v,
        label: v,
        content: <Text variant="label">Showing: {v}</Text>,
      }))}
    />
  );
}
