import { useState } from "react";
import { Button, ButtonGroup } from "amo-ui";

const RANGES = ["24H", "7D", "30D"] as const;

export default function Group() {
  const [range, setRange] = useState<(typeof RANGES)[number]>("7D");
  return (
    <>
      <ButtonGroup aria-label="Range">
        {RANGES.map((r) => (
          <Button key={r} size="sm" variant={r === range ? "ink" : "default"} aria-pressed={r === range} onClick={() => setRange(r)}>
            {r}
          </Button>
        ))}
      </ButtonGroup>
      <Button href="#/primitives/button" variant="accent" block arrow>Hire me</Button>
    </>
  );
}
