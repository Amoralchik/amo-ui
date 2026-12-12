import { Status } from "amo-ui";

export default function StatusDots() {
  return (
    <>
      <Status tone="accent" live>Initializing</Status>
      <Status tone="ok">Online</Status>
      <Status tone="warn">Degraded</Status>
      <Status tone="fault">Core offline</Status>
      <Status>Idle</Status>
    </>
  );
}
