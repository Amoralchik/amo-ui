import { useEffect, useState } from "react";
import { Avatar, Button, CommandPalette, Item, Text, useRecentCommands, type Command } from "amo-ui";

const PAGES = ["Overview", "Members", "Settings: server", "Settings: roles", "General"];
const CHANNELS = ["General", "Memes", "Music", "Server news"];
const MEMBERS = ["Amo", "Cirno", "Marisa", "Reimu", "Sakuya", "Seiran"];

/** Stands in for your API. */
const searchMembers = (query: string) =>
  new Promise<string[]>((done) => setTimeout(() => done(MEMBERS.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()))), 700));

export default function PaletteSearchDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("nothing yet");
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; names: string[] }>({ query: "", names: [] });
  const [recent, remember] = useRecentCommands("amo-docs-recent", 3);

  useEffect(() => {
    if (!query.trim()) return;
    let stale = false;
    void searchMembers(query).then((names) => { if (!stale) setFound({ query, names }); });
    return () => { stale = true; };
  }, [query]);

  const places: Command[] = [
    ...PAGES.map((label) => ({ id: `page-${label}`, group: "Pages", label, icon: "▤" })),
    ...CHANNELS.map((label) => ({ id: `channel-${label}`, group: "Channels", label, icon: "#" })),
  ];
  const commands: Command[] = query.trim()
    ? [
        ...places,
        ...found.names.map((name): Command => ({
          id: `member-${name}`, group: "Members", label: name,
          render: (label) => <Item size="sm" media={<Avatar name={name} size="sm" />} title={label} description="Member" />,
        })),
        { id: "everything", label: `Search everything for “${query.trim()}”`, icon: "⌕", always: true },
      ]
    : [
        // Ids are unique in the list, so a recent command gets one of its own.
        ...recent.flatMap((id) => places.filter((c) => c.id === id)).map((c) => ({ ...c, id: `recent ${c.id}`, group: "Recent" })),
        ...places,
      ];

  return (
    <>
      <Button onClick={() => setOpen(true)}>Search a server</Button>
      <Text variant="label">Last run: {last}</Text>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        commands={commands}
        query={query}
        onQueryChange={setQuery}
        loading={query.trim() !== "" && found.query !== query}
        keepGroups
        onRun={(c) => { setLast(c.label); remember(c.id.replace(/^recent /, "")); }}
        label="Search a server"
        placeholder="Pages, channels, members"
      />
    </>
  );
}
