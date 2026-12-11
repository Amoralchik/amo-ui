import { KeyValue, Tabs, Terminal, Text } from "amo-ui";

export default function TabsDemo() {
  return (
    <Tabs
      label="Server view"
      style={{ width: "100%" }}
      items={[
        { value: "overview", label: "Overview", content: <Text>Activity across all channels for the last 7 days.</Text> },
        { value: "members", label: "Members", count: 110, content: <KeyValue items={{ Active: "63", Muted: "4", Bots: "3" }} /> },
        { value: "logs", label: "Logs", count: 12, content: <Terminal lines={["$ tail -n 2 rem.log", "09:12 digest sent (63)", "09:13 sync ok"]} /> },
        { value: "billing", label: "Billing", disabled: true },
      ]}
    />
  );
}
