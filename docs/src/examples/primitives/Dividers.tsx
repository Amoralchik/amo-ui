import { Divider } from "amo-ui";

export default function Dividers() {
  return (
    <div style={{ width: "100%" }}>
      <Divider space={3} />
      <Divider variant="strong" space={6} />
      <Divider label="Sec. 04 / Topology" space={6} />
      <Divider label="02 / Archive" labelStart space={6} />
      <Divider variant="stripes" space={3} />
    </div>
  );
}
