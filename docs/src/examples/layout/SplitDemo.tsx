import { Button, Split, Text } from "amo-ui";

export default function SplitDemo() {
  return (
    <Split align="center" gap={4} style={{ width: "100%" }}>
      <Text variant="h4" as="p">Members</Text>
      <Button size="sm">Invite</Button>
    </Split>
  );
}
