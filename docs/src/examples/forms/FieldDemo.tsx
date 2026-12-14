import { useState } from "react";
import { Field, Input } from "amo-ui";

export default function FieldDemo() {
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
    </>
  );
}
