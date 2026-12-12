import { useState } from "react";
import { Button, Composer, Message, MessageScroller, Sheet } from "amo-ui";

export default function SheetChatDemo() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open in a sheet</Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Ask Rem"
        label="Chat"
        footer={<Composer label="Ask Rem" placeholder="Ask something…" onSend={(t) => setSent([...sent, t])} style={{ flex: 1 }} />}
      >
        <MessageScroller label="Conversation with Rem" followKey={sent.length}>
          {Array.from({ length: 8 }, (_, i) => (
            <Message key={i} from={i % 2 ? "assistant" : "user"}>{i % 2 ? "About 1,300 messages a day, with a peak on Saturday." : "How busy is the server?"}</Message>
          ))}
          {sent.map((t, i) => <Message key={`s${i}`} from="user">{t}</Message>)}
        </MessageScroller>
      </Sheet>
    </>
  );
}
