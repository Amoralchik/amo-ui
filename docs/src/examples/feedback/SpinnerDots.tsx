import { Cluster, Spinner, Text } from "amo-ui";

export default function SpinnerDots() {
  return (
    <Cluster gap={6} style={{ alignItems: "center" }}>
      <Spinner variant="dots" size="sm" />
      <Spinner variant="dots" />
      <Spinner variant="dots" size="lg" tone="accent" />
      <Text variant="label"><Spinner variant="dots" size="sm" label={null} /> Rem is typing</Text>
    </Cluster>
  );
}
