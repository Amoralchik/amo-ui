import { Button, Cluster, Spinner, SpinnerText, Text } from "amo-ui";

export default function Spinners() {
  return (
    <Cluster gap={6} style={{ alignItems: "center" }}>
      <Spinner size="sm" />
      <Spinner />
      <Spinner size="lg" tone="accent" label="Loading stats" />
      <Text variant="label"><SpinnerText /> Syncing</Text>
      <Button disabled><Spinner size="sm" label={null} /> Saving</Button>
    </Cluster>
  );
}
