import { Button, Cluster, Stack, Tag, Text } from "amo-ui";

export default function StackDemo() {
  return (
    <Stack gap={4}>
      <Text variant="h4" as="p">Stack puts things below each other</Text>
      <Cluster gap={2}>
        <Tag>Cluster</Tag><Tag>puts them</Tag><Tag>in a row</Tag><Tag>that wraps</Tag>
      </Cluster>
      <Cluster gap={3}>
        <Button size="sm" variant="accent">Save</Button>
        <Button size="sm" variant="ghost">Cancel</Button>
      </Cluster>
    </Stack>
  );
}
