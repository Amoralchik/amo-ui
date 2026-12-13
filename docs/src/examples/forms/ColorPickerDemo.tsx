import { useState } from "react";
import { ColorPicker, Field, Swatch } from "amo-ui";

export default function ColorPickerDemo() {
  const [color, setColor] = useState<string | null>("#7d97ff");
  const [saved, setSaved] = useState(color);
  return (
    <div style={{ display: "grid", gap: 16, width: "min(100%, 320px)", justifyItems: "start" }}>
      <Field label="Role color" hint="Members see it next to their name." style={{ width: "100%" }}>
        <ColorPicker name="color" value={color} onChange={setColor} onChangeEnd={setSaved} clearable placeholder="No color" />
      </Field>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>{color && <Swatch color={color} />} Moderator</span>
      <code>saved: {saved ?? "none"}</code>
    </div>
  );
}
