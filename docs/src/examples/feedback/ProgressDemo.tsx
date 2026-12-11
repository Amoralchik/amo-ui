import { useEffect, useState } from "react";
import { Progress, Stack } from "amo-ui";

export default function ProgressDemo() {
  const [v, setV] = useState(12);
  useEffect(() => {
    const t = setInterval(() => setV((x) => (x >= 100 ? 0 : x + 4)), 400);
    return () => clearInterval(t);
  }, []);
  return (
    <Stack gap={6} style={{ width: "100%", maxWidth: 560 }}>
      <Progress label="Uploading sys_img" value={v} />
      <Progress label="Neural bandwidth" value={72} variant="segments" tone="ink" />
      <Progress label="Level 14" value={7} max={10} variant="dots" format={(n, m) => `${n} / ${m} XP`} />
      <Progress label="Initializing" />
      <Progress label="Storage" value={96} tone="fault" format={(n) => `${n}% full`} />
    </Stack>
  );
}
