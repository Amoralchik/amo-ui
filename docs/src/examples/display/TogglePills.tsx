import { ToggleGroup } from "amo-ui";

const SERIES = ["Messages", "Voice", "Joins", "Leaves", "Reactions", "Commands"].map((label) => ({ value: label.toLowerCase(), label }));

export default function TogglePills() {
  return <ToggleGroup type="multiple" variant="pills" max={3} label="Lines in the chart" defaultValue={["messages", "voice"]} items={SERIES} />;
}
