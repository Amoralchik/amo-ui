import { Grid, Topo } from "amo-ui";

export default function Topos() {
  return (
    <Grid cols={3} colsSm={1} gap={4} style={{ width: "100%" }}>
      <div style={{ aspectRatio: "4 / 3", border: "1px solid var(--amo-line)" }}>
        <Topo seed="amo" />
      </div>
      <div className="amo-accent-block" style={{ aspectRatio: "4 / 3" }}>
        <Topo seed="trs-933" peaks={1} levels={22} roughness={0.9} />
      </div>
      <div className="amo-inverse" style={{ aspectRatio: "4 / 3" }}>
        <Topo seed="off-grid" peaks={5} levels={12} color="var(--amo-accent)" major={0} />
      </div>
    </Grid>
  );
}
