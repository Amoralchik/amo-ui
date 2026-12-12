import { Badge, Button, Text } from "amo-ui";

export default function BadgeDemo() {
  return (
    <>
      <Badge count={3} />
      <Badge count={128} tone="fault" />
      <Badge tone="ink">NEW</Badge>
      <Badge tone="ok">LIVE</Badge>
      <Badge tone="warn">DUE</Badge>
      <Badge tone="default">BETA</Badge>
      <Text as="span" variant="label" style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
        <Badge dot tone="fault" /> Unread
      </Text>
      <Button variant="ghost" size="sm">Inbox <Badge count={12} /></Button>
    </>
  );
}
