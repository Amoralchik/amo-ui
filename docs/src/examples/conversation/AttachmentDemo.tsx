import { useState } from "react";
import { Attachment, AttachmentList } from "amo-ui";

export default function AttachmentDemo() {
  const [shown, setShown] = useState(true);
  return (
    <AttachmentList>
      <Attachment name="invite-list.csv" size={18432} href="#/components/attachment" />
      <Attachment name="avatar-set.zip" progress={64} />
      <Attachment name="notes.txt" error="Upload failed" onRetry={() => {}} />
      {shown && <Attachment name="december-activity-report.pdf" size={482_300} onRemove={() => setShown(false)} />}
    </AttachmentList>
  );
}
