import { useState } from "react";
import { Meta, Toggle, ToggleGroup } from "amo-ui";

export default function ToggleDemo() {
  const [range, setRange] = useState<string | null>("7d");
  const [kinds, setKinds] = useState<string[]>(["text", "voice"]);
  return (
    <div style={{ display: "grid", gap: 18, justifyItems: "start" }}>
      <ToggleGroup
        type="single"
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
      <Meta items={[`range: ${range ?? "none"}`, `kinds: ${kinds.join(", ") || "none"}`]} />
      <div style={{ display: "flex", gap: 8 }}>
        <Toggle defaultPressed aria-label="Bold"><b>B</b></Toggle>
        <Toggle aria-label="Italic"><i>I</i></Toggle>
        <Toggle size="sm">Compact rows</Toggle>
      </div>
    </div>
  );
}
