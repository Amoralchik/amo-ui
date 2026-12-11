import { ResizableGroup, ResizablePanel, Text } from "amo-ui";

const pane = { padding: 16, height: "100%" } as const;

export default function ResizableDemo() {
  return (
    <ResizableGroup
      storageKey="amo-docs-resizable"
      handleLabel={(i) => (i === 0 ? "Resize channel list" : "Resize details")}
      style={{ height: 280, border: "var(--amo-border-hair) solid var(--amo-line-strong)" }}
    >
      <ResizablePanel defaultSize={25} minSize={15} maxSize={40}>
        <div style={pane}><Text variant="label">Channels</Text></div>
      </ResizablePanel>
      <ResizablePanel minSize={30}>
        <ResizableGroup direction="vertical" style={{ height: "100%" }} handleLabel="Resize log">
          <ResizablePanel defaultSize={65}><div style={pane}><Text variant="label">Messages</Text></div></ResizablePanel>
          <ResizablePanel minSize={20}><div style={pane}><Text variant="label">Log</Text></div></ResizablePanel>
        </ResizableGroup>
      </ResizablePanel>
      <ResizablePanel defaultSize={25} minSize={15}>
        <div style={pane}><Text variant="label">Details</Text></div>
      </ResizablePanel>
    </ResizableGroup>
  );
}
