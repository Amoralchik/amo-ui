import { useState } from "react";
import { Combobox, Field } from "amo-ui";

const CHANNELS = ["general", "announcements", "dev-log", "music", "off-topic", "screenshots", "support", "voice-chat"]
  .map((c) => ({ value: c, label: `#${c}`, textValue: c }));

export default function ComboboxDemo() {
  const [channel, setChannel] = useState<string>();
  return (
    <Field label="Channel" hint="Type to filter, Enter to pick." style={{ width: "100%", maxWidth: 420 }}>
      <Combobox options={CHANNELS} value={channel} onValueChange={setChannel} placeholder="Find a channel" />
    </Field>
  );
}
