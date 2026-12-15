import { Meta, Stack } from "amo-ui";

export default function MetaDemo() {
  return (
    <Stack gap={3}>
      <Meta items={["Discord bot", "TypeScript", "PostgreSQL", "Gemini"]} />
      <Meta sep="slash" items={["Fig. 01", "Topology", "Memory map"]} />
      <Meta sep="rule" items={["Build 10.0.4-LTS", "Stable"]} />
    </Stack>
  );
}
