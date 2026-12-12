import { useState } from "react";
import { AutoGrid, Button, Stack, Stat } from "amo-ui";

const WEEK = { messages: "48,210", growth: "+12%", voice: "214", live: "3 in voice now", members: "1,284", before: "1,197", trend: [4, 6, 5, 8, 7, 9, 12] };

export default function StatRow() {
  const [data, setData] = useState<typeof WEEK | undefined>(WEEK);
  return (
    <Stack gap={4} style={{ width: "100%" }}>
      <AutoGrid ruled cols={{ base: 2, lg: 4 }} stagger>
        <Stat label="Messages" loading={!data} value={data?.messages} delta={data?.growth} trend="up" />
        <Stat label="Voice" unit="h" loading={!data} value={data?.voice} note={data?.live} />
        <Stat label="Members" loading={!data} value={data?.members} compare={{ currentLabel: "Now", label: "Last week", value: data?.before }} />
        <Stat label="New members" loading={!data} value="87" spark={data?.trend} sparkLabel="Last 7 days, rising" />
      </AutoGrid>
      <div>
        <Button size="sm" aria-pressed={!data} onClick={() => setData(data ? undefined : WEEK)}>Loading</Button>
      </div>
    </Stack>
  );
}
