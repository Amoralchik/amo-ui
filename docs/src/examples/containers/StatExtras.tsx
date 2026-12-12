import { AutoGrid, Stat } from "amo-ui";

export default function StatExtras() {
  return (
    <AutoGrid cols={{ base: 1, md: 3 }} gap={4} style={{ width: "100%" }}>
      <Stat href="#/containers/stat" label="Voice time" value="214" unit="h" note="3 in voice now" />
      <Stat href="#/containers/stat" label="Messages" value="48,210" compare={{ currentLabel: "This week", label: "Last week", value: "41,870" }} />
      <Stat href="#/containers/stat" label="Top channel" size="sm" value="general-discussion-and-everything-else" note="4,102 messages" />
    </AutoGrid>
  );
}
