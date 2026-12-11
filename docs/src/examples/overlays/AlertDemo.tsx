import { useState } from "react";
import { AlertDialog, Button, useToast } from "amo-ui";

export default function AlertDemo() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const reset = () => {
    setBusy(true);
    setTimeout(() => { setBusy(false); setOpen(false); toast({ title: "Stats reset", tone: "fault" }); }, 900);
  };
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>Reset stats</Button>
      <AlertDialog
        open={open}
        onOpenChange={setOpen}
        title="Reset all stats?"
        description="Messages, voice time and levels for every member go back to zero. Rem keeps the settings."
        confirmLabel="Reset"
        onConfirm={reset}
        busy={busy}
      />
    </>
  );
}
