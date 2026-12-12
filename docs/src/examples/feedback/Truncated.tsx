import { Table, Tooltip, Truncate } from "amo-ui";

const channels = [
  { name: "general", topic: "Say hello, share what you are working on, and keep the memes in their own channel.", peak: "19:00", messages: 48210 },
  { name: "music", topic: "Now playing.", peak: "22:00", messages: 31904 },
  { name: "dev-log", topic: "Build notes, release plans and everything that broke on the way there.", peak: "16:00", messages: 13722 },
];

export default function Truncated() {
  return (
    <Table
      style={{ minWidth: 560 }}
      rows={channels}
      rowKey={(c) => c.name}
      columns={[
        { key: "name", header: "Channel", rowHeader: true, pin: true },
        { key: "topic", header: "Topic", render: (c) => <Truncate style={{ maxWidth: 220 }}>{c.topic}</Truncate> },
        { key: "peak", header: "Peak", mono: true, render: (c) => <Tooltip content="Busiest hour, last 30 days"><span>{c.peak}</span></Tooltip> },
        { key: "messages", header: "Messages", align: "end", mono: true },
      ]}
    />
  );
}
