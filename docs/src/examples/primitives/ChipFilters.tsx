import { useState } from "react";
import { Button, Chip, Cluster } from "amo-ui";

const FILTERS = ["Design", "Engineering", "Support", "Status: open", "Last 30 days"];

export default function ChipFilters() {
  const [on, setOn] = useState(FILTERS);
  return (
    <Cluster gap={2}>
      {on.map((f) => <Chip key={f} onRemove={() => setOn((all) => all.filter((x) => x !== f))}>{f}</Chip>)}
      {on.length > 0
        ? <Button size="xs" variant="ghost" onClick={() => setOn([])}>Clear all</Button>
        : <Button size="xs" onClick={() => setOn(FILTERS)}>Reset filters</Button>}
    </Cluster>
  );
}
