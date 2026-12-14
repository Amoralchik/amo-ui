import { useState } from "react";
import { MessageText, Textarea } from "amo-ui";

const START = `## This week
**1,557** messages on the last day. Run \`/stats server\` or open [charts](#/components/line-chart).

1. General
2. Memes

\`\`\`sql
select count(*) from messages;
\`\`\`
<b>HTML</b> and [bad links](javascript:alert(1)) stay text.`;

export default function TextDemo() {
  const [text, setText] = useState(START);
  return (
    <div className="d-two" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 24, width: "100%" }}>
      <Textarea aria-label="Markdown" value={text} rows={12} onChange={(e) => setText(e.target.value)} />
      <MessageText>{text}</MessageText>
    </div>
  );
}
