import { Field, Select } from "amo-ui";

export default function SelectNative() {
  return (
    <>
      <Field label="Architecture">
        <Select options={["x64_pure", "arm64", "riscv64"]} />
      </Field>
      <Field label="Access ring">
        <Select disabled options={[{ value: "0", label: "Ring_0 — granted" }]} />
      </Field>
    </>
  );
}
