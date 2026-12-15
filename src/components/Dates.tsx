import {
  useEffect, useId, useMemo, useRef, useState,
  type ComponentPropsWithRef, type KeyboardEvent, type ReactNode,
} from "react";
import { DEFAULT_LOCALE } from "../format";
import type { AmoLabels } from "../labels";
import { useTriggerFocus } from "../layer";
import { todayIn } from "../time-zone";
import { cx, inlineKey, roveFocus } from "../utils";
import { useFieldProps } from "./Form";
import { Popover, type Align, type Side } from "./Overlay";
import { useWords } from "./Provider";

/* ============================================================
   Date helpers (local calendar dates; time of day is ignored)
   ============================================================ */
export interface DateRange {
  /** The first day. */
  from: Date;
  /** The last day, included. */
  to: Date;
}

const key = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
/** Are both the same calendar day? Times don't matter. */
export const sameDay = (a: Date | null | undefined, b: Date | null | undefined) => !!a && !!b && key(a) === key(b);
/** Midnight of that day. */
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** That many days later, or earlier with a negative number. */
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
/** That many months later. The 31st becomes the last day of a shorter month. */
export const addMonths = (d: Date, n: number) => {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), daysIn(first.getFullYear(), first.getMonth())));
};
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const daysBetween = (a: Date, b: Date) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth();

/** "2026-12-12" for forms and URLs. */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** Parse "2026-12-12" as a local date; null if it isn't one. */
export function parseISODate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toISODate(d) === s.trim() ? d : null;
}

/** "Dec 12" in the current year, "Dec 12, 2025" otherwise. */
export function formatDate(d: Date, locale = DEFAULT_LOCALE, today = new Date()): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short", day: "numeric", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric",
  }).format(d);
}
/** "Dec 1 – 14", "Nov 28 – Dec 4", with the year only when it isn't this one. */
export function formatRange(r: DateRange, locale = DEFAULT_LOCALE, today = new Date()): string {
  if (sameDay(r.from, r.to)) return formatDate(r.from, locale, today);
  const yearNeeded = r.from.getFullYear() !== r.to.getFullYear() || r.to.getFullYear() !== today.getFullYear();
  const f = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: yearNeeded ? "numeric" : undefined });
  return f.formatRange ? f.formatRange(r.from, r.to) : `${f.format(r.from)} – ${f.format(r.to)}`;
}

/* ============================================================
   Calendar
   ============================================================ */
interface CalendarBase extends Omit<ComponentPropsWithRef<"div">, "onChange" | "defaultValue"> {
  /** First month shown. Controlled with onMonthChange, or set defaultMonth. */
  month?: Date;
  /** First month shown. Default: the one of the value, or of today. */
  defaultMonth?: Date;
  /** Called when another month is shown. */
  onMonthChange?: (month: Date) => void;
  /** Earliest day. */
  min?: Date;
  /** Latest day. */
  max?: Date;
  /** Days that can't be picked (weekends, booked days). */
  isDisabled?: (date: Date) => boolean;
  /** 0 Sunday, 1 Monday (default), 6 Saturday. */
  weekStartsOn?: 0 | 1 | 6;
  /** BCP 47 locale for month and day names. Default: the provider's, else "en-US". */
  locale?: string;
  /** Months side by side. Default 1. */
  numberOfMonths?: 1 | 2;
  /** Override "today" (tests, server time). */
  today?: Date;
}
export interface CalendarSingleProps extends CalendarBase {
  /** One day. The default. */
  mode?: "single";
  /** Controlled value. */
  value?: Date | null;
  /** First value, when uncontrolled. */
  defaultValue?: Date | null;
  /** Called with the day. */
  onChange?: (date: Date) => void;
}
export interface CalendarRangeProps extends CalendarBase {
  /** The first pick starts the range, the second ends it. */
  mode: "range";
  /** to is missing while the second click is pending. */
  value?: { from: Date; to?: Date } | null;
  /** First value, when uncontrolled. */
  defaultValue?: { from: Date; to?: Date } | null;
  /** Called after each pick. `to` is missing after the first one. */
  onChange?: (range: { from: Date; to?: Date }) => void;
  /** The longest range, in days. After the first pick, days further away can't be picked. */
  maxSpan?: number;
}
export type CalendarProps = CalendarSingleProps | CalendarRangeProps;

