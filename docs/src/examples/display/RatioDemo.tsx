import { AspectRatio, Stripes } from "amo-ui";

export default function RatioDemo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, alignItems: "start" }}>
      <AspectRatio ratio={16 / 9} style={{ background: "var(--amo-ink)" }}>
        <Stripes style={{ position: "absolute", inset: 0 }} />
      </AspectRatio>
      <AspectRatio ratio={1} style={{ background: "var(--amo-accent)" }} />
    </div>
  );
}
