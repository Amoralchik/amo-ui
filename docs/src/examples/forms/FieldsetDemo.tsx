import { Checkbox, Fieldset } from "amo-ui";

export default function FieldsetDemo() {
  return (
    <Fieldset legend="Send digests to">
      <Checkbox label="Admins" defaultChecked />
      <Checkbox label="Moderators" />
    </Fieldset>
  );
}
