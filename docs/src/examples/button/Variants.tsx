import { Button } from "amo-ui";

export default function Variants() {
  return (
    <>
      <Button variant="accent" arrow>Add to server</Button>
      <Button variant="ink">Open dashboard</Button>
      <Button>See every command</Button>
      <Button variant="soft">Save as draft</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Purge data</Button>
    </>
  );
}
