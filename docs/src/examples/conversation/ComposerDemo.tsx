import { useState } from "react";
import { Attachment, AttachmentList, Composer } from "amo-ui";

const MAX = 5 * 1024 * 1024;
interface Picked { id: string; name: string; size: number }

export default function ComposerDemo() {
  const [files, setFiles] = useState<Picked[]>([
    { id: "a", name: "december-activity-report.pdf", size: 482_300 },
    { id: "b", name: "server-recording.mp4", size: 61_000_000 },
  ]);
  const [sent, setSent] = useState("");
  const bad = files.some((f) => f.size > MAX);
  return (
    <div style={{ display: "grid", gap: 12, width: "min(100%, 520px)" }}>
      <Composer
        label="Message"
        placeholder="Write a message, or drop a file here"
        onFiles={(list) => setFiles((now) => [...now, ...list.map((f) => ({ id: `${f.name}-${f.size}-${Math.random()}`, name: f.name, size: f.size }))])}
        attachments={files.length > 0 && (
          <AttachmentList>
            {files.map((f) => (
              <Attachment
                key={f.id}
                name={f.name}
                size={f.size}
                error={f.size > MAX ? "Too large (max 5 MB)" : undefined}
                onRemove={() => setFiles(files.filter((x) => x.id !== f.id))}
              />
            ))}
          </AttachmentList>
        )}
        canSendEmpty={files.length > 0 && !bad}
        onSend={(text) => {
          if (bad) return false; // keeps the text
          setSent(`Sent “${text}” with ${files.length} file(s)`);
          setFiles([]);
        }}
        hint={bad ? "Remove the file that is too large to send." : "Enter sends, Shift+Enter breaks the line."}
      />
      <AttachmentList>
        <Attachment name="avatar-set.zip" progress={64} />
        <Attachment name="notes.txt" error="Upload failed" onRetry={() => {}} />
      </AttachmentList>
      {sent && <p role="status" style={{ margin: 0 }}>{sent}</p>}
    </div>
  );
}
