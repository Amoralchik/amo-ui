import { Bubble } from "amo-ui";

export default function BubbleDemo() {
  return (
    <>
      {(["ink", "accent", "muted", "outline", "plain"] as const).map((tone) => <Bubble key={tone} tone={tone}>{tone}</Bubble>)}
    </>
  );
}
