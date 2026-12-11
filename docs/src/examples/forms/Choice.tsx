import { Checkbox, Fieldset, Radio } from "amo-ui";

export default function Choice() {
  return (
    <>
      <Fieldset legend="Modules">
        <Checkbox label="Server statistics" defaultChecked />
        <Checkbox label="AI chat" defaultChecked />
        <Checkbox label="Reminders (partial)" indeterminate />
        <Checkbox label="Daily digest" />
        <Checkbox label="Voice tracking (soon)" disabled />
      </Fieldset>
      <Fieldset legend="Retention">
        <Radio name="retention" label="30 days" defaultChecked />
        <Radio name="retention" label="90 days" />
        <Radio name="retention" label="Forever" />
        <Radio name="retention" label="Off-grid only" disabled />
      </Fieldset>
    </>
  );
}
