import { AutoGrid, Card } from "amo-ui";

export default function RuleGridStrong() {
  return (
    <AutoGrid ruled="strong" min={220} style={{ width: "100%" }}>
      <Card index="01" title="Theater mode" text="Fills the tab, keeps the browser." />
      <Card index="02" title="One key" text="F to enter, Esc to leave." tone="accent" />
      <Card index="03" title="No tracking" text="Nothing leaves the page." />
    </AutoGrid>
  );
}
