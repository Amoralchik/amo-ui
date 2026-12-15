import { Field, Input } from "amo-ui";

export default function InputDemo() {
  return (
    <>
      <Field label="Name"><Input placeholder="Night shift" /></Field>
      <Field label="Kernel" hint="Monospace, read-only."><Input mono value="ARC-10.8842-generic" readOnly /></Field>
      <Field label="Uplink"><Input placeholder="Severed" disabled /></Field>
      <Field label="Search" hint='size="sm"'><Input type="search" size="sm" placeholder="Find a member" /></Field>
    </>
  );
}
