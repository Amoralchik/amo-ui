import { useState } from "react";
import { Button, CommandPalette, Text, type Command } from "amo-ui";

export default function PaletteDemo() {
  // On a real site use: const [open, setOpen] = useCommandPalette(); // Ctrl+K / ⌘K
  // (This docs site already binds Ctrl+K to its own palette.)
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("nothing yet");
  const go = (label: string) => () => setLast(label);
  const commands: Command[] = [
    { id: "home", group: "Pages", label: "Foundations", icon: "00", hint: "Page", onSelect: () => (location.hash = "#/") },
    { id: "forms", group: "Pages", label: "Forms", icon: "02", hint: "Page", onSelect: () => (location.hash = "#/components/field") },
    { id: "cont", group: "Pages", label: "Containers", icon: "03", hint: "Page", onSelect: () => (location.hash = "#/components/card") },
    { id: "theme", group: "Actions", label: "Toggle theme", icon: "◐", keywords: ["dark", "light"], shortcut: ["T"], onSelect: go("Toggle theme") },
    { id: "accent", group: "Actions", label: "Cycle accent", icon: "■", keywords: ["color", "acid", "signal", "cobalt"], onSelect: go("Cycle accent") },
    { id: "copy", group: "Actions", label: "Copy install command", icon: "⧉", keywords: ["npm"], onSelect: go("Copy install command") },
    { id: "deploy", group: "Actions", label: "Deploy node", icon: "→", disabled: true },
    { id: "rem", group: "Links", label: "Open Rem", icon: "↗", hint: "rem.amochi.dev", onSelect: go("Open Rem") },
  ];
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open demo palette</Button>
      <Text variant="label">Last run: {last}</Text>
      <CommandPalette open={open} onOpenChange={setOpen} commands={commands} />
    </>
  );
}
