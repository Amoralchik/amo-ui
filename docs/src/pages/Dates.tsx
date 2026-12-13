import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Dates() {
  return (
    <Container>
      <PageHero
        page="dates"
        index="ENTRY 010"
        title={<>Dat<Hl>es</Hl></>}
        lede="A month grid with the full grid keyboard, the field that opens it, the dashboard's range filter and one-time code boxes. Dates are local calendar days; forms get YYYY-MM-DD."
        toc={[["calendar", "A / Calendar"], ["date-picker", "B / Date picker"], ["range-picker", "C / Range picker"], ["otp", "D / One-time code"]]}
      />

      <DocBlock id="calendar" num="A / Calendar" title="Calendar"
        intro={<>One day or a range. Arrow keys move a day or a week, Home and End go to the week's ends, PageUp and PageDown change month (with Shift, a year), Enter picks. Today carries an accent tick; disabled days are struck through. Demos pin today to Dec 12, 2026.</>}>
        <Demo name="dates/CalendarDemo" layout="block" />
        <ApiTable rows={[
          { prop: "mode", type: '"single" | "range"', note: "Range: the first pick starts it, the second ends it; hover previews the span." },
          { prop: "value / defaultValue / onChange", type: "Date | { from, to? }", note: "to is missing until the second pick." },
          { prop: "min / max / isDisabled", type: "Date / Date / (d) => boolean", note: "Keyboard stops at min and max; disabled days can't be picked." },
          { prop: "month / defaultMonth / onMonthChange", type: "Date", note: "Shown month, if you need to control it." },
          { prop: "numberOfMonths", type: "1 | 2", note: "Two months side by side." },
          { prop: "weekStartsOn / locale / today", type: "0 | 1 | 6 / string / Date", note: "Default Monday, the locale of AmoProvider (else en-US), the real today." },
        ]} />
      </DocBlock>

      <DocBlock id="date-picker" num="B / Date picker" title="Date picker"
        intro={<>The select-style field with a calendar in a popover. Opening it puts focus on the chosen day (or today); picking closes it and returns focus. Inside <code>Field</code> it gets the label, hint and error; <code>name</code> submits YYYY-MM-DD.</>}>
        <Demo name="dates/DatePickerDemo" layout="block" />
        <ApiTable rows={[
          { prop: "value / defaultValue / onChange", type: "Date | null", note: "" },
          { prop: "name", type: "string", note: "Hidden input with YYYY-MM-DD." },
          { prop: "format / placeholder", type: "(d) => string / string", note: 'Default "Dec 12", with the year when it isn\'t this one.' },
          { prop: "clearable / size", type: 'boolean / "sm" | "md"', note: "Clear action in the panel." },
          { prop: "min / max / isDisabled / weekStartsOn / locale / today", type: "", note: "Passed to the calendar." },
        ]} />
      </DocBlock>

      <DocBlock id="range-picker" num="C / Range picker" title="Range picker"
        intro={<>The dashboard's date filter, after Rem's: presets apply at once, a custom range takes two picks on a two-month calendar (one month on phones). The field reads the preset's name and the dates it covers. <code>variant="inline"</code> puts the presets on the page as pills, so the common ones take one click.</>}>
        <Demo name="dates/RangePickerDemo" layout="block" />
        <Demo name="dates/RangePickerInline" label='variant="inline"' layout="block" />
        <ApiTable rows={[
          { prop: "value / defaultValue / onChange", type: "{ from, to, preset?, days? }", note: "preset is the id of the preset it came from. days is set by the last-days field. Save those instead of the dates, if the range should move with time." },
          { prop: "presets", type: "{ id, label, range(today) }[]", note: "Default: today, last 7, 30 and 90 days." },
          { prop: "variant", type: '"field" | "inline"', note: "inline: presets as pills, and one more that opens the calendar. Give it an aria-label." },
          { prop: "allTime", type: "true", note: "Adds “All time”. Its value is ALL_TIME: from and to are null, and TypeScript makes you handle it." },
          { prop: "lastDays", type: "number", note: "A “last N days” field under the calendar, up to this many." },
          { prop: "maxSpan", type: "number", note: "The longest custom range, in days. After the first pick, days further away are disabled. Presets are not limited. Calendar has it too." },
          { prop: "timeZone", type: "string", note: "The zone “today” is taken from, such as UTC. todayIn(zone) gives the same day for other components." },
          { prop: "rangeBounds(range, timeZone?)", type: "{ start, end }", note: "The moments the range begins and ends in a zone, for a query: start <= time < end. Both null for all time." },
          { prop: "name", type: "string", note: "Submits name_from and name_to as YYYY-MM-DD. All time submits both empty; with nothing chosen, neither is sent." },
          { prop: "min / max / weekStartsOn / locale / today / size", type: "", note: "" },
        ]} />
      </DocBlock>

      <DocBlock id="otp" num="D / One-time code" title="One-time code"
        intro={<>Boxes over one real input, so paste, SMS autofill (<code>autocomplete="one-time-code"</code>), Backspace and screen readers behave as in a plain field. <code>onComplete</code> fires when the last box fills.</>}>
        <Demo name="dates/OTPDemo" layout="block" />
        <ApiTable rows={[
          { prop: "length / groups", type: "number / number[]", note: "Default 6; [3, 3] adds a divider." },
          { prop: "value / defaultValue / onChange / onComplete", type: "string", note: "" },
          { prop: "pattern", type: '"digits" | "alphanumeric"', note: "Other characters are dropped; letters go upper case." },
          { prop: "masked / invalid", type: "boolean", note: "Dots for a PIN; red boxes (Field's error sets it too)." },
        ]} />
      </DocBlock>
    </Container>
  );
}
