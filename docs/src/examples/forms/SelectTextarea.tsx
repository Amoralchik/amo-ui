import { useState } from "react";
import { Field, Select, Textarea } from "amo-ui";

export default function SelectTextarea() {
  const [text, setText] = useState("");
  return (
    <>
      <Field label="Architecture">
        <Select options={["x64_pure", "arm64", "riscv64"]} />
      </Field>
      <Field label="Access ring">
        <Select disabled options={[{ value: "0", label: "Ring_0 — granted" }]} />
      </Field>
      <Field label="Transmission" note={`${text.length} / 280`} style={{ gridColumn: "1 / -1" }}>
        <Textarea
          maxLength={280}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="The perimeter is the defining feature of the off-grid…"
        />
      </Field>
    </>
  );
}
