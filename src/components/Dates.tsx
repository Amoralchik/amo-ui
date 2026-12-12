import {
  useEffect, useId, useMemo, useRef, useState,
  type ComponentPropsWithRef, type KeyboardEvent, type ReactNode, type Ref,
} from "react";
import { DEFAULT_LOCALE } from "../format";
import type { AmoLabels } from "../labels";
import { cx, inlineKey } from "../utils";
import { useFieldProps } from "./Form";
import { Popover, type Align, type Side } from "./Overlay";
import { useWords } from "./Provider";

/* ============================================================
   Date helpers (local calendar dates; time of day is ignored)
   ============================================================ */
export interface DateRange { from: Date; to: Date }

const key = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const sameDay = (a: Date | null | undefined, b: Date | null | undefined) => !!a && !!b && key(a) === key(b);
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const addMonths = (d: Date, n: number) => {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), daysIn(first.getFullYear(), first.getMonth())));
};
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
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
  defaultMonth?: Date;
  onMonthChange?: (month: Date) => void;
  min?: Date;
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
  mode?: "single";
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date) => void;
}
export interface CalendarRangeProps extends CalendarBase {
  mode: "range";
  /** to is missing while the second click is pending. */
  value?: { from: Date; to?: Date } | null;
  defaultValue?: { from: Date; to?: Date } | null;
  onChange?: (range: { from: Date; to?: Date }) => void;
}
export type CalendarProps = CalendarSingleProps | CalendarRangeProps;

/**
 * Month grid with the ARIA grid keyboard: arrows move a day or a week, Home/End go to the week's
 * ends, PageUp/PageDown change month (Shift for a year), Enter or Space picks. Single dates or ranges.
 */
export function Calendar(props: CalendarProps) {
  const {
    month: monthProp, defaultMonth, onMonthChange, min, max, isDisabled, weekStartsOn = 1, locale: localeProp,
    numberOfMonths = 1, today: todayProp, className, mode: _mode, value: _value, defaultValue: _dv, onChange: _oc, ...rest
  } = props;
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

  const disabled = (d: Date) => (min && key(d) < key(min)) || (max && key(d) > key(max)) || !!isDisabled?.(d);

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
                              onPointerEnter={isRange && range && !range.to ? () => setHover(d) : undefined}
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
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date | null) => void;
  placeholder?: string;
  min?: Date;
  max?: Date;
  isDisabled?: (date: Date) => boolean;
  weekStartsOn?: 0 | 1 | 6;
  locale?: string;
  /** How the chosen date reads in the field. Default: "Dec 12" (year added when not this year). */
  format?: (date: Date) => string;
  /** Submits the date as YYYY-MM-DD under this name. */
  name?: string;
  size?: "sm" | "md";
  /** Show a "Clear" action in the panel. */
  clearable?: boolean;
  side?: Side;
  align?: Align;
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
  id: string;
  label: string;
  /** The range for a given today. */
  range: (today: Date) => DateRange;
}
export interface RangeValue extends DateRange {
  /** The preset it came from, if any. */
  preset?: string;
}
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

export interface RangePickerProps extends Omit<ComponentPropsWithRef<"button">, "value" | "defaultValue" | "onChange"> {
  value?: RangeValue;
  defaultValue?: RangeValue;
  onChange?: (value: RangeValue) => void;
  presets?: readonly RangePreset[];
  min?: Date;
  max?: Date;
  weekStartsOn?: 0 | 1 | 6;
  locale?: string;
  today?: Date;
  /** Shown when nothing is chosen. */
  placeholder?: string;
  /** Submits from/to as YYYY-MM-DD under `${name}_from` and `${name}_to`. */
  name?: string;
  size?: "sm" | "md";
  side?: Side;
  align?: Align;
}

