import { AutoGrid, Surface, Tag, Text } from "amo-ui";

export default function SurfaceDemo() {
  return (
    <AutoGrid min={180} gap={4} style={{ width: "100%" }}>
      {(["paper", "paper-2", "accent", "inverse"] as const).map((tone) => (
        <Surface key={tone} tone={tone} rule style={{ padding: 20 }}>
          <Text variant="h4" as="p">{tone}</Text>
          <Tag>Nested parts adapt</Tag>
        </Surface>
      ))}
    </AutoGrid>
  );
}
