import { AutoGrid, Button, Checkbox, Cluster, Field, IconButton, Input, Pagination, Panel, Select, Stack, Switch, Table, Theme } from "amo-ui";

const NODES = [
  { name: "trs-933", load: "41%" },
  { name: "xrt-2307", load: "88%" },
  { name: "obs-2026", load: "12%" },
];

export default function DensityModes() {
  return (
    <AutoGrid min={400} gap={6}>
      {(["comfortable", "compact"] as const).map((density) => (
        <Theme key={density} density={density}>
          <Panel title={density}>
            <Stack gap={4}>
              <Field label="Node name"><Input defaultValue="trs-933" /></Field>
              <Field label="Region"><Select options={["Local", "Remote"]} /></Field>
              <Cluster gap={4}><Checkbox label="Encrypt" defaultChecked /><Switch label="Auto restart" defaultChecked /></Cluster>
              <Table rows={NODES} columns={[{ key: "name", header: "Node" }, { key: "load", header: "Load", align: "end" }]} />
              <Pagination aria-label={`Nodes, ${density}`} page={2} count={4} onPageChange={() => {}} />
              <Cluster gap={2}>
                <Button size="xs">xs</Button>
                <Button size="sm">sm</Button>
                <Button>md</Button>
                <Button size="lg">lg</Button>
                <IconButton label="Restart" icon="↻" />
                <IconButton label="Dismiss" icon="✕" size="xs" />
              </Cluster>
            </Stack>
          </Panel>
        </Theme>
      ))}
    </AutoGrid>
  );
}
