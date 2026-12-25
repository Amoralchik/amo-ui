import { useState } from "react";
import { Button, Popover, SearchList, type ListEntry } from "amo-ui";

const MODELS = ["atlas-large", "atlas-small", "atlas-small-fast", "quill-2", "quill-2-mini", "quill-embed"];

export default function SearchListFreeDemo() {
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState("quill-2");
  const [query, setQuery] = useState("");
  const show = (next: boolean) => { setOpen(next); if (next) setQuery(""); };
  const typed = query.trim();
  const found: ListEntry[] = MODELS.filter((id) => id.includes(typed.toLowerCase())).map((id) => ({ value: id, label: id }));
  return (
    <Popover flush label="Model" open={open} onOpenChange={show} trigger={<Button>{model}</Button>}>
      <SearchList
        label="Search models"
        placeholder="Name or your own ID"
        query={query}
        onQueryChange={setQuery}
        filter={false}
        options={typed && !MODELS.includes(typed) ? [...found, { type: "separator" }, { value: typed, label: `Use “${typed}”` }] : found}
        value={model}
        onPick={(id) => { setModel(id); show(false); }}
      />
    </Popover>
  );
}
