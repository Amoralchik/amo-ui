import { useState } from "react";
import { Button } from "amo-ui";

export default function States() {
  const [busy, setBusy] = useState(false);
  const run = () => {
    setBusy(true);
    setTimeout(() => setBusy(false), 2000);
  };
  return (
    <>
      <Button variant="accent" disabled>Disabled</Button>
      <Button href="/docs" disabled>Disabled link</Button>
      <Button variant="ink" busy={busy} onClick={run}>
        {busy ? "Initializing" : "Click to run"}
      </Button>
    </>
  );
}
