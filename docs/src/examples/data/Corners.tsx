import { CornerMeta, Text } from "amo-ui";

export default function Corners() {
  return (
    <CornerMeta
      topLeft="SYS.AMO / 2026"
      topRight="SHEET 04 OF 12"
      bottomLeft="EXPERIMENTAL"
      bottomRight="N 51.5072 / W 0.1276"
      pad={40}
      style={{ width: "100%" }}
    >
      <Text variant="h1" as="p">Proof sheet</Text>
      <Text tone="ink-2">Crop marks and corner labels frame any block like a print proof.</Text>
    </CornerMeta>
  );
}
