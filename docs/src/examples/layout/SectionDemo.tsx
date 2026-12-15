import { Section, SectionHead, Text } from "amo-ui";

export default function SectionDemo() {
  return (
    <Section aria-labelledby="entries">
      <SectionHead
        split
        num="01 / Work"
        titleId="entries"
        title="Selected entries"
        lede="What was built this year, newest first."
      />
      <Text>The content of the section.</Text>
    </Section>
  );
}
