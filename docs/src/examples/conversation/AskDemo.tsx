import { useEffect, useRef, useState } from "react";
import { Button, Composer, Message, MessageScroller, MessageText, Suggestions, Trace, type TraceStep } from "amo-ui";

interface Turn { id: number; from: "user" | "assistant"; text: string; steps?: TraceStep[] }

const QUESTIONS = ["What happened on this server this week?", "Who were the most active members?", "How busy was moderation?"];
const STEPS = ["Server overview", "Top members"];
const ANSWER = `It was a busy week: **17,420 messages**, up 8% on last week.

- #general carried 40% of it, mostly on *Saturday* evening
- **Mosslynx** and **Pixelwave** wrote the most
- Voice was down 3%, at \`149 h\`

The full numbers are on [the server page](#/components/line-chart).`;

export default function AskDemo() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const stop = () => { clearInterval(timer.current); setBusy(false); };

  // Stands in for your API: two lookups, then the answer arrives in pieces.
  const ask = (text: string) => {
    const id = turns.length;
    const thread: Turn[] = [...turns, { id, from: "user", text }];
    setBusy(true);
    let tick = 0;
    const draw = () => {
      const now = Math.floor(tick / 8);
      const steps = STEPS.map((label, i): TraceStep => ({ label, status: i < now ? "done" : i === now ? "running" : "pending", meta: i < now ? "0.6s" : undefined }));
      const sent = Math.max(0, tick - STEPS.length * 8) * 9;
      setTurns([...thread, { id: id + 1, from: "assistant", text: ANSWER.slice(0, sent), steps }]);
      if (sent >= ANSWER.length) stop();
      tick++;
    };
    draw();
    timer.current = setInterval(draw, 80);
  };

  return (
    <section aria-label="Ask Rem" style={{ display: "flex", flexDirection: "column", width: "min(100%, 440px)", height: 520, border: "2px solid var(--amo-line-strong)" }}>
      <MessageScroller label="Conversation with Rem" busy={busy} followKey={turns.filter((t) => t.from === "user").length}>
        {turns.length === 0 && <Suggestions items={QUESTIONS} onPick={ask} />}
        {turns.map((t) => t.from === "user"
          ? <Message key={t.id} from="user">{t.text}</Message>
          : (
            <Message key={t.id} from="assistant" name="Rem" hideName>
              {t.steps && <Trace steps={t.steps} summary="Looked at 2 pages" />}
              <MessageText>{t.text}</MessageText>
            </Message>
          ))}
      </MessageScroller>
      <Composer
        label="Ask Rem"
        placeholder="Ask about a server or a member…"
        onSend={ask}
        busy={busy}
        onStop={stop}
        maxLength={2000}
        hint="Answers can be wrong."
        actions={turns.length > 0 && <Button size="sm" variant="ghost" disabled={busy} onClick={() => setTurns([])}>New question</Button>}
        style={{ padding: 12, borderTop: "1px solid var(--amo-line-strong)" }}
      />
    </section>
  );
}
