import { DEFAULT_LOCALE, formatNumber } from "./format";

/** The next round step at or above `raw`: 1, 2, 2.5 or 5 × 10ⁿ. */
function niceStep(raw: number): number {
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  return (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
}

/** A round step that is also a whole number: never under 1, and 2.5 becomes 5. */
const wholeStep = (step: number) => (Number.isInteger(step) ? step : step < 1 ? 1 : niceStep(step * 1.01));

/** How `niceTicks()` divides its range. */
export interface NiceTicksOptions {
  /** About how many steps. Default 4. */
  count?: number;
  /** Whole numbers only, for counts: steps of 1, 2, 5, 10… and never 0.25. */
  integer?: boolean;
}

/** Round axis ticks covering [lo, hi]: steps of 1, 2, 2.5 or 5 × 10ⁿ. Pass `{ integer: true }` for counts. */
export function niceTicks(lo: number, hi: number, options: number | NiceTicksOptions = 4): number[] {
  const { count = 4, integer = false } = typeof options === "number" ? { count: options } : options;
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (hi === lo) hi = lo + (lo === 0 ? 1 : Math.abs(lo));
  const raw = niceStep((hi - lo) / Math.max(1, count));
  const step = integer ? wholeStep(raw) : raw;
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const out: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) out.push(Math.round(v / step) * step);
  return out;
}

/**
 * @internal Ticks for a second axis that fall on the gridlines of the first. When both scales contain
 * zero, the two zeros share a line, so the first axis may need one more step on either side.
 */
export function alignTicks(first: readonly number[], lo: number, hi: number, integer = false): [number[], number[]] {
  const round = (step: number) => (integer ? wholeStep(step) : step);
  let start = [...first];
  const step = start.length > 1 ? start[1]! - start[0]! : 1;
  if (hi === lo) hi = lo + (lo === 0 ? 1 : Math.abs(lo));
  if (lo <= 0 && hi >= 0 && start.includes(0)) {
    if (lo < 0 && start[0] === 0) start = [-step, ...start];
    if (hi > 0 && start.at(-1) === 0) start.push(step);
    const below = start.indexOf(0), above = start.length - 1 - below;
    const s = round(niceStep(Math.max(above ? hi / above : 0, below ? -lo / below : 0)));
    return [start, start.map((_, i) => (i - below) * s)];
  }
  const n = Math.max(1, start.length - 1);
  let s = round(niceStep((hi - lo) / n));
  while (Math.floor(lo / s) * s + n * s < hi) s = round(niceStep(s * 1.01));
  const from = Math.floor(lo / s);
  return [start, start.map((_, i) => (from + i) * s)];
}

/**
 * @internal An SVG path through points that run left to right. "smooth" is a monotone cubic
 * (Steffen, 1990): it passes through every point and never rises above or dips below the values
 * on either side, so a line at zero stays at zero.
 */
