import { useState } from "react";
import { Field, Range } from "amo-ui";

export default function Ranges() {
  const [band, setBand] = useState(450);
  return (
    <>
      <Field label="Bandwidth" note={`${band} TB/s`}>
        <Range min={0} max={1000} value={band} onChange={(e) => setBand(+e.target.value)} />
      </Field>
      <Field label="Latency floor">
        <Range min={0} max={100} defaultValue={20} disabled />
      </Field>
    </>
  );
}
