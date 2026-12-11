import { useState } from "react";
import { Button, Checkbox, Cluster, Dialog, Field, Input, Text } from "amo-ui";

export default function DialogDemo() {
  const [open, setOpen] = useState<null | "rename" | "wipe">(null);
  const [result, setResult] = useState("—");
  const close = () => setOpen(null);
  return (
    <>
      <Cluster gap={3}>
        <Button onClick={() => setOpen("rename")}>Rename node</Button>
        <Button variant="danger" onClick={() => setOpen("wipe")}>Wipe memory</Button>
      </Cluster>
      <Text variant="label">Result: {result}</Text>

      <Dialog
        open={open === "rename"}
        onOpenChange={(o) => !o && close()}
        label="Node / Rename"
        title="Rename node"
        description="Shown in the dashboard and in digests."
        footer={<>
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button variant="accent" type="submit" form="rename-form">Save</Button>
        </>}
      >
        <form
          id="rename-form"
          onSubmit={(e) => {
            e.preventDefault();
            setResult(`renamed to ${new FormData(e.currentTarget).get("name")}`);
            close();
          }}
        >
          <Field label="Name"><Input name="name" defaultValue="core-07" required autoFocus /></Field>
        </form>
      </Dialog>

      <Dialog
        open={open === "wipe"}
        onOpenChange={(o) => !o && close()}
        tone="fault"
        size="sm"
        dismissible={false}
        title="Wipe memory?"
        description="All stored messages for this server are deleted. This can't be undone."
        footer={<>
          <Button variant="ghost" onClick={() => { setResult("wipe cancelled"); close(); }}>Keep data</Button>
          <Button variant="danger" onClick={() => { setResult("memory wiped"); close(); }}>Wipe</Button>
        </>}
      >
        <Checkbox label="Also reset levels" />
      </Dialog>
    </>
  );
}
