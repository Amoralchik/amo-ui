import { KeyValue, Panel, Status, Text } from "amo-ui";

export default function Panels() {
  return (
    <>
      <Panel title="SYS_IMG" meta={<Status tone="ok">Verified</Status>} footer="SHA-256 // 9f2c…e41a">
        <KeyValue items={{ Kernel: "ARC-10.8842", Arch: "x64_pure", Rev: "2026.11" }} />
      </Panel>
      <Panel title="Initializing" head="accent" meta="03 / 07">
        <Text>Mapping the memory topology. This takes a few seconds on first boot.</Text>
      </Panel>
      <Panel title="Ring_0 access" head="ink" meta="Root">
        <Text variant="label" prompt>Access: granted</Text>
      </Panel>
      <Panel title="Notes" head="plain" quiet>
        <Text tone="ink-2">A quiet panel: hairline border, no header fill.</Text>
      </Panel>
    </>
  );
}