export function linePath(points: readonly (readonly [x: number, y: number])[], curve: "linear" | "smooth" = "linear"): string {
  if (curve === "linear" || points.length < 3) return points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");
  const last = points.length - 1;
  const width = (i: number) => points[i + 1]![0] - points[i]![0];
  const slope = (i: number) => (points[i + 1]![1] - points[i]![1]) / width(i);
  const inner = (i: number) => {
    const a = slope(i - 1), b = slope(i);
    if (a * b <= 0) return 0; // a peak, a valley or a flat stretch
    const mean = (a * width(i) + b * width(i - 1)) / (width(i - 1) + width(i));
    return Math.sign(a) * Math.min(Math.abs(a), Math.abs(b), Math.abs(mean) / 2) * 2;
  };
  const tangent = points.map((_, i) => (i === 0 || i === last ? 0 : inner(i)));
  // The ends bend toward their neighbor, without passing it.
  const outer = (s: number, next: number) => { const t = (3 * s - next) / 2; return t * s <= 0 ? 0 : t; };
  tangent[0] = outer(slope(0), tangent[1]!);
  tangent[last] = outer(slope(last - 1), tangent[last - 1]!);
  const round = (v: number) => Math.round(v * 100) / 100;
  return points.map(([x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = points[i - 1]!, third = (x - px) / 3;
    return `C${round(px + third)},${round(py + tangent[i - 1]! * third)},${round(x - third)},${round(y - tangent[i]! * third)},${x},${y}`;
  }).join("");
}

/** What a duration is counted in. */
export type DurationUnit = "ms" | "s" | "min" | "h";
const SECONDS: Record<DurationUnit, number> = { ms: 0.001, s: 1, min: 60, h: 3600 };
const MIN = 60, HOUR = 3600, DAY = 86400;
/** Past a week, days step by 1, 2 or 5 × 10ⁿ: 10d, 20d, 50d, never 25d. */
function daySteps(raw: number): number {
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  return Math.max(1, (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag);
}
const STEPS = [1, 2, 5, 10, 15, 30, MIN, 2 * MIN, 5 * MIN, 10 * MIN, 15 * MIN, 30 * MIN, HOUR, 2 * HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 2 * DAY, 7 * DAY];

/**
 * Axis ticks for durations, on steps people count in: 15m, 1h, 6h, 1d, then 10d, 20d, 50d. Say what your numbers count,
 * and print them with `formatDuration()`.
 *
 * ```tsx
 * <LineChart yTicks={(max) => durationTicks(max, "min")} yFormat={(v) => formatDuration(v, "min")} … />
 * ```
 */
export function durationTicks(max: number, unit: DurationUnit = "s"): number[] {
  const per = SECONDS[unit];
  const top = max * per;
  if (!(top > 0) || !Number.isFinite(top)) return [0, 1];
  if (top < 1) return niceTicks(0, max);
  const step = STEPS.find((s) => top / s <= 4) ?? daySteps(top / 4 / DAY) * DAY;
  return Array.from({ length: Math.ceil(top / step - 1e-9) + 1 }, (_, i) => (i * step) / per);
}

const UNITS = [["day", DAY], ["hour", HOUR], ["minute", MIN], ["second", 1]] as const;
/** A duration in its two largest units: "45m", "13h 30m", "2d". Pass a locale to translate the units. */
export function formatDuration(value: number, unit: DurationUnit = "s", locale = DEFAULT_LOCALE): string {
  const print = (n: number, name: string) =>
    formatNumber(n, locale, { style: "unit", unit: name, unitDisplay: "narrow", maximumFractionDigits: 0 });
  const size = Math.abs(value) * SECONDS[unit], sign = value < 0 ? -1 : 1;
  if (size > 0 && size < 1) return print(sign * size * 1000, "millisecond");
  const seconds = Math.round(size);
  const largest = UNITS.findIndex(([, s]) => seconds >= s);
  if (largest < 0) return print(0, "second");
  // Round to the smaller of the two units first, so 59m 59.9s becomes 1h and not 59m 60s.
  const small = UNITS[largest + 1]?.[1] ?? 1;
  const total = Math.round(seconds / small) * small;
  const at = UNITS.findIndex(([, s]) => total >= s);
  const [name, big] = UNITS[at]!;
  const next = UNITS[at + 1];
  const left = next ? Math.round((total % big) / next[1]) : 0;
  return print(sign * Math.floor(total / big), name) + (next && left ? ` ${print(left, next[0])}` : "");
}

/**
 * Put two periods on one axis: the first day of one above the first day of the other, and so on.
 * Each row is a row of `current` plus the same row of `previous`, with `previous_` before its keys.
 * Name the earlier date with `x` on the series, so the tooltip shows both.
 *
 * ```tsx
 * <LineChart
 *   label="Messages, this week and last week" x="day" data={alignPeriods(thisWeek, lastWeek)}
 *   series={[
 *     { key: "messages", label: "This week", color: "accent" },
 *     { key: "previous_messages", label: "Last week", x: "previous_day", dashed: true },
 *   ]}
 * />
 * ```
 *
 * If one period is longer, the other has a gap at the end.
 */
export function alignPeriods(current: readonly object[], previous: readonly object[]): Record<string, unknown>[] {
  return Array.from({ length: Math.max(current.length, previous.length) }, (_, i) => ({
    ...current[i],
    ...Object.fromEntries(Object.entries(previous[i] ?? {}).map(([key, value]) => [`previous_${key}`, value])),
  }));
}
