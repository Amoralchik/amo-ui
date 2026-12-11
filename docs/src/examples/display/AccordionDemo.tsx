import { Accordion } from "amo-ui";

export default function AccordionDemo() {
  return (
    <Accordion
      type="single"
      numbered
      defaultOpen={["xp"]}
      items={[
        { id: "xp", title: "How is XP counted?", meta: "Levels", content: <p>One message a minute earns 15–25 XP. Voice time earns 10 XP a minute while two or more people are in the channel and nobody is muted alone.</p> },
        { id: "reset", title: "Can I reset a single member?", meta: "Admin", content: <p>Yes. Open the member, then Actions → Reset stats. It only touches that member and is written to the audit log.</p> },
        { id: "export", title: "What does the CSV export include?", content: <p>Every column visible in the table, for the selected range. Hidden columns stay out.</p> },
        { id: "api", title: "Public API", meta: "Soon", disabled: true, content: null },
      ]}
    />
  );
}
