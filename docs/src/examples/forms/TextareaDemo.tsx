import { useState } from "react";
import { Field, Textarea } from "amo-ui";

export default function TextareaDemo() {
  const [text, setText] = useState("");
  return (
    <Field label="Transmission" note={`${text.length} / 280`}>
      <Textarea rows={4} maxLength={280} value={text} onChange={(e) => setText(e.target.value)} placeholder="What happened?" />
    </Field>
  );
}
