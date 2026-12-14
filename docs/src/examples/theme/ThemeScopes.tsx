import { AutoGrid, Button, Surface, Theme, Text, type ThemeProps } from "amo-ui";

const SCOPES: [name: string, props: ThemeProps][] = [
  ['theme="light"', { theme: "light" }],
  ['theme="dark"', { theme: "dark" }],
  ['accent="signal"', { accent: "signal" }],
  ['accent="#ff2f8e"', { accent: "#ff2f8e" }],
  ['skin="workspace"', { skin: "workspace" }],
  ['density="compact"', { density: "compact" }],
];

export default function ThemeScopes() {
  return (
    <AutoGrid min={200} gap={4} style={{ width: "100%" }}>
      {SCOPES.map(([name, props]) => (
        <Theme key={name} {...props}>
          <Surface rule style={{ display: "grid", gap: 16, justifyItems: "start", padding: 20 }}>
            <Text variant="label" upper={false}>{name}</Text>
            <Button variant="accent">Deploy</Button>
          </Surface>
        </Theme>
      ))}
    </AutoGrid>
  );
}
