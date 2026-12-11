import { useState } from "react";
import { DEFAULT_RANGE_PRESETS, RangePicker, addDays, toISODate, type RangeValue } from "amo-ui";
import { DEMO_TODAY } from "../../date-data";

export default function RangePickerDemo() {
  const [range, setRange] = useState<RangeValue>({ ...DEFAULT_RANGE_PRESETS[1]!.range(DEMO_TODAY), preset: "7d" });
  return (
    <div style={{ display: "grid", gap: 12, width: "min(100%, 360px)" }}>
      <RangePicker
        aria-label="Date range"
        value={range}
        onChange={setRange}
        today={DEMO_TODAY}
        max={DEMO_TODAY}
        min={addDays(DEMO_TODAY, -364)}
        size="sm"
      />
      <code>from={toISODate(range.from)}&amp;to={toISODate(range.to)}</code>
    </div>
  );
}
