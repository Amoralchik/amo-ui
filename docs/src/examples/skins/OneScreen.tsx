import {
  Alert, AutoGrid, Button, Checkbox, Cluster, Field, Grid, GridSpan, Input, Meta, PageHeader, Panel, Stack, Stat, Surface, Table, Theme,
} from "amo-ui";

const CHANNELS = [
  { name: "#general", messages: 4102 },
  { name: "#releases", messages: 1380 },
  { name: "#off-topic", messages: 911 },
];

/** The same markup twice. Only the skin differs. */
export default function OneScreen() {
  return (
    <Stack gap={8}>
      {["editorial", "workspace"].map((skin) => (
        <Theme key={skin} skin={skin}>
          <Surface rule style={{ padding: 24 }}>
            <Stack gap={5}>
              <PageHeader
                level={2}
                eyebrow={<Meta sep="slash" items={["Skin", skin]} />}
                title="Activity"
                description="What your server did in the last seven days."
                actions={<><Button size="sm">Export</Button><Button size="sm" variant="accent">New report</Button></>}
              />
              <AutoGrid ruled min={150}>
                <Stat label="Messages" value="9,412" delta="+18%" trend="up" />
                <Stat label="Active members" value="63" delta="+4" trend="up" />
                <Stat label="AI replies" value="312" />
              </AutoGrid>
              <Grid cols={12} gap={5}>
                <GridSpan span={7}>
                  <Table
                    rows={CHANNELS}
                    rowKey={(row) => row.name}
                    columns={[
                      { key: "name", header: "Channel" },
                      { key: "messages", header: "Messages", align: "end", render: (row) => row.messages.toLocaleString("en-US") },
                    ]}
                  />
                </GridSpan>
                <GridSpan span={5}>
                  <Panel title="Weekly digest">
                    <Stack gap={4}>
                      <Field label="Send to"><Input size="sm" defaultValue="#reports" /></Field>
                      <Checkbox label="Include charts" defaultChecked />
                      <Cluster gap={2}><Button size="sm" variant="ink">Save</Button><Button size="sm" variant="ghost">Cancel</Button></Cluster>
                    </Stack>
                  </Panel>
                </GridSpan>
              </Grid>
              <Alert tone="warn" title="Token expires in 3 days">Renew it, or the digest stops on Monday.</Alert>
            </Stack>
          </Surface>
        </Theme>
      ))}
    </Stack>
  );
}
