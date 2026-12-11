import {
  AutoGrid, Barcode, Button, Grid, GridSpan, Meta, Panel, Split, Stack, Stat, Status, Terminal, Text,
} from "amo-ui";

/** A Rem-style "your server" view built only from library parts. */
export default function Dashboard() {
  return (
    <Stack gap={4} style={{ width: "100%" }}>
      <Split align="end">
        <Stack gap={2}>
          <Text variant="index">Server / 4kchat</Text>
          <Text variant="h2" as="h3">Activity</Text>
        </Stack>
        <Status tone="accent" live>Live</Status>
      </Split>
      <Panel title="Last 7 days" meta={<Meta sep="slash" items={["Dec 04", "Dec 11"]} />} flush>
        <AutoGrid ruled min={150}>
          <Stat label="Messages" value="9,412" delta="+18%" trend="up" />
          <Stat label="Active members" value="63" delta="+4" trend="up" />
          <Stat label="Voice" value="41" unit="h" delta="−2h" trend="down" />
          <Stat label="AI replies" value="312" />
        </AutoGrid>
      </Panel>
      <Grid cols={12} gap={4}>
        <GridSpan span={7}>
          <Terminal title="Recent commands" lines={["$ /stats server", "Top channel   #general (4,102)", "$ /ask what did I miss?", "3 threads · 2 mentions · 1 reminder"]} />
        </GridSpan>
        <GridSpan span={5}>
          <Panel title="Weekly digest" head="accent" footer={<Barcode value="DIGEST-W50" height={24} width={140} />}>
            <Stack gap={4}>
              <Text>Sent every Monday at 09:00 to members who opted in.</Text>
              <Button variant="ink" size="sm" arrow>Preview digest</Button>
            </Stack>
          </Panel>
        </GridSpan>
      </Grid>
    </Stack>
  );
}
