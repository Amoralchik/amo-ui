import { Grid, GridSpan, Table } from "amo-ui";

const log = [
  { t: "09:12:04", lvl: "INFO", msg: "digest sent (63)" },
  { t: "09:12:05", lvl: "INFO", msg: "sync ok" },
  { t: "09:14:51", lvl: "FAULT", msg: "uplink severed" },
  { t: "09:15:02", lvl: "INFO", msg: "retry scheduled +30s" },
];

export default function TableVariants() {
  return (
    <Grid cols={2} gap={6} style={{ width: "100%" }}>
      <GridSpan>
        <Table
          caption="Dense, striped, ruled"
          dense striped ruled
          columns={[
            { key: "t", header: "Time", mono: true },
            { key: "lvl", header: "Level", mono: true },
            { key: "msg", header: "Message" },
          ]}
          rows={log}
        />
      </GridSpan>
      <GridSpan>
        <Table caption="Empty" empty="No faults in 24h" columns={[{ key: "a", header: "Time" }, { key: "b", header: "Fault" }]} rows={[]} />
      </GridSpan>
    </Grid>
  );
}
