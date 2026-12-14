import { useState } from "react";
import { Meta, Stack, ToggleGroup } from "amo-ui";

export default function ToggleGroupDemo() {
  const [range, setRange] = useState("7d");
  const [kinds, setKinds] = useState<string[]>(["text", "voice"]);
  return (
    <Stack gap={4}>
      <ToggleGroup
        type="single"
        required
        label="Range"
        value={range}
        onValueChange={setRange}
        items={[{ value: "24h", label: "24h" }, { value: "7d", label: "7d" }, { value: "30d", label: "30d" }, { value: "all", label: "All" }]}
      />
      <ToggleGroup
        type="multiple"
        label="Activity kinds"
        size="sm"
        value={kinds}
        onValueChange={setKinds}
        items={[{ value: "text", label: "Text" }, { value: "voice", label: "Voice" }, { value: "stage", label: "Stage", disabled: true }]}
      />
      <Meta items={[`range: ${range}`, `kinds: ${kinds.join(", ") || "none"}`]} />
    </Stack>
  );
}
