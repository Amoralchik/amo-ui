import { AutoGrid, Card } from "amo-ui";

export default function AutoGridDemo() {
  return (
    <AutoGrid min={200} gap={4} style={{ width: "100%" }}>
      <Card index="ENTRY 001" title="Rem" text="As many columns as fit." />
      <Card index="ENTRY 002" title="New Tab" text="None narrower than min." />
      <Card index="ENTRY 003" title="Dutch Lab" text="The rest wraps." />
    </AutoGrid>
  );
}
