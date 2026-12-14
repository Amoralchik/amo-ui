import { useState } from "react";
import { Button, Field, Input, Sheet, Switch } from "amo-ui";

export default function SheetDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit member</Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        label="Member / 8841"
        title="Marisa"
        description="Changes apply to this server only."
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="accent" onClick={() => setOpen(false)}>Save</Button></>}
      >
        <Field label="Nickname"><Input defaultValue="marisa" /></Field>
        <Switch label="Count in leaderboards" defaultChecked />
      </Sheet>
    </>
  );
}
