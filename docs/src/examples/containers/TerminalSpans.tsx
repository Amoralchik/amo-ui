import { Terminal, TerminalComment, TerminalGlyph } from "amo-ui";

export default function TerminalSpans() {
  return (
    <Terminal
      title="install"
      lines={[
        { type: "cmd", text: <>npm i amo-ui  <TerminalComment># react is a peer</TerminalComment></> },
        { text: <>accent  #c8ec2c <TerminalGlyph /> text #5d7400</> },
        { type: "ok", text: "✓ 52 contrast pairs pass" },
      ]}
    />
  );
}
