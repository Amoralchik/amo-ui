import { useState } from "react";
import { Alert, Button, Stack } from "amo-ui";

export default function Alerts() {
  const [shown, setShown] = useState(true);
  return (
    <Stack gap={4} style={{ width: "100%" }}>
      <Alert tone="busy" title="Mapping memory topology">Takes a few seconds on first boot. You can leave this page.</Alert>
      <Alert tone="ok" title="All nodes stable">Last check 2s ago. 4 of 4 servers reporting.</Alert>
      <Alert tone="warn" title="Memory at 91%">New sessions may start slowly. Nothing is lost.</Alert>
      <Alert
        tone="fault"
        title="Core offline"
        actions={<><Button size="sm" variant="danger">Restart core</Button><Button size="sm" variant="ghost">View log</Button></>}
      >
        Uplink severed at 09:14. Digests are queued and will send when it's back.
      </Alert>
      {shown
        ? <Alert tone="info" title="New: weekly digest" onDismiss={() => setShown(false)}>Rem can now send a Monday summary to members who opt in.</Alert>
        : <Button size="sm" onClick={() => setShown(true)}>Show dismissed alert</Button>}
      <Alert state="Note">A neutral note with no title.</Alert>
    </Stack>
  );
}
