import { useEffect, useState } from "react";
import { Button, Cluster, Popover, SearchList, Text } from "amo-ui";
import { members, type Member } from "../../member-data";

/** Stands in for your API. */
const searchMembers = (query: string) => new Promise<Member[]>((done, fail) => setTimeout(() => {
  if (query === "offline") fail(new Error("No connection"));
  else done(members.filter((m) => m.name.toLowerCase().includes(query)).slice(0, 20));
}, 700));

export default function SearchListServerDemo() {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState("nobody yet");
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<{ to: string; found: Member[]; failed?: boolean }>({ to: "", found: [] });
  const request = `${query.trim().toLowerCase()} ${attempt}`;

  useEffect(() => {
    if (!open) return;
    let stale = false;
    searchMembers(request.slice(0, request.lastIndexOf(" "))).then(
      (found) => { if (!stale) setAnswer({ to: request, found }); },
      () => { if (!stale) setAnswer({ to: request, found: [], failed: true }); },
    );
    return () => { stale = true; };
  }, [open, request]);

  const show = (next: boolean) => { setOpen(next); if (next) setQuery(""); };
  return (
    <>
      <Popover flush label="Add member" open={open} onOpenChange={show} trigger={<Button>Add member</Button>}>
        <SearchList
          label="Search members"
          placeholder="Name, or “offline” for an error"
          query={query}
          onQueryChange={setQuery}
          filter={false}
          options={answer.found.map((m) => ({ value: m.id, label: m.name, description: m.role }))}
          loading={answer.to !== request}
          empty={answer.failed
            ? <Cluster>Could not load members <Button size="xs" onClick={() => setAttempt(attempt + 1)}>Retry</Button></Cluster>
            : "No members found"}
          onPick={(id) => { setAdded(members.find((m) => m.id === id)!.name); show(false); }}
        />
      </Popover>
      <Text variant="label">Added: {added}</Text>
    </>
  );
}
