import { Button, Field, Input, InputAddon, InputGroup } from "amo-ui";

export default function InputGroupDemo() {
  return (
    <>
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
