import { CircleIcon, Cluster } from "amo-ui";

export default function CircleIcons() {
  return (
    <Cluster gap={5} style={{ alignItems: "center" }}>
      <CircleIcon size="sm">→</CircleIcon>
      <CircleIcon label="Power">⏻</CircleIcon>
      <CircleIcon tone="ink">7</CircleIcon>
      <CircleIcon tone="accent" size="lg">✦</CircleIcon>
      <CircleIcon dashed size="lg">?</CircleIcon>
      <CircleIcon ticks size="xl" label="Sector 4">04</CircleIcon>
    </Cluster>
  );
}
