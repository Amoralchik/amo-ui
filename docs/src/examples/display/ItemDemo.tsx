import { Avatar, Button, IconButton, Item, ItemGroup, Switch, Tag } from "amo-ui";

export default function ItemDemo() {
  return (
    <div style={{ display: "grid", gap: 24, maxWidth: 620 }}>
      <ItemGroup>
        <Item href="#/components/item" media={<Avatar name="Marisa" />} title="Marisa" description="Level 14 · joined 2023" meta="1,284" actions={<IconButton label="More for Marisa" icon="⋯" size="sm" variant="ghost" />} />
        <Item href="#/components/item" media={<Avatar name="Reimu" />} title="Reimu" description="Level 11 · joined 2022" meta="977" actions={<IconButton label="More for Reimu" icon="⋯" size="sm" variant="ghost" />} />
        <Item media={<Avatar name="Cirno" status="fault" />} title="Cirno" description="Muted until 18:00" meta={<Tag tone="fault">Muted</Tag>} />
      </ItemGroup>
      <Item variant="outline" title="Level-up messages" description="Post a message when a member reaches a new level." actions={<Switch aria-label="Level-up messages" defaultChecked />} />
      <Item variant="muted" size="sm" media={<span aria-hidden="true">✱</span>} title="Rem was updated to 4.2" actions={<Button size="sm" variant="ghost">What's new</Button>} />
    </div>
  );
}
