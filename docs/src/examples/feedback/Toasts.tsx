import { Button, Cluster, useToast } from "amo-ui";

export default function Toasts() {
  const { toast, dismiss } = useToast();
  return (
    <Cluster gap={3}>
      <Button onClick={() => toast({ tone: "ok", title: "Digest sent", description: "63 members, 09:00." })}>Success</Button>
      <Button onClick={() => toast({ tone: "info", title: "Copied invite link" })}>Info</Button>
      <Button
        variant="danger"
        onClick={() => toast({
          tone: "fault",
          title: "Sync failed",
          description: "Discord rate limit. Stays until dismissed.",
          action: { label: "Retry", onClick: () => toast({ tone: "ok", title: "Synced" }) },
        })}
      >
        Fault
      </Button>
      <Button variant="ghost" onClick={() => dismiss()}>Dismiss all</Button>
    </Cluster>
  );
}
