import { useState } from "react";
import { DEFAULT_RANGE_PRESETS, RangePicker, addDays, rangeBounds, type AllTime, type RangeValue } from "amo-ui";
import { DEMO_TODAY } from "../../date-data";

export default function RangePickerInline() {
  const [range, setRange] = useState<RangeValue | AllTime>({ ...DEFAULT_RANGE_PRESETS[1]!.range(DEMO_TODAY), preset: "7d" });
  const { start, end } = rangeBounds(range, "UTC");
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <RangePicker
        variant="inline"
        aria-label="Date range"
        size="sm"
        value={range}
        onChange={setRange}
        allTime
        lastDays={365}
        maxSpan={90}
        today={DEMO_TODAY}
        max={DEMO_TODAY}
        min={addDays(DEMO_TODAY, -729)}
      />
      <code>{start && end ? `${start.toISOString()} ≤ time < ${end.toISOString()}` : "no bounds"}</code>
    </div>
  );
}
