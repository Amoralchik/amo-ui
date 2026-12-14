import { useState } from "react";
import { Button, Drawer, Field, Input } from "amo-ui";

export default function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open drawer</Button>
      <Drawer open={open} onOpenChange={setOpen} label="Share" title="Share this view" size={360}>
        <Field label="Link"><Input readOnly value="https://rem.amochi.dev/g/1234/overview" /></Field>
      </Drawer>
    </>
  );
}
