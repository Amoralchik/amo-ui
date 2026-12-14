import { Grid, GridSpan, Panel } from "amo-ui";

export default function GridDemo() {
  return (
    <Grid gap={4} style={{ width: "100%" }}>
      <GridSpan span={8}><Panel title="8 columns">The main part.</Panel></GridSpan>
      <GridSpan span={4}><Panel title="4 columns">Beside it.</Panel></GridSpan>
      <GridSpan full><Panel title="full">All twelve.</Panel></GridSpan>
    </Grid>
  );
}
