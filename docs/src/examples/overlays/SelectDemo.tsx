import { useState } from "react";
import { Combobox, Field, SelectMenu, Stack } from "amo-ui";

const CHANNELS = ["general", "announcements", "dev-log", "music", "off-topic", "screenshots", "support", "voice-chat"]
  .map((c) => ({ value: c, label: `#${c}`, textValue: c }));

export default function SelectDemo() {
  const [range, setRange] = useState("30d");
  const [channel, setChannel] = useState<string>();
  return (
    <Stack gap={5} style={{ width: "100%", maxWidth: 420 }}>
      <Field label="Range" hint="SelectMenu: rich options, keyboard like a native select">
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
      <Field label="Channel" hint="Combobox: type to filter, Enter to pick">
        <Combobox options={CHANNELS} value={channel} onValueChange={setChannel} placeholder="Find a channel" />
      </Field>
    </Stack>
  );
}
