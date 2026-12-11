import { AutoGrid, Card } from "amo-ui";

export default function CardLarge() {
  return (
    <AutoGrid min={340} gap={4} style={{ width: "100%" }}>
      <Card size="lg" index="Email" title="hello@example.com" href="#/containers/card" corner="→" />
      <Card size="lg" index="Source" title="github.com/you" href="https://github.com" target="_blank" corner />
    </AutoGrid>
  );
}
