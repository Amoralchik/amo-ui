import { Terminal } from "amo-ui";

export default function TerminalDemo() {
  return (
    <Terminal
      title="rem — #general"
      cursor
      lines={[
        "# your stats on this server",
        "$ /stats user",
        "Messages      1,284",
        "Level         14",
        "Day streak    23",
        { type: "ok", text: "✓ synced 2s ago" },
        "$ /stats privacy",
        { type: "fault", text: "✕ DMs are off: enable them to receive digests" },
        "$ ",
      ]}
    />
  );
}
