import { Attachment, Avatar, Button, Message } from "amo-ui";

export default function MessagesDemo() {
  return (
    <div style={{ display: "grid", gap: 20, width: "100%" }}>
      <Message from="system">Today</Message>
      <Message from="assistant" name="Mosslynx" time="18:02" avatar={<Avatar name="Mosslynx" decorative />} tone="muted">Movie night is on Friday at 19:00!</Message>
      <Message from="assistant" name="Mosslynx" avatar={<Avatar name="Mosslynx" decorative />} tone="muted" continued>Bring snacks.</Message>
      <Message from="user" time="18:04">{"Count me in.\nCan I invite a friend?"}</Message>
      <Message from="user" tone="plain"><Attachment name="invite-list.csv" size={18432} href="#/conversation/messages" /></Message>
      <Message from="user" error="Not sent." actions={<Button size="sm" variant="ghost">Try again</Button>}>Hello?</Message>
      <Message from="system">Pixelwave joined</Message>
    </div>
  );
}
