import { useState } from "react";
import { Stack, Suggestions, Text } from "amo-ui";

export default function SuggestionsDemo() {
  const [asked, setAsked] = useState("");
  return (
    <Stack gap={4}>
      <Suggestions items={["Who was most active this week?", "When is the server quiet?", "Summarise #general"]} onPick={setAsked} />
      <Text tone="ink-2" role="status">{asked && `Asked: ${asked}`}</Text>
    </Stack>
  );
}
