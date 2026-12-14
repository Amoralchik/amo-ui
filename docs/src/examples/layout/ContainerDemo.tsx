import { Container, Text } from "amo-ui";

export default function ContainerDemo() {
  return (
    <Container as="section" style={{ outline: "1px dashed var(--amo-ink-3)", paddingBlock: 24 }}>
      <Text variant="h4" as="p">Page content</Text>
      <Text tone="ink-2">The gutter grows with the screen. On wide screens the box stops growing and stays in the middle.</Text>
    </Container>
  );
}
