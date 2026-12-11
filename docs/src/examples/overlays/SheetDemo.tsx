import { useState } from "react";
import { Button, Drawer, Field, Input, Sheet, Switch } from "amo-ui";

export default function SheetDemo() {
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit member</Button>
      <Button onClick={() => setDrawer(true)}>Open drawer</Button>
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
      <Drawer open={drawer} onOpenChange={setDrawer} label="Share" title="Share this view" size={360}>
        <Field label="Link"><Input readOnly value="https://rem.amochi.dev/g/1234/overview" /></Field>
      </Drawer>
    </>
  );
}
