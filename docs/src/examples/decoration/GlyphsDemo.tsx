import { Block, QuarterMark } from "amo-ui";

export default function GlyphsDemo() {
  return (
    <>
      <QuarterMark size={72} />
      <QuarterMark size={40} color="var(--amo-accent-text)" />
      <Block size={40} />
    </>
  );
}
