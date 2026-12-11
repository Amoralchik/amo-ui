import { useState, type FormEvent } from "react";
import { Button, Checkbox, Cluster, Field, Grid, Input, Select, Split, Stack, Surface, Switch, Tag, Text } from "amo-ui";

export default function DeployForm() {
  const [name, setName] = useState("");
  const [ack, setAck] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };
  return (
    <Surface as="form" rule="strong" onSubmit={submit} onReset={() => { setName(""); setAck(false); setSent(false); }}
      style={{ maxWidth: 560, padding: 28 }}>
      <Stack gap={5}>
        <Split>
          <Text variant="index">Form / OFF-GRID-NODE</Text>
          <Tag tone="accent">XRT-2307</Tag>
        </Split>
        <Text variant="h3" as="h3">Deploy a node</Text>
        <Grid cols={2} gap={4}>
          <Field label="Name" error={sent && !name ? "Name the node first." : undefined}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="core-offline" />
          </Field>
          <Field label="Region">
            <Select options={["Local", "Remote"]} />
          </Field>
        </Grid>
        <Switch label="Encrypt at the hardware level" defaultChecked />
        <Checkbox label="I understand this node has no uplink." checked={ack} onChange={(e) => setAck(e.target.checked)} />
        <Cluster>
          <Button type="submit" variant="accent" arrow disabled={!ack}>Deploy</Button>
          <Button type="reset" variant="ghost">Reset</Button>
        </Cluster>
        {sent && name && <Text variant="label" prompt>Status: node {name} deployed</Text>}
      </Stack>
    </Surface>
  );
}
