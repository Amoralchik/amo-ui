import { Hl, Stack, Text } from "amo-ui";

export default function Slab() {
  return (
    <Stack gap={6}>
      <Text variant="h1" as="p">Server <Hl variant="slab">pulse</Hl></Text>
      <Text variant="h3" as="p">What <Hl variant="slab">Rem</Hl> heard today</Text>
    </Stack>
  );
}
