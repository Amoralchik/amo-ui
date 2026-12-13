import { Button, Cluster, toast } from "amo-ui";

// A plain function, not a component: toast() works from anywhere.
async function upload(fail = false) {
  const id = toast.busy("Uploading banner.png…");
  await new Promise((done) => setTimeout(done, 1800));
  if (!fail) return toast.ok("Uploaded", { id });
  toast.fault("Upload failed", {
    id,
    description: "The connection dropped. This one stays until you close it.",
    action: { label: "Retry", onClick: () => upload() },
  });
}

export default function Toasts() {
  return (
    <Cluster gap={3}>
      <Button onClick={() => toast.ok("Digest sent", { description: "63 members, 09:00." })}>Success</Button>
      <Button onClick={() => toast("Copied invite link", { state: null })}>Plain</Button>
      <Button onClick={() => upload()}>Upload</Button>
      <Button variant="danger" onClick={() => upload(true)}>Upload that fails</Button>
      <Button variant="ghost" onClick={() => toast.dismiss()}>Dismiss all</Button>
    </Cluster>
  );
}
