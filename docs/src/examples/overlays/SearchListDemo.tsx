import { useMemo, useState } from "react";
import { Button, Popover, SearchList, type ListEntry } from "amo-ui";

/** Every time zone the browser knows, in groups by region. */
function timeZones(): ListEntry[] {
  const regions = new Map<string, string[]>();
  for (const zone of Intl.supportedValuesOf("timeZone").filter((z) => z.includes("/"))) {
    const region = zone.slice(0, zone.indexOf("/"));
    regions.set(region, [...(regions.get(region) ?? []), zone]);
  }
  return [
    { value: "UTC", label: "UTC" },
    { type: "separator" },
    ...[...regions].map(([label, zones]): ListEntry => ({
      type: "group", label, options: zones.map((zone) => ({ value: zone, label: zone.replaceAll("_", " ") })),
    })),
  ];
}

export default function SearchListDemo() {
  const [open, setOpen] = useState(false);
  const [zone, setZone] = useState("Europe/Berlin");
  const zones = useMemo(timeZones, []);
  return (
    <Popover flush label="Time zone" open={open} onOpenChange={setOpen} trigger={<Button>{zone.replaceAll("_", " ")}</Button>}>
      <SearchList
        label="Search time zones"
        options={zones}
        value={zone}
        onPick={(next) => { setZone(next); setOpen(false); }}
      />
    </Popover>
  );
}
