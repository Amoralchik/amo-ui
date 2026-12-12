import { Button, Cluster, DropdownMenu, IconButton, Text, Tooltip } from "amo-ui";

export default function Tooltips() {
  return (
    <Cluster gap={6}>
      <Tooltip content="Copies the invite link">
        <Button>Invite</Button>
      </Tooltip>
      <Tooltip content="Opens below" side="bottom">
        <Button variant="ghost">Bottom</Button>
      </Tooltip>
      <Tooltip content="Search" shortcut="Ctrl K" side="end">
        <IconButton label="Search" icon="⌕" />
      </Tooltip>
      <DropdownMenu
        trigger={<Tooltip content="More actions"><IconButton label="More" icon="⋯" /></Tooltip>}
        items={[{ label: "Rename" }, { label: "Archive" }]}
      />
      <Text>
        Busiest hour: <Tooltip content="Messages per hour, over the last 30 days"><span>19:00</span></Tooltip>
      </Text>
    </Cluster>
  );
}
