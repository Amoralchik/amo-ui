import { Button, SectionTitle, Split, Stack } from "amo-ui";

export default function SectionTitles() {
  return (
    <Stack gap={6} style={{ width: "100%" }}>
      <SectionTitle level={3} title="Top members" count={1284} />
      <SectionTitle level={3} title="Voice time" />
      <Split align="center">
        <SectionTitle level={3} mark="none" title="Channels" count="12 / 40" />
        <Button size="sm">See all</Button>
      </Split>
    </Stack>
  );
}
