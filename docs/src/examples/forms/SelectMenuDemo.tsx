import { useState } from "react";
import { Field, SelectMenu } from "amo-ui";

export default function SelectMenuDemo() {
  const [range, setRange] = useState("30d");
  return (
    <Field label="Range" style={{ width: "100%", maxWidth: 420 }}>
      <SelectMenu
        value={range}
        onValueChange={setRange}
        options={[
          { value: "24h", label: "Last 24 hours", description: "Hourly buckets" },
          { value: "7d", label: "Last 7 days", description: "Daily buckets" },
          { value: "30d", label: "Last 30 days", description: "Daily buckets" },
          { value: "all", label: "All time", description: "Weekly buckets", disabled: true },
        ]}
      />
    </Field>
  );
}
