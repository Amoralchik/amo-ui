import { useState } from "react";
import { Menubar, Meta } from "amo-ui";

export default function MenubarDemo() {
  const [last, setLast] = useState("nothing yet");
  const [grid, setGrid] = useState(true);
  const [density, setDensity] = useState("comfortable");
  const act = (label: string) => ({ label, onSelect: () => setLast(label) });
  return (
    <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
      <Menubar
        menus={[
          { label: "File", items: [
            { ...act("New report"), shortcut: "Ctrl N" },
            { ...act("Export CSV"), shortcut: "Ctrl E" },
            { type: "separator" },
            { ...act("Print"), disabled: true },
          ] },
          { label: "Edit", items: [
            { ...act("Undo"), shortcut: "Ctrl Z" },
            { ...act("Redo"), shortcut: "Ctrl Y" },
            { type: "separator" },
            { ...act("Clear filters"), tone: "danger" },
          ] },
          { label: "View", items: [
            { type: "checkbox", label: "Show grid", checked: grid, onCheckedChange: setGrid },
            { type: "separator" },
            { type: "label", label: "Density" },
            { type: "radio", label: "Comfortable", checked: density === "comfortable", onSelect: () => setDensity("comfortable") },
            { type: "radio", label: "Compact", checked: density === "compact", onSelect: () => setDensity("compact") },
          ] },
        ]}
      />
      <Meta items={[`last: ${last}`, `grid: ${grid ? "on" : "off"}`, `density: ${density}`]} />
    </div>
  );
}
