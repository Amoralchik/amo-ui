import { Hl, Mark, Stack, Text } from "amo-ui";

export default function HighlightDemo() {
  return (
    <Stack gap={5} style={{ minWidth: 0 }}>
      <Text variant="h2" as="p">Total <Hl>neural</Hl> dominance</Text>
      <Text variant="h4" as="p">Value marked <Mark>0.001ms</Mark> latency</Text>
    </Stack>
  );
}
