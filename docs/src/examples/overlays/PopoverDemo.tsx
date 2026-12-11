import { useState } from "react";
import { Button, Checkbox, Fieldset, Popover, Stack } from "amo-ui";

export default function PopoverDemo() {
  const [kinds, setKinds] = useState({ messages: true, voice: true, reactions: false });
  const toggle = (k: keyof typeof kinds) => setKinds((s) => ({ ...s, [k]: !s[k] }));
  return (
    <Popover title="Filters" trigger={<Button arrow={false}>Filters · {Object.values(kinds).filter(Boolean).length}</Button>}>
      <Stack gap={4}>
        <Fieldset legend="Activity">
          <Checkbox label="Messages" checked={kinds.messages} onChange={() => toggle("messages")} />
          <Checkbox label="Voice" checked={kinds.voice} onChange={() => toggle("voice")} />
          <Checkbox label="Reactions" checked={kinds.reactions} onChange={() => toggle("reactions")} />
        </Fieldset>
        <Button size="sm" variant="ink" onClick={() => setKinds({ messages: true, voice: true, reactions: true })}>Select all</Button>
      </Stack>
    </Popover>
  );
}
