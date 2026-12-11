import { Item, ItemGroup, ScrollArea } from "amo-ui";

const LOG = Array.from({ length: 24 }, (_, i) => ({
  t: `18:${String(59 - i).padStart(2, "0")}`,
  who: ["Marisa", "Reimu", "Sakuya", "Cirno"][i % 4]!,
  what: ["joined #general voice", "reached level 12", "posted in #art", "left voice"][i % 4]!,
}));

export default function ScrollDemo() {
  return (
    <ScrollArea label="Live feed" maxHeight={260} style={{ maxWidth: 460, border: "var(--amo-border-hair) solid var(--amo-line-strong)" }}>
      <ItemGroup style={{ borderTop: 0, padding: "0 12px" }}>
        {LOG.map((e) => <Item key={e.t} size="sm" title={e.who} description={e.what} meta={e.t} />)}
      </ItemGroup>
    </ScrollArea>
  );
}
