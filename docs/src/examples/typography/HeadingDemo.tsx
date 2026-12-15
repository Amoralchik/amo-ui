import { Heading, Stack } from "amo-ui";

export default function HeadingDemo() {
  return (
    <Stack gap={4} style={{ minWidth: 0 }}>
      <Heading level={2}>Neural grid</Heading>
      <Heading level={3}>Zero latency</Heading>
      <Heading level={4}>The architecture of autonomy</Heading>
    </Stack>
  );
}
