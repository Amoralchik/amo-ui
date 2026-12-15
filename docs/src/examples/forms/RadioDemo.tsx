import { Fieldset, Radio } from "amo-ui";

export default function RadioDemo() {
  return (
    <Fieldset legend="Keep messages for">
      <Radio name="retention" value="30" label="30 days" defaultChecked />
      <Radio name="retention" value="90" label="90 days" />
      <Radio name="retention" value="all" label="Forever" />
      <Radio name="retention" value="none" label="Off-grid only" disabled />
    </Fieldset>
  );
}
