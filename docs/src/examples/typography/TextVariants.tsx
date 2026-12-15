import { Stack, Text } from "amo-ui";

export default function TextVariants() {
  return (
    <Stack gap={4} style={{ minWidth: 0 }}>
      <Text variant="h2" as="p">Neural grid</Text>
      <Text variant="h4" as="p">The architecture of autonomy</Text>
      <Text variant="lead">Inside the perimeter the rules are local and every decision is visible.</Text>
      <Text>Data is processed on proprietary silicon and stored within a zero-trust perimeter.</Text>
      <Text variant="label">Build 10.0.4-LTS</Text>
      <Text variant="label" prompt>Status: stable</Text>
    </Stack>
  );
}
