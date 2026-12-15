import { Heading, Hl, Stack, Text } from "amo-ui";

export default function BlockTitle() {
  return (
    <Stack gap={6}>
      <Stack gap={2}>
        <Text variant="label" tone="muted">Navigation</Text>
        <Heading level={2} size="h1"><Hl variant="block">Breadcrumb</Hl></Heading>
      </Stack>
      <Text variant="h2" as="p" style={{ maxWidth: "9ch" }}><Hl variant="block">Signal over noise</Hl></Text>
    </Stack>
  );
}
