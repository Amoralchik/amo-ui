import { Checkbox, Fieldset } from "amo-ui";

export default function CheckboxDemo() {
  return (
    <Fieldset legend="Modules">
      <Checkbox label="Server statistics" defaultChecked />
      <Checkbox label="Reminders (partial)" indeterminate />
      <Checkbox label="Daily digest" />
      <Checkbox label="Voice tracking (soon)" disabled />
    </Fieldset>
  );
}
