import { Tag } from "amo-ui";

export default function Tags() {
  return (
    <>
      <Tag>Discord bot</Tag>
      <Tag tone="accent">v.10</Tag>
      <Tag tone="ink">Root</Tag>
      <Tag tone="ok" dot>Stable</Tag>
      <Tag tone="warn" dot>Degraded</Tag>
      <Tag tone="fault" dot>Fault</Tag>
      <Tag size="lg">WIP-01 / AI / Private</Tag>
    </>
  );
}
