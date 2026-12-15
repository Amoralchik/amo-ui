import { KeyValue } from "amo-ui";

export default function KeyValueDemo() {
  return (
    <>
      <KeyValue items={{ Date: "20XX", Time: "18:30", ID: "OFF-GRID", Mode: "Standalone" }} />
      <KeyValue
        prompt
        stack
        items={[
          ["Override capacity:", "100% cortical dominance"],
          ["Storm surge:", "450 TB/s neural bandwidth"],
        ]}
      />
    </>
  );
}
