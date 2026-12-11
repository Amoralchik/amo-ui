import { useState } from "react";
import { Calendar, formatDate, formatRange } from "amo-ui";
import { DEMO_TODAY } from "../../date-data";

export default function CalendarDemo() {
  const [day, setDay] = useState<Date | null>(new Date(2026, 11, 18));
  const [range, setRange] = useState<{ from: Date; to?: Date } | null>({ from: new Date(2026, 11, 7), to: new Date(2026, 11, 11) });
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 40 }}>
      <div>
        <Calendar value={day} onChange={setDay} today={DEMO_TODAY} isDisabled={(d) => d.getDay() === 0} aria-label="Pick a day" />
        <p className="amo-label" style={{ marginTop: 12 }}>Picked: {day ? formatDate(day, "en-US", DEMO_TODAY) : "—"}</p>
      </div>
      <div>
        <Calendar mode="range" value={range} onChange={setRange} today={DEMO_TODAY} max={DEMO_TODAY} aria-label="Pick a range" />
        <p className="amo-label" style={{ marginTop: 12 }}>
          Range: {range?.to ? formatRange({ from: range.from, to: range.to }, "en-US", DEMO_TODAY) : range ? "pick an end" : "—"}
        </p>
      </div>
    </div>
  );
}
