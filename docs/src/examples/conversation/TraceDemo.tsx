import { Trace } from "amo-ui";

export default function TraceDemo() {
  return (
    <div style={{ display: "grid", gap: 12, width: "100%" }}>
      <Trace
        summary="Looked at 3 pages"
        defaultOpen
        steps={[
          { label: "Server overview", meta: "0.4s" },
          { label: "Top members", detail: "48 members, sorted by messages", meta: "0.9s" },
          { label: "Moderation", detail: "Only admins can open this", status: "failed", meta: "0.1s" },
        ]}
      />
      <Trace summary="Looked at 2 pages" steps={[{ label: "Server overview" }, { label: "Reading top members", status: "running" }, { label: "Writing the answer", status: "pending" }]} />
      <Trace summary="Looked at the bot pulse" steps={[{ label: "Bot pulse", meta: "0.2s" }]} />
    </div>
  );
}
