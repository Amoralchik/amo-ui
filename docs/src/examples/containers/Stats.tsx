import { AutoGrid, Stat } from "amo-ui";

export default function Stats() {
  return (
    <AutoGrid ruled min={180} style={{ width: "100%" }}>
      <Stat label="Servers" value="04" />
      <Stat label="Messages analysed" value="128" unit="K" delta="+12% this week" trend="up" />
      <Stat label="Members" value="110" delta="−3 since Monday" trend="down" />
      <Stat label="Eye wall latency" value="0.001" unit="ms" />
    </AutoGrid>
  );
}
