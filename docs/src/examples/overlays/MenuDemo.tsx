import { useState } from "react";
import { Button, DropdownMenu, IconButton, Kbd, useToast } from "amo-ui";

export default function MenuDemo() {
  const { toast } = useToast();
  const [cols, setCols] = useState({ level: true, streak: true, joined: false });
  const [sort, setSort] = useState<"messages" | "voice">("messages");
  return (
    <>
      <DropdownMenu
        trigger={<Button>Server ▾</Button>}
        items={[
          { type: "label", label: "Rem / #general" },
          { label: "Open dashboard", shortcut: <Kbd>G D</Kbd>, onSelect: () => toast({ title: "Dashboard" }) },
          { label: "Copy server ID", shortcut: "⌘C", onSelect: () => toast({ title: "Copied" }) },
          { label: "Export CSV", onSelect: () => toast({ title: "Export started" }) },
          { label: "Settings", href: "#/components/dropdown-menu" },
          { type: "separator" },
          { label: "Pause tracking", disabled: true },
          { label: "Remove bot", tone: "danger", onSelect: () => toast({ title: "Removed", tone: "fault" }) },
        ]}
      />
      <DropdownMenu
        trigger={<IconButton label="Table options" icon="⋯" />}
        align="end"
        items={[
          { type: "label", label: "Columns" },
          { type: "checkbox", label: "Level", checked: cols.level, onCheckedChange: (c) => setCols((s) => ({ ...s, level: c })) },
          { type: "checkbox", label: "Day streak", checked: cols.streak, onCheckedChange: (c) => setCols((s) => ({ ...s, streak: c })) },
          { type: "checkbox", label: "Joined", checked: cols.joined, onCheckedChange: (c) => setCols((s) => ({ ...s, joined: c })) },
          { type: "separator" },
          { type: "label", label: "Sort by" },
          { type: "radio", label: "Messages", checked: sort === "messages", onSelect: () => setSort("messages") },
          { type: "radio", label: "Voice time", checked: sort === "voice", onSelect: () => setSort("voice") },
        ]}
      />
    </>
  );
}
