import { CodeBlock } from "amo-ui";

const code = `import "amo-ui/styles.css";
import { Button, Theme } from "amo-ui";

export function Cta() {
  return (
    <Theme accent="signal">
      <Button variant="accent" arrow>Add to server</Button>
    </Theme>
  );
}`;

export default function Code() {
  return <CodeBlock label="app.tsx" code={code} numbered />;
}