/** Trigger ref that also feeds the caller's ref; after a pick, focus goes back to the field. */
function useTriggerFocus(outer: Ref<HTMLButtonElement> | undefined) {
  const node = useRef<HTMLButtonElement | null>(null);
  const ref = (el: HTMLButtonElement | null) => {
    node.current = el;
    if (typeof outer === "function") outer(el);
    else if (outer) (outer as { current: HTMLButtonElement | null }).current = el;
  };
  const refocus = () => requestAnimationFrame(() => node.current?.focus());
  return { ref, refocus };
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
 * The dashboard's date filter: presets as rows (a preset applies at once), a custom range
 * on a two-month calendar behind them. The field reads "Last 7 days" or "Dec 1 – 14".
 */
export function RangePicker(props: RangePickerProps) {
  const {
    value: valueProp, defaultValue, onChange, presets = DEFAULT_RANGE_PRESETS, min, max, weekStartsOn, locale: localeProp,
    today: todayProp, placeholder, name, size = "md", side, align, className, disabled, ref: outerRef, ...rest
  } = useFieldProps(props);
  const trigger = useTriggerFocus(outerRef);
  const today = useMemo(() => startOfDay(todayProp ?? new Date()), [todayProp]);
  const words = useWords();
  const t = words.labels.rangePicker;
  const locale = localeProp ?? words.locale;
  const [inner, setInner] = useState<RangeValue | undefined>(defaultValue);
  const value = valueProp ?? inner;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ from: Date; to?: Date } | null>(null);
  const narrow = useNarrow();
  useEffect(() => { if (open) setDraft(null); }, [open]);

  const commit = (v: RangeValue) => {
    if (valueProp === undefined) setInner(v);
    onChange?.(v);
    setOpen(false);
    trigger.refocus();
  };
  const preset = value?.preset ? presets.find((p) => p.id === value.preset) : undefined;
  const presetLabel = preset && presetText(preset, t);
  const text = value ? presetLabel ?? formatRange(value, locale, today) : null;
  const shownRange = draft ?? (value ? { from: value.from, to: value.to } : null);

  return (
    <>
      <Popover
        open={open}
        onOpenChange={setOpen}
        side={side}
        align={align}
        label={t.panel}
        flush
        className="amo-rangepicker__panel"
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
            {value && presetLabel && <span className="amo-rangepicker__dates">{formatRange(value, locale, today)}</span>}
          </button>
        }
      >
        <div className="amo-rangepicker">
          <ul role="list" className="amo-rangepicker__presets" aria-label={t.presets}>
            {presets.map((p) => {
              const on = value?.preset === p.id;
              return (
                <li key={p.id}>
                  <button type="button" aria-pressed={on} onClick={() => commit({ ...p.range(today), preset: p.id })}>
                    <span className="amo-rangepicker__check" aria-hidden="true">{on ? "✓" : ""}</span>
                    {presetText(p, t)}
                  </button>
                </li>
              );
            })}
          </ul>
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
              weekStartsOn={weekStartsOn}
              locale={locale}
              today={today}
            />
            <p className="amo-rangepicker__hint" aria-live="polite">
              {draft && !draft.to ? t.pickEnd(formatDate(draft.from, locale, today)) : t.pickRange}
            </p>
          </div>
        </div>
      </Popover>
      {name && value && (
        <>
          <input type="hidden" name={`${name}_from`} value={toISODate(value.from)} />
          <input type="hidden" name={`${name}_to`} value={toISODate(value.to)} />
        </>
      )}
    </>
  );
}

/* ============================================================
   One-time code input
   ============================================================ */
export interface InputOTPProps extends Omit<ComponentPropsWithRef<"input">, "value" | "defaultValue" | "onChange" | "size" | "pattern"> {
  /** Number of characters. Default 6. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Called once the last character is entered. */
  onComplete?: (value: string) => void;
  /** Which characters are allowed. Default "digits". */
  pattern?: "digits" | "alphanumeric";
  /** Split the boxes into groups, e.g. [3, 3] for "123 · 456". */
  groups?: readonly number[];
  /** Mask the characters (a PIN). */
  masked?: boolean;
  invalid?: boolean;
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
