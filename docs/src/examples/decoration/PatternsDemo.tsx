import { AutoGrid, Checker, Dots, GridPaper, Hatch, Stripes } from "amo-ui";

const box = { height: 120 };

export default function PatternsDemo() {
  return (
    <AutoGrid min={160} gap={4} style={{ width: "100%" }}>
      <Checker style={box} />
      <Stripes style={box} />
      <Stripes color="var(--amo-accent)" style={box} />
      <Hatch style={box} />
      <Dots style={box} />
      <GridPaper style={box} />
    </AutoGrid>
  );
}
