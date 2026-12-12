import { Grid, Ground, Panel, Text } from "amo-ui";

// `contained` keeps these inside their boxes. On a page, <Ground /> alone fills the window.
const box = { position: "relative", isolation: "isolate", padding: 32, border: "1px solid var(--amo-line)" } as const;

export default function Grounds() {
  return (
    <Grid cols={3} colsSm={1} gap={4} style={{ width: "100%" }}>
      {(["topo", "dots", "grid"] as const).map((pattern) => (
        <div key={pattern} style={box}>
          <Ground contained pattern={pattern} />
          <Panel title={pattern}>
            <Text tone="ink-2">Panels are opaque, so the ground only shows between them.</Text>
          </Panel>
        </div>
      ))}
    </Grid>
  );
}
