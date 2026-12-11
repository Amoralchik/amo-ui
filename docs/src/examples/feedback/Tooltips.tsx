import { Button, Cluster, IconButton, Tooltip } from "amo-ui";

export default function Tooltips() {
  return (
    <Cluster gap={6}>
      <Tooltip content="Copies the invite link">
        <Button>Invite</Button>
      </Tooltip>
      <Tooltip content="Opens below" side="bottom">
        <Button variant="ghost">Bottom</Button>
      </Tooltip>
      <Tooltip content="Ctrl + K" side="right">
        <IconButton label="Search" icon="⌕" />
      </Tooltip>
    </Cluster>
  );
}
