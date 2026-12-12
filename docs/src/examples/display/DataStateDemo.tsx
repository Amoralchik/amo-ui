import { useState } from "react";
import { DataState, Empty, Item, ItemGroup, Segmented, Skeleton, Stack } from "amo-ui";

const MEMBERS = ["Marisa", "Reimu", "Sakuya"];
type View = "loading" | "error" | "empty" | "content";
const VIEWS = (["loading", "error", "empty", "content"] as const).map((value) => ({ value, label: value }));

export default function DataStateDemo() {
  const [view, setView] = useState<View>("content");
  return (
    <Stack gap={4} style={{ width: "100%", maxWidth: 520 }}>
      <Segmented<View> aria-label="State" value={view} onChange={setView} options={VIEWS} />
      <DataState
        status={view === "loading" || view === "error" ? view : "success"}
        data={view === "content" ? MEMBERS : view === "empty" ? [] : undefined}
        error="The server took too long to answer."
        onRetry={() => setView("content")}
        loading={<Skeleton height={160} />}
        empty={<Empty size="sm" title="No members yet" description="They appear here after their first message." />}
      >
        {(members) => <ItemGroup>{members.map((name) => <Item key={name} title={name} />)}</ItemGroup>}
      </DataState>
    </Stack>
  );
}
