import { useState } from "react";
import { Button, DatePicker, Field } from "amo-ui";
import { DEMO_TODAY } from "../../date-data";

export default function DatePickerDemo() {
  const [due, setDue] = useState<Date | null>(null);
  const [sent, setSent] = useState("");
  return (
    <form
      style={{ display: "grid", gap: 16, width: "min(100%, 360px)" }}
      onSubmit={(e) => { e.preventDefault(); setSent(new URLSearchParams(new FormData(e.currentTarget) as unknown as Record<string, string>).toString()); }}
    >
      <Field label="Event date" hint="Weekdays only, from today on" error={sent && !due ? "Pick a date" : undefined}>
        <DatePicker name="date" value={due} onChange={setDue} min={DEMO_TODAY} today={DEMO_TODAY} isDisabled={(d) => d.getDay() === 0 || d.getDay() === 6} clearable />
      </Field>
      <Field label="Snapshot" note="Small">
        <DatePicker size="sm" defaultValue={new Date(2026, 10, 30)} today={DEMO_TODAY} max={DEMO_TODAY} />
      </Field>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Button type="submit" variant="ink">Schedule</Button>
        {sent && <code>{sent}</code>}
      </div>
    </form>
  );
}
