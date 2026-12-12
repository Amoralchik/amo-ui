import { useState } from "react";
import { Button, Questionnaire, type Answers } from "amo-ui";

export default function QuestionnaireDemo() {
  const [run, setRun] = useState(0);
  const [answers, setAnswers] = useState<Answers | "skipped" | null>(null);
  return (
    <div style={{ display: "grid", gap: 12, width: "min(100%, 480px)" }}>
      {answers !== "skipped" && (
        <Questionnaire
          key={run}
          label="Rem has 3 questions about the digest"
          questions={[
            { id: "when", title: "When should the digest go out?", options: [{ value: "daily", label: "Every morning", description: "09:00 server time" }, { value: "weekly", label: "Every Monday" }], allowOther: true },
            { id: "topics", title: "What goes in it?", description: "Pick as many as you like.", type: "multiple", options: [{ value: "messages", label: "Messages" }, { value: "voice", label: "Voice" }, { value: "joins", label: "New members" }], allowOther: true },
            { id: "note", title: "Anything Rem should know?", type: "text", optional: true, placeholder: "Optional" },
          ]}
          onSubmit={setAnswers}
          onDismiss={() => setAnswers("skipped")}
        />
      )}
      {answers && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <Button size="sm" onClick={() => { setAnswers(null); setRun(run + 1); }}>Ask again</Button>
          <code style={{ overflowWrap: "anywhere" }}>{JSON.stringify(answers)}</code>
        </div>
      )}
    </div>
  );
}
