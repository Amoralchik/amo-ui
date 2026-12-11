import { HoverCard, KeyValue, Link, Stack, Text } from "amo-ui";

export default function HoverDemo() {
  return (
    <p style={{ margin: 0 }}>
      Most active this week:{" "}
      <HoverCard trigger={<Link href="#/overlays/hover-card">@marisa</Link>}>
        <Stack gap={3}>
          <Text variant="label">Member since 2023</Text>
          <KeyValue items={[["Messages", "1,284"], ["Level", "14"], ["Streak", "23 days"]]} />
        </Stack>
      </HoverCard>
      , then @kirin and @nao.
    </p>
  );
}
