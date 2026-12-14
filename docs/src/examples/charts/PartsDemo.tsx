import { Card, SegmentedBar } from "amo-ui";

export default function PartsDemo() {
  return (
    <Card title="Text vs voice" style={{ width: "100%" }}>
      <SegmentedBar
        label="Activity by kind"
        size="tall"
        parts={[{ label: "Text", value: 17420 }, { label: "Voice", value: 8960 }, { label: "Stage", value: 1310 }]}
      />
    </Card>
  );
}
