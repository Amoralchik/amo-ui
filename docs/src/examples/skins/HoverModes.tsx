import { AutoGrid, Button, Card, Cluster, Stack, Text, Theme } from "amo-ui";

export default function HoverModes() {
  return (
    <AutoGrid min={260} gap={6}>
      {(["lift", "invert", "none"] as const).map((hover) => (
        <Theme key={hover} hover={hover}>
          <Stack gap={4}>
            <Text variant="label">{hover}</Text>
            <Cluster gap={3}>
              <Button>Default</Button>
              <Button variant="accent">Accent</Button>
              <Button variant="danger">Delete</Button>
            </Cluster>
            <Card href="#/skins/hover" title="Link card" />
          </Stack>
        </Theme>
      ))}
    </AutoGrid>
  );
}
