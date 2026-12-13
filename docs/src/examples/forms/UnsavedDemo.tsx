import { useState, type ReactNode } from "react";
import {
  Button, Field, Input, Panel, Stack, Switch, Textarea, UnsavedChanges, toast, useDirtySection, useDraft, type DirtySection,
} from "amo-ui";

/** Stands in for a server. It only takes secure webhooks. */
async function send(path: string, data: object) {
  await new Promise((done) => setTimeout(done, 500));
  if ("url" in data && !String(data.url).startsWith("https://")) throw new Error(`${path}: the address has to start with https://`);
}

export default function UnsavedDemo() {
  return (
    <UnsavedChanges onSaved={() => toast.ok("Settings saved")} onSaveError={(error) => console.info(error)}>
      <Stack gap={5}>
        <General />
        <Webhook />
        <Welcome />
        <Announcement />
      </Stack>
    </UnsavedChanges>
  );
}

function General() {
  const draft = useDraft({ name: "Night shift", public: true });
  const section = useDirtySection({
    id: "general",
    label: "General",
    dirty: draft.dirty,
    blockedReason: !draft.value.name.trim() && "The server needs a name.",
    save: async () => {
      const sent = draft.value;
      await send("general", sent);
      draft.commit(sent);
    },
    discard: draft.reset,
  });
  return (
    <Section title="General" section={section}>
      <Field label="Server name"><Input value={draft.value.name} onChange={(e) => draft.set({ name: e.target.value })} /></Field>
      <Switch label="Show in the directory" checked={draft.value.public} onChange={(e) => draft.set({ public: e.target.checked })} />
    </Section>
  );
}

function Webhook() {
  const draft = useDraft({ url: "https://example.com/hook" });
  const section = useDirtySection({
    id: "webhook",
    label: "Webhook",
    dirty: draft.dirty,
    save: async () => {
      const sent = draft.value;
      await send("webhook", sent);
      draft.commit(sent);
    },
    discard: draft.reset,
  });
  return (
    <Section title="Webhook" section={section}>
      <Field label="Address" error={section.error instanceof Error ? section.error.message : undefined}>
        <Input mono value={draft.value.url} onChange={(e) => draft.set({ url: e.target.value })} />
      </Field>
    </Section>
  );
}

function Welcome() {
  const draft = useDraft({ text: "Say hello in #lobby." });
  const section = useDirtySection({
    id: "welcome",
    label: "Welcome message",
    dirty: draft.dirty,
    save: async () => {
      const sent = draft.value;
      await send("welcome", sent);
      draft.commit(sent);
    },
    discard: draft.reset,
  });
  return (
    <Section title="Welcome message" section={section}>
      <Field label="Text"><Textarea rows={2} value={draft.value.text} onChange={(e) => draft.set({ text: e.target.value })} /></Field>
    </Section>
  );
}

/** `manual`: saving the settings must not post this. Leaving the page still asks. */
function Announcement() {
  const [text, setText] = useState("");
  const section = useDirtySection({
    id: "announcement",
    label: "Announcement",
    manual: true,
    dirty: text !== "",
    save: async () => {
      await send("announcement", { text });
      setText("");
      toast.ok("Posted");
    },
    discard: () => setText(""),
  });
  return (
    <Section title="Announcement" section={section}>
      <Field label="Message"><Input value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <div><Button size="sm" disabled={!text} busy={section.saving} onClick={() => section.save()}>Post</Button></div>
    </Section>
  );
}

function Section({ title, section, children }: { title: string; section: DirtySection; children: ReactNode }) {
  return (
    <div ref={section.ref}>
      <Panel title={title}><Stack gap={4}>{children}</Stack></Panel>
    </div>
  );
}
