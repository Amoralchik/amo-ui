import { useState } from "react";
import { Button, Field, Input, InputAddon, InputGroup } from "amo-ui";

export default function Fields() {
  const [node, setNode] = useState("XRT 2307");
  const error = /\s/.test(node) ? `Spaces aren't allowed. Use ${node.replace(/\s+/g, "-")}.` : undefined;
  return (
    <>
      <Field label="Call sign" note="Required" hint="3–12 characters, A–Z, 0–9, dash." required>
        <Input placeholder="TRS-933" />
      </Field>
      <Field label="Node ID" error={error}>
        <Input value={node} onChange={(e) => setNode(e.target.value)} />
      </Field>
      <Field label="Kernel" hint="Read-only.">
        <Input mono value="ARC-10.8842-generic" readOnly />
      </Field>
      <Field label="Uplink">
        <Input placeholder="Severed" disabled />
      </Field>
      <Field label="Webhook">
        <InputGroup>
          <InputAddon>https://</InputAddon>
          <Input placeholder="rem.amochi.dev/hook" />
        </InputGroup>
      </Field>
      <Field label="Command">
        <InputGroup>
          <InputAddon>$</InputAddon>
          <Input mono defaultValue="/stats server" />
          <Button variant="accent">Run</Button>
        </InputGroup>
      </Field>
    </>
  );
}
