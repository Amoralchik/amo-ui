import { KeyValue, RailLayout, Stack, Text, VerticalText } from "amo-ui";

export default function RailDemo() {
  return (
    <RailLayout
      rail={
        <Stack gap={6}>
          <KeyValue stack items={{ Rev: "2026.12", Build: "0.4.0" }} />
          <Text variant="h3" as="p"><VerticalText>AMO.SYS</VerticalText></Text>
        </Stack>
      }
    >
      <div style={{ padding: 24 }}>
        <Text variant="h3" as="p">Off-grid node</Text>
        <Text tone="ink-2">The rail holds what identifies the page. It moves above the content on phones.</Text>
      </div>
    </RailLayout>
  );
}
