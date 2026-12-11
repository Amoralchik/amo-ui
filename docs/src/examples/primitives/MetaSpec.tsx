import { KeyValue, Meta, Stack } from "amo-ui";

export default function MetaSpec() {
  return (
    <>
      <Stack gap={3}>
        <Meta items={["Discord bot", "TypeScript", "PostgreSQL", "Gemini"]} />
        <Meta sep="slash" items={["Fig. 01", "Topology", "Memory map"]} />
        <Meta sep="rule" items={["Build 10.0.4-LTS", "Stable"]} />
      </Stack>
      <KeyValue items={{ Date: "20XX", Time: "18:30", ID: "OFF-GRID", Mode: "Standalone" }} />
      <KeyValue
        prompt
        stack
        items={[
          ["Override capacity:", "100% cortical dominance"],
          ["Storm surge:", "450 TB/s neural bandwidth"],
        ]}
      />
    </>
  );
}