/**
 * Month grid with the ARIA grid keyboard: arrows move a day or a week, Home/End go to the week's
 * ends, PageUp/PageDown change month (Shift for a year), Enter or Space picks. Single dates or ranges.
 */
export function Calendar(props: CalendarProps) {
  const {
    month: monthProp, defaultMonth, onMonthChange, min, max, isDisabled, weekStartsOn = 1, locale: localeProp,
    numberOfMonths = 1, today: todayProp, className, mode: _mode, value: _value, defaultValue: _dv, onChange: _oc, maxSpan, ...rest
  } = props as CalendarProps & { maxSpan?: number };
  const words = useWords();
  const t = words.labels.calendar;
  const locale = localeProp ?? words.locale;
  const today = useMemo(() => startOfDay(todayProp ?? new Date()), [todayProp]);
  const isRange = props.mode === "range";

  // Selection (controlled or not)
  const [innerSingle, setInnerSingle] = useState<Date | null>(!isRange ? (props as CalendarSingleProps).defaultValue ?? null : null);
  const [innerRange, setInnerRange] = useState<{ from: Date; to?: Date } | null>(isRange ? (props as CalendarRangeProps).defaultValue ?? null : null);
  const single = !isRange ? ((props as CalendarSingleProps).value !== undefined ? (props as CalendarSingleProps).value ?? null : innerSingle) : null;
  const range = isRange ? ((props as CalendarRangeProps).value !== undefined ? (props as CalendarRangeProps).value ?? null : innerRange) : null;
  const anchorDate = single ?? range?.from ?? null;

  const clamp = (d: Date) => (min && key(d) < key(min) ? startOfDay(min) : max && key(d) > key(max) ? startOfDay(max) : d);
  const [innerMonth, setInnerMonth] = useState(() => startOfMonth(defaultMonth ?? anchorDate ?? today));
  const month = monthProp ? startOfMonth(monthProp) : innerMonth;
  const setMonth = (m: Date) => { const s = startOfMonth(m); if (!monthProp) setInnerMonth(s); onMonthChange?.(s); };

  const [focused, setFocused] = useState<Date>(() => clamp(anchorDate ?? today));
  const [hover, setHover] = useState<Date | null>(null);
  const moved = useRef(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const id = useId();

  // Keep the roving day inside the visible months.
  const firstIdx = monthIndex(month), lastIdx = firstIdx + numberOfMonths - 1;
  const fIdx = monthIndex(focused);
  const roving = fIdx < firstIdx || fIdx > lastIdx ? month : focused;

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${key(roving)}"]`)?.focus();
  });

  const disabled = (d: Date) => (min && key(d) < key(min)) || (max && key(d) > key(max)) || !!isDisabled?.(d)
    || (!!range && !range.to && maxSpan !== undefined && Math.abs(daysBetween(range.from, d)) >= maxSpan);

  const pick = (d: Date) => {
    if (disabled(d)) return;
    setFocused(d);
    if (!isRange) {
      if ((props as CalendarSingleProps).value === undefined) setInnerSingle(d);
      (props as CalendarSingleProps).onChange?.(d);
      return;
    }
    let next: { from: Date; to?: Date };
    if (!range || range.to) next = { from: d };
    else next = key(d) < key(range.from) ? { from: d, to: range.from } : { from: range.from, to: d };
    if ((props as CalendarRangeProps).value === undefined) setInnerRange(next);
    (props as CalendarRangeProps).onChange?.(next);
  };

  const moveTo = (d: Date) => {
    const c = clamp(d);
    moved.current = true;
    setFocused(c);
    const i = monthIndex(c);
    if (i < firstIdx) setMonth(c);
    else if (i > lastIdx) setMonth(addMonths(startOfMonth(c), -(numberOfMonths - 1)));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = roving;
    const dow = (d.getDay() - weekStartsOn + 7) % 7;
    const map: Record<string, () => Date> = {
      ArrowLeft: () => addDays(d, -1), ArrowRight: () => addDays(d, 1),
      ArrowUp: () => addDays(d, -7), ArrowDown: () => addDays(d, 7),
      Home: () => addDays(d, -dow), End: () => addDays(d, 6 - dow),
      PageUp: () => addMonths(d, e.shiftKey ? -12 : -1), PageDown: () => addMonths(d, e.shiftKey ? 12 : 1),
    };
    const f = map[inlineKey(e)];
    if (f) { e.preventDefault(); moveTo(f()); return; }
    if (e.key === "Enter" || e.key === " ") {
      if ((e.target as HTMLElement).dataset.day) { e.preventDefault(); pick(d); }
    }
  };

  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const weekdayLong = new Intl.DateTimeFormat(locale, { weekday: "long" });
  const caption = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const dayLabel = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  // "Mo", "Tu"; Arabic and Hebrew day names share their first letters, so those use the narrow form.
  const dayHead = (d: Date) => weekday.format(d).slice(0, 2);
  const headDays = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + ((weekStartsOn + i) % 7))); // Jan 1 2023 was a Sunday
  const narrow = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
  const short = new Set(headDays.map(dayHead)).size === 7;

  const inRange = (d: Date) => {
    if (!range) return false;
    const end = range.to ?? hover;
    if (!end) return false;
    const [a, b] = key(range.from) <= key(end) ? [range.from, end] : [end, range.from];
    return key(d) >= key(a) && key(d) <= key(b);
  };
  const rangeEnds = (): [Date | null, Date | null] => {
    if (!range) return [null, null];
    const end = range.to ?? hover ?? null;
    if (!end) return [range.from, null];
    return key(range.from) <= key(end) ? [range.from, end] : [end, range.from];
  };
  const [rStart, rEnd] = rangeEnds();

  const canPrev = !min || monthIndex(month) > monthIndex(min);
  const canNext = !max || lastIdx < monthIndex(max);

  const months = Array.from({ length: numberOfMonths }, (_, i) => addMonths(month, i));
  return (
    <div className={cx("amo-calendar", numberOfMonths === 2 && "amo-calendar--two", className)} {...rest}>
      <div ref={gridRef} className="amo-calendar__months" onKeyDown={onKey} onPointerLeave={() => setHover(null)}>
        {months.map((m, mi) => {
          const first = startOfMonth(m);
          const lead = (first.getDay() - weekStartsOn + 7) % 7;
          const total = daysIn(m.getFullYear(), m.getMonth());
          const cells: (Date | null)[] = [
            ...Array.from({ length: lead }, () => null),
            ...Array.from({ length: total }, (_, i) => new Date(m.getFullYear(), m.getMonth(), i + 1)),
          ];
          while (cells.length < 42) cells.push(null);
          const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
          const capId = `${id}-cap-${mi}`;
          return (
            <div key={mi} className="amo-calendar__month">
              <div className="amo-calendar__head">
                {mi === 0 ? (
                  <button type="button" className="amo-calendar__nav" aria-label={t.previousMonth} disabled={!canPrev} onClick={() => setMonth(addMonths(month, -1))}>
                    <span className="amo-mirror" aria-hidden="true">←</span>
                  </button>
                ) : <span />}
                <span id={capId} className="amo-calendar__caption" aria-live="polite">{caption.format(m)}</span>
                {mi === numberOfMonths - 1 ? (
                  <button type="button" className="amo-calendar__nav" aria-label={t.nextMonth} disabled={!canNext} onClick={() => setMonth(addMonths(month, 1))}>
                    <span className="amo-mirror" aria-hidden="true">→</span>
                  </button>
                ) : <span />}
              </div>
              <table role="grid" aria-labelledby={capId} className="amo-calendar__grid">
                <thead>
                  <tr>{headDays.map((d, i) => <th key={i} scope="col" abbr={weekdayLong.format(d)}>{short ? dayHead(d) : narrow.format(d)}</th>)}</tr>
                </thead>
                <tbody>
                  {weeks.map((week, wi) => (
                    <tr key={wi}>
                      {week.map((d, di) => {
                        if (!d) return <td key={di} role="gridcell" aria-hidden="true" />;
                        const off = disabled(d);
                        const selected = isRange ? !!rStart && inRange(d) : sameDay(d, single);
                        const isStart = isRange && sameDay(d, rStart);
                        const isEnd = isRange && sameDay(d, rEnd);
                        const tab = sameDay(d, roving);
                        return (
                          <td
                            key={di}
                            role="gridcell"
                            aria-selected={selected || undefined}
                            className={cx(
                              isRange && selected && "is-in-range",
                              isStart && "is-start",
                              isEnd && "is-end",
                              isRange && !range?.to && hover && selected && "is-preview",
                            )}
                          >
                            <button
                              type="button"
                              data-day={key(d)}
                              data-autofocus={tab || undefined}
                              tabIndex={tab ? 0 : -1}
                              aria-label={dayLabel.format(d)}
                              aria-current={sameDay(d, today) ? "date" : undefined}
                              aria-pressed={selected}
                              // aria-disabled, not disabled: blocked days stay focusable so the arrow keys can cross them.
                              aria-disabled={off || undefined}
                              className={cx("amo-calendar__day", (isRange ? isStart || isEnd : selected) && "is-selected", sameDay(d, today) && "is-today", off && isDisabled?.(d) && "is-blocked")}
                              onClick={() => pick(d)}
                              onFocus={() => { if (!sameDay(d, focused)) setFocused(d); }}
                              onPointerEnter={isRange && range && !range.to ? () => setHover(off ? null : d) : undefined}
                            >
                              {d.getDate()}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   Date picker: a field that opens a calendar
   ============================================================ */
export interface DatePickerProps extends Omit<ComponentPropsWithRef<"button">, "value" | "defaultValue" | "onChange"> {
  /** Controlled day. null means none. */
  value?: Date | null;
  /** First value, when uncontrolled. */
  defaultValue?: Date | null;
  /** Called with the day, or null when it was cleared. */
  onChange?: (date: Date | null) => void;
  /** Shown while it is empty. */
  placeholder?: string;
  /** Earliest day. */
  min?: Date;
  /** Latest day. */
  max?: Date;
  /** Days that can't be picked. */
  isDisabled?: (date: Date) => boolean;
  /** 0 Sunday, 1 Monday (default), 6 Saturday. */
  weekStartsOn?: 0 | 1 | 6;
  /** Language of names and formats. Default: the one of `AmoProvider`. */
  locale?: string;
  /** How the chosen date reads in the field. Default: "Dec 12" (year added when not this year). */
  format?: (date: Date) => string;
  /** Submits the date as YYYY-MM-DD under this name. */
  name?: string;
  /** How big it is. */
  size?: "sm" | "md";
  /** Show a "Clear" action in the panel. */
  clearable?: boolean;
  /** Preferred side of the trigger. Flips when there is no room. */
  side?: Side;
  /** Which edges line up with the trigger. */
  align?: Align;
  /** Override "today" (tests, server time). */
  today?: Date;
}

/** A select-style field with a calendar in a popover. Works inside Field (label, hint, error). */
export function DatePicker(props: DatePickerProps) {
  const {
    value: valueProp, defaultValue = null, onChange, placeholder, min, max, isDisabled, weekStartsOn, locale: localeProp,
    format, name, size = "md", clearable, side, align, today, className, disabled, ref: outerRef, ...rest
  } = useFieldProps(props);
  const trigger = useTriggerFocus(outerRef);
  const words = useWords();
  const t = words.labels.datePicker;
  const locale = localeProp ?? words.locale;
  const [inner, setInner] = useState<Date | null>(defaultValue);
  const value = valueProp !== undefined ? valueProp : inner;
  const [open, setOpen] = useState(false);
  const set = (d: Date | null) => {
    if (valueProp === undefined) setInner(d);
    onChange?.(d);
  };
  const text = value ? (format ? format(value) : formatDate(value, locale, today)) : null;
  return (
    <>
      <Popover
        open={open}
        onOpenChange={setOpen}
        side={side}
        align={align}
        label={t.panel}
        className="amo-datepicker__panel"
        trigger={
          <button
            ref={trigger.ref}
            type="button"
            disabled={disabled}
            className={cx("amo-select-trigger", size === "sm" && "amo-select-trigger--sm", "amo-datepicker", className)}
            {...rest}
          >
            <span className="amo-datepicker__glyph" aria-hidden="true" />
            <span className={cx("amo-select-trigger__value", !text && "amo-select-trigger__placeholder")}>{text ?? placeholder ?? t.placeholder}</span>
          </button>
        }
      >
        <Calendar
          value={value}
          onChange={(d) => { set(d); setOpen(false); trigger.refocus(); }}
          min={min}
          max={max}
          isDisabled={isDisabled}
          weekStartsOn={weekStartsOn}
          locale={locale}
          today={today}
        />
        {clearable && value && (
          <div className="amo-datepicker__foot">
            <button type="button" className="amo-link" onClick={() => { set(null); setOpen(false); trigger.refocus(); }}>{t.clear}</button>
          </div>
        )}
      </Popover>
      {name && <input type="hidden" name={name} value={value ? toISODate(value) : ""} />}
    </>
  );
}

/* ============================================================
   Range picker: presets plus a two-month calendar
   ============================================================ */
export interface RangePreset {
  /** Comes back as `preset` in the value. */
  id: string;
  /** The visible text. */
  label: string;
  /** The range for a given today. */
  range: (today: Date) => DateRange;
}
export interface RangeValue extends DateRange {
  /** The preset it came from, if any. */
  preset?: string;
  /** Set when it came from the "last N days" field: 45. Keep it to bring the range up to date later. */
  days?: number;
}
/** Everything there is: no bounds. A picker only gives this with `allTime`. */
export interface AllTime { from: null; to: null; preset: "all"; days?: undefined }
/** The value of a picker with `allTime` when everything is picked. */
export const ALL_TIME: AllTime = { from: null, to: null, preset: "all" };
/** Today, last 7, 30 and 90 days (each including today). */
export const DEFAULT_RANGE_PRESETS: readonly RangePreset[] = [
  { id: "today", label: "Today", range: (t) => ({ from: t, to: t }) },
  { id: "7d", label: "Last 7 days", range: (t) => ({ from: addDays(t, -6), to: t }) },
  { id: "30d", label: "Last 30 days", range: (t) => ({ from: addDays(t, -29), to: t }) },
  { id: "90d", label: "Last 90 days", range: (t) => ({ from: addDays(t, -89), to: t }) },
];
/** The built-in presets follow the labels; an app's own keep the text they came with. */
const presetText = (p: RangePreset, t: AmoLabels["rangePicker"]) =>
  [t.today, t.last7Days, t.last30Days, t.last90Days][DEFAULT_RANGE_PRESETS.indexOf(p)] ?? p.label;

interface RangePickerBase extends Omit<ComponentPropsWithRef<"button">, "value" | "defaultValue" | "onChange"> {
  /** Default: today, and the last 7, 30 and 90 days. */
  presets?: readonly RangePreset[];
  /**
   * "field": a button that opens a panel with the presets and the calendar. "inline": the presets as pills, and one
   * more for a custom range. `ref` is then that last pill, and other props go to the group around them: give it an
   * `aria-label`. Default "field".
   */
  variant?: "field" | "inline";
  /** Adds a field for "last N days" under the calendar. The number is its upper limit. */
  lastDays?: number;
  /** The longest custom range, in days. Presets are yours to choose and are not limited. */
  maxSpan?: number;
  /** The zone "today" is taken from: "UTC", "Europe/Kyiv". Default: the user's. `rangeBounds()` turns a range into moments in a zone. */
  timeZone?: string;
  /** Earliest day. */
  min?: Date;
  /** Latest day. */
  max?: Date;
  /** 0 Sunday, 1 Monday (default), 6 Saturday. */
  weekStartsOn?: 0 | 1 | 6;
  /** Language of names and formats. Default: the one of `AmoProvider`. */
  locale?: string;
  /** Override "today" (tests, server time). Wins over `timeZone`. */
  today?: Date;
  /** Shown when nothing is chosen. */
  placeholder?: string;
  /** Submits from/to as YYYY-MM-DD under `${name}_from` and `${name}_to`. For all time both are empty. */
  name?: string;
  /** How big it is. */
  size?: "sm" | "md";
  /** Preferred side of the trigger. Flips when there is no room. */
  side?: Side;
  /** Which edges line up with the trigger. */
  align?: Align;
}
export interface RangePickerProps extends RangePickerBase {
  allTime?: false;
  /** Controlled value. */
  value?: RangeValue;
  /** First value, when uncontrolled. */
  defaultValue?: RangeValue;
  /** Called with the new value. */
  onChange?: (value: RangeValue) => void;
}
export interface RangePickerAllTimeProps extends RangePickerBase {
  /** Adds "All time" after the presets. Its value is `ALL_TIME`, with `from` and `to` null. */
  allTime: true;
  value?: RangeValue | AllTime;
  defaultValue?: RangeValue | AllTime;
  onChange?: (value: RangeValue | AllTime) => void;
}

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 840px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

/**
 * The dashboard's date filter: presets (a preset applies at once) and a custom range on a calendar.
 * As a field it reads "Last 7 days" or "Dec 1 – 14" and opens a panel. Inline, the presets are pills
 * on the page, and only a custom range opens one.
 */
export function RangePicker(props: RangePickerProps | RangePickerAllTimeProps) {
  const {
    value: valueProp, defaultValue, onChange: change, presets = DEFAULT_RANGE_PRESETS, min, max, weekStartsOn, locale: localeProp,
    today: todayProp, timeZone, placeholder, name, size = "md", variant = "field", allTime, lastDays, maxSpan, side, align,
    className, disabled, ref: outerRef, ...rest
  } = useFieldProps(props);
  type Value = RangeValue | AllTime;
  const onChange = change as ((value: Value) => void) | undefined;
  const trigger = useTriggerFocus(outerRef);
  // Read on every render and click: a dashboard may stay open past midnight.
  const dayNow = () => startOfDay(todayProp ?? todayIn(timeZone));
  const today = dayNow();
  const words = useWords();
  const t = words.labels.rangePicker;
  const locale = localeProp ?? words.locale;
  const [inner, setInner] = useState<Value | undefined>(defaultValue);
  const value = valueProp ?? inner;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ from: Date; to?: Date } | null>(null);
  const narrow = useNarrow();
  useEffect(() => { if (open) setDraft(null); }, [open]);

  const commit = (v: Value, refocus = true) => {
    if (valueProp === undefined) setInner(v);
    onChange?.(v);
    setOpen(false);
    if (refocus) trigger.refocus();
  };
  const commitDays = (days: number) => {
    const day = dayNow();
    const to = max && key(max) < key(day) ? startOfDay(max) : day;
    const range = { from: addDays(to, 1 - days), to };
    const same = presets.find((p) => { const r = p.range(day); return sameDay(r.from, range.from) && sameDay(r.to, range.to); });
    commit(same ? { ...range, preset: same.id } : { ...range, days });
  };
  const choices = [
    ...presets.map((p) => ({ id: p.id, text: presetText(p, t), value: (): Value => ({ ...p.range(dayNow()), preset: p.id }) })),
    ...(allTime ? [{ id: ALL_TIME.preset, text: t.allTime, value: (): Value => ALL_TIME }] : []),
  ];
  const chosen = value?.preset !== undefined ? choices.findIndex((c) => c.id === value.preset) : -1;
  const dates = value && value.from ? formatRange(value, locale, today) : null;
  const named = chosen >= 0 ? choices[chosen]!.text : value?.days !== undefined ? t.lastDays(value.days) : undefined;
  const shownRange = draft ?? (value && value.from ? { from: value.from, to: value.to } : null);
  const dayLimit = lastDays === undefined ? 0 : Math.max(1, Math.min(
    lastDays, maxSpan ?? Infinity, min ? daysBetween(min, max && key(max) < key(today) ? max : today) + 1 : Infinity,
  ));

  const hint = draft && !draft.to ? t.pickEnd(formatDate(draft.from, locale, today)) : t.pickRange;
  const custom = (
    <div className="amo-rangepicker__custom">
      <Calendar
        mode="range"
        numberOfMonths={narrow ? 1 : 2}
        value={shownRange}
        defaultMonth={addMonths(value?.to ?? today, narrow ? 0 : -1)}
        onChange={(r) => {
          if (r.to) commit({ from: r.from, to: r.to });
          else setDraft(r);
        }}
        min={min}
        max={max}
        maxSpan={maxSpan}
        weekStartsOn={weekStartsOn}
        locale={locale}
        today={today}
      />
      <p className="amo-rangepicker__hint" aria-live="polite">{maxSpan === undefined ? hint : `${hint}. ${t.upTo(maxSpan)}`}</p>
      {dayLimit > 0 && <LastDays limit={dayLimit} value={value?.days} onApply={commitDays} />}
    </div>
  );
  const panel = { open, onOpenChange: setOpen, side, align, label: t.panel, flush: true, className: "amo-rangepicker__panel" };
  // Both empty: all time. Not there at all: nothing chosen.
  const fields = name && value && (
    <>
      <input type="hidden" name={`${name}_from`} value={value.from ? toISODate(value.from) : ""} />
      <input type="hidden" name={`${name}_to`} value={value.to ? toISODate(value.to) : ""} />
    </>
  );

  const [stop, setStop] = useState<number | null>(null);
  if (variant === "inline") {
    const isCustom = value !== undefined && chosen < 0;
    const tabStop = stop ?? (isCustom ? choices.length : Math.max(0, chosen));
    const pill = (i: number, on: boolean) => ({
      type: "button" as const, disabled, tabIndex: i === tabStop ? 0 : -1, "aria-pressed": on, onFocus: () => setStop(i),
      className: cx("amo-toggle", size === "sm" && "amo-toggle--sm"),
    });
    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
      (rest.onKeyDown as ((e: KeyboardEvent) => void) | undefined)?.(e);
      if (e.defaultPrevented) return;
      roveFocus(e, [...e.currentTarget.querySelectorAll<HTMLElement>(":scope > button")]);
    };
    const { "aria-invalid": _invalid, required: _required, ...group } = rest as typeof rest & { required?: boolean };
    const customText = isCustom ? named ?? dates : null;
    return (
      <>
        <div
          role="group"
          className={cx("amo-toggle-group amo-toggle-group--pills amo-rangepills", className)}
          {...(group as ComponentPropsWithRef<"div">)}
          onKeyDown={onKeyDown}
        >
          {choices.map((c, i) => (
            <button key={c.id} {...pill(i, i === chosen)} onClick={() => commit(c.value(), false)}>{c.text}</button>
          ))}
          <Popover
            {...panel}
            trigger={
              <button ref={trigger.ref} aria-label={customText ? `${t.custom}: ${customText}` : undefined} {...pill(choices.length, isCustom)}>
                <span className="amo-datepicker__glyph" aria-hidden="true" />
                {customText ?? t.custom}
              </button>
            }
          >
            {custom}
          </Popover>
        </div>
        {fields}
      </>
    );
  }

  const text = named ?? dates;
  return (
    <>
      <Popover
        {...panel}
        trigger={
          <button
            ref={trigger.ref}
            type="button"
            disabled={disabled}
            className={cx("amo-select-trigger", size === "sm" && "amo-select-trigger--sm", "amo-datepicker", className)}
            {...rest}
          >
            <span className="amo-datepicker__glyph" aria-hidden="true" />
            <span className={cx("amo-select-trigger__value", !text && "amo-select-trigger__placeholder")}>{text ?? placeholder ?? t.placeholder}</span>
            {named !== undefined && dates && <span className="amo-rangepicker__dates">{dates}</span>}
          </button>
        }
      >
        <div className="amo-rangepicker">
          <ul role="list" className="amo-rangepicker__presets" aria-label={t.presets}>
            {choices.map((c, i) => (
              <li key={c.id}>
                <button type="button" aria-pressed={i === chosen} onClick={() => commit(c.value())}>
                  <span className="amo-rangepicker__check" aria-hidden="true">{i === chosen ? "✓" : ""}</span>
                  {c.text}
                </button>
              </li>
            ))}
          </ul>
          {custom}
        </div>
      </Popover>
      {fields}
    </>
  );
}

/** "Last N days" under the calendar. Not a <form>: the picker may stand in one. */
function LastDays({ limit, value, onApply }: { limit: number; value: number | undefined; onApply: (days: number) => void }) {
  const { rangePicker: t } = useWords().labels;
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const [wrong, setWrong] = useState(false);
  const id = useId();
  const apply = () => {
    const days = Number(text);
    if (days >= 1 && days <= limit) onApply(days);
    else setWrong(true);
  };
  return (
    <div className="amo-rangepicker__days">
      <label htmlFor={id} className="amo-field__label">{t.daysField}</label>
      {/* Not type="number": an invalid one would silently block the form around the picker. */}
      <input
        id={id}
        className="amo-input amo-input--sm"
        inputMode="numeric"
        autoComplete="off"
        value={text}
        aria-invalid={wrong || undefined}
        aria-describedby={`${id}-limit`}
        onChange={(e) => { setText(e.target.value.replace(/\D/g, "").slice(0, 5)); setWrong(false); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }}
      />
      <button type="button" className="amo-btn amo-btn--sm" onClick={apply}>{t.apply}</button>
      {/* Starts with a number, so its direction comes from the words. */}
      <span id={`${id}-limit`} dir="auto" className={cx("amo-rangepicker__limit", wrong && "is-wrong")} role={wrong ? "alert" : undefined}>{t.daysLimit(limit)}</span>
    </div>
  );
}

/* ============================================================
   One-time code input
   ============================================================ */
export interface InputOTPProps extends Omit<ComponentPropsWithRef<"input">, "value" | "defaultValue" | "onChange" | "size" | "pattern"> {
  /** Number of characters. Default 6. */
  length?: number;
  /** Controlled value. */
  value?: string;
  /** First value, when uncontrolled. */
  defaultValue?: string;
  /** Called with what has been typed so far. */
  onChange?: (value: string) => void;
  /** Called once the last character is entered. */
  onComplete?: (value: string) => void;
  /** Which characters are allowed. Default "digits". */
  pattern?: "digits" | "alphanumeric";
  /** Split the boxes into groups, e.g. [3, 3] for "123 · 456". */
  groups?: readonly number[];
  /** Mask the characters (a PIN). */
  masked?: boolean;
  /** Red boxes. An error on `Field` does this too. */
  invalid?: boolean;
  /** Name of the input, outside a `Field`. */
  label?: ReactNode;
}

/**
 * Boxes for a verification code, backed by one real input: paste, autofill
 * (autocomplete="one-time-code"), Backspace and screen readers all work as in a plain field.
 */
export function InputOTP(props: InputOTPProps) {
  const {
    length = 6, value: valueProp, defaultValue = "", onChange, onComplete, pattern = "digits", groups, masked, invalid,
    label, className, onFocus, onBlur, onSelect, disabled, ...rest
  } = useFieldProps(props);
  const { otp } = useWords().labels;
  const [inner, setInner] = useState(defaultValue);
  const value = (valueProp ?? inner).slice(0, length);
  const [focus, setFocus] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const inField = props.id === undefined && rest.id !== undefined;
  // Field's error arrives as aria-invalid; it turns the boxes red as well.
  const isInvalid = !!invalid || (!!rest["aria-invalid"] && rest["aria-invalid"] !== "false");
  const clean = (s: string) => (pattern === "digits" ? s.replace(/\D/g, "") : s.replace(/[^a-z0-9]/gi, "").toUpperCase()).slice(0, length);

  const set = (s: string) => {
    const next = clean(s);
    if (valueProp === undefined) setInner(next);
    onChange?.(next);
    if (next.length === length && next !== value) onComplete?.(next);
  };
  const sizes = groups && groups.reduce((a, b) => a + b, 0) === length ? groups : [length];
  let at = 0;
  const active = focus ? Math.min(value.length, length - 1) : -1;
  // The caret stays at the end: typing appends, Backspace removes the last character, whatever box was clicked.
  const pinCaret = (el: HTMLInputElement) => {
    const end = el.value.length;
    if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end);
  };
  return (
    <div className={cx("amo-otp", isInvalid && "amo-otp--invalid", disabled && "amo-otp--disabled", className)}>
      <input
        ref={ref}
        className="amo-otp__input"
        value={value}
        inputMode={pattern === "digits" ? "numeric" : "text"}
        autoComplete="one-time-code"
        autoCapitalize={pattern === "digits" ? "off" : "characters"}
        spellCheck={false}
        maxLength={length}
        aria-invalid={isInvalid || undefined}
        // Inside a Field the <label> names it; alone it needs a name of its own.
        aria-label={typeof label === "string" ? label : rest["aria-label"] ?? (inField ? undefined : otp.label(length))}
        disabled={disabled}
        onChange={(e) => set(e.target.value)}
        onFocus={(e) => {
          onFocus?.(e);
          setFocus(true);
          requestAnimationFrame(() => ref.current && pinCaret(ref.current));
        }}
        onBlur={(e) => { onBlur?.(e); setFocus(false); }}
        onSelect={(e) => { onSelect?.(e); pinCaret(e.currentTarget); }}
        onPointerUp={(e) => pinCaret(e.currentTarget)}
        {...rest}
      />
      <div className="amo-otp__slots" aria-hidden="true">
        {sizes.map((n, gi) => {
          const group = Array.from({ length: n }, (_, i) => at + i);
          at += n;
          return (
            <span key={gi} className="amo-otp__group">
              {gi > 0 && <span className="amo-otp__sep" />}
              {group.map((i) => {
                const ch = value[i];
                return (
                  <span key={i} className={cx("amo-otp__slot", i === active && "is-active", ch !== undefined && "is-filled")}>
                    {ch !== undefined ? (masked ? "•" : ch) : i === active ? <span className="amo-otp__caret" /> : null}
                  </span>
                );
              })}
            </span>
          );
        })}
      </div>
    </div>
  );
}
