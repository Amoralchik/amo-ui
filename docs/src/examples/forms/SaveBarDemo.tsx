import { Field, Input, SaveBar, toast, useDraft } from "amo-ui";

export default function SaveBarDemo() {
  const draft = useDraft({ name: "core-offline" });
  return (
    <form onSubmit={(e) => { e.preventDefault(); draft.commit(); toast.ok("Saved"); }}>
      <Field label="Node name" hint="Change it, and the bar appears. Enter saves too.">
        <Input value={draft.value.name} onChange={(e) => draft.set({ name: e.target.value })} />
      </Field>
      <SaveBar open={draft.dirty} onDiscard={draft.reset} blockedReason={!draft.value.name && "Name the node first."} />
    </form>
  );
}
