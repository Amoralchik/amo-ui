import { Grid, Ground, Hl, PageHeader, Panel, SectionTitle, Stack, Surface, Text, Theme } from "amo-ui";

function Marks({ name }: { name: string }) {
  return (
    <Surface style={{ position: "relative", isolation: "isolate", padding: 24 }}>
      <Ground contained />
      <PageHeader variant="display" level={2} eyebrow={name} title={<>Server <Hl variant="slab">pulse</Hl></>} style={{ ["--title-size" as string]: "40px" }} />
      <Stack gap={5}>
        <SectionTitle level={3} title="Voice" count={12} />
        <Panel frame="brackets" title="Lobby" meta="3 / 10">
          <Text>Now playing: Night drive.</Text>
        </Panel>
      </Stack>
    </Surface>
  );
}

export default function Everywhere() {
  return (
    <Grid cols={2} colsSm={1} gap={4} style={{ width: "100%" }}>
      <Theme theme="light"><Marks name="Light" /></Theme>
      <Theme theme="dark"><Marks name="Dark" /></Theme>
      <Theme accent="#ff2f8e"><Marks name="Custom accent" /></Theme>
      <div dir="rtl"><Marks name="Right to left" /></div>
    </Grid>
  );
}
