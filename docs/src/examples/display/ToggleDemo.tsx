import { useState } from "react";
import { Meta, Toggle, ToggleGroup } from "amo-ui";

const SERIES = ["Messages", "Voice", "Joins", "Leaves", "Reactions", "Commands"].map((label) => ({ value: label.toLowerCase(), label }));

export default function ToggleDemo() {
  const [range, setRange] = useState("7d");
  const [kinds, setKinds] = useState<string[]>(["text", "voice"]);
  return (
    <div style={{ display: "grid", gap: 18, justifyItems: "start" }}>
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
      <ToggleGroup type="multiple" variant="pills" max={3} label="Lines in the chart" defaultValue={["messages", "voice"]} items={SERIES} />
      <div style={{ display: "flex", gap: 8 }}>
        <Toggle defaultPressed aria-label="Bold"><b>B</b></Toggle>
        <Toggle aria-label="Italic"><i>I</i></Toggle>
        <Toggle size="sm">Compact rows</Toggle>
      </div>
    </div>
  );
}
