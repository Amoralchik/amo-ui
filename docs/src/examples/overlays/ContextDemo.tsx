import { ContextMenu, useToast } from "amo-ui";

export default function ContextDemo() {
  const { toast } = useToast();
  return (
    <ContextMenu
      label="Member actions"
      items={[
        { label: "View profile", onSelect: () => toast({ title: "Profile" }) },
        { label: "Copy user ID", shortcut: "⌘C", onSelect: () => toast({ title: "Copied" }) },
        { type: "separator" },
        { label: "Timeout 1h", tone: "danger", onSelect: () => toast({ title: "Timed out", tone: "fault" }) },
      ]}
      style={{ width: "100%" }}
    >
      <div tabIndex={0} className="d-context-target">
        Right-click here, or focus it and press Shift+F10
      </div>
    </ContextMenu>
  );
}
