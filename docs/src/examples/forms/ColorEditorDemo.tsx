import { useState } from "react";
import { ColorEditor } from "amo-ui";

export default function ColorEditorDemo() {
  const [color, setColor] = useState("#c8ec2c");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
      <ColorEditor aria-label="Banner color" value={color} onChange={setColor} />
      <div style={{ flex: "1 1 200px", minHeight: 120, background: color }} />
    </div>
  );
}
