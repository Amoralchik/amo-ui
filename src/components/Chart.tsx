import {
  memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode,
} from "react";
import { alignTicks, linePath, niceTicks } from "../chart-math";
import { formatNumber, formatPercent } from "../format";
import { rectOf, useLayer } from "../layer";
import { useLink } from "../link";
import { place, type PlaceOptions } from "../position";
import { cx, inlineKey, isolate } from "../utils";
import { useWords } from "./Provider";

/* ============================================================
   Shared: colors, numbers, scales, size
   ============================================================ */

/** A categorical slot (1–8), "accent", or any CSS color. */
export type ChartColor = number | "accent" | (string & {});
export interface ChartSeries {
  /** Key of the value in each data row. */
  key: string;
  /** Name in the legend, the tooltip and the data table. */
  label: string;
  /** Default: the next categorical slot; a lone series is ink. */
  color?: ChartColor;
  /** Draw the line dashed, e.g. for an earlier period. Lines only. */
  dashed?: boolean;
  /** Key of this series' own x value, shown beside its name. See `alignPeriods()`. */
  x?: string;
  /**
   * How this series' values are written in the tooltip, the keyboard readout and the data table, e.g. leaves
   * stored as negative numbers: `(v) => \`${-v} left\``. The axis keeps its own format. Default: the axis format.
   */
  format?: (value: number) => string;
  /** Lines only: the fill under this line, over the chart's `area`. `false` leaves a dashed comparison line unfilled. */
  area?: boolean | "gradient";
  /**
   * Key of the series this one belongs to, such as an average line that goes with its bars. With `toggleable`,
   * it has no legend button of its own and turns on and off with that series.
   */
  of?: string;
}
export type ChartRow = Record<string, unknown>;

const slot = (n: number) => `var(--amo-chart-${((n - 1) % 8) + 1})`;
const cssColor = (c: ChartColor): string => (typeof c === "number" ? slot(c) : c === "accent" ? "var(--amo-chart-accent)" : c);
const resolveColor = (c: ChartColor | undefined, index: number, total: number) =>
  c === undefined ? (total === 1 ? "var(--amo-chart-ink)" : slot(index + 1)) : cssColor(c);
/** Text color for a fill: the chart colors have a matching one, any other color gets white. */
const textOn = (fill: string) => (fill.startsWith("var(--amo-chart-") ? fill.replace("--amo-chart-", "--amo-on-chart-") : "#ffffff");

const FULL = { maximumFractionDigits: 2 };
const COMPACT = { notation: "compact", maximumFractionDigits: 1 } as const;
/** Full under 10,000 (1,284), compact above (12.9K). Pass the axis maximum to keep one style per axis. */
export function formatValue(n: number, scaleMax = Math.abs(n), locale?: string): string {
  return formatNumber(n, locale, Math.abs(scaleMax) >= 10000 ? COMPACT : FULL);
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Width of an element, kept current. Renders at `fallback` first (and on the server). */
function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(Math.round(el.clientWidth) || fallback);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => { if (e) setW(Math.round(e.contentRect.width)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fallback]);
  return [ref, w] as const;
}

/** Which x labels to print: every nth, plus the last. `clear` is how many points the last one needs before it. */
function labelIndexes(n: number, every: number, clear: number): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < n; i += every) if (n - 1 - i >= Math.max(every * 0.6, clear) || i === 0) out.add(i);
  if (n > 0) out.add(n - 1);
  return out;
}

/** Approximate width of an 11px mono axis label. */
const textW = (s: string) => s.length * 6.7;

/* ============================================================
   Legend, tooltip, table
   ============================================================ */
export interface ChartLegendItem {
  /** Name of the series. */
  label: ReactNode;
  /** Any CSS color. */
  color: string;
  /** Shape of the key. Default "rect". */
  kind?: "line" | "rect";
  /** For a dashed line. */
  dashed?: boolean;
}
const Key = ({ color, kind, dashed }: Omit<ChartLegendItem, "label">) => (
  <span
    className={cx("amo-chart-key", kind === "line" && "amo-chart-key--line", dashed && "amo-chart-key--dashed")}
    style={{ "--key": color } as CSSProperties}
    aria-hidden="true"
  />
);
/** Keys for two or more series. Text stays in ink; the mark beside it carries the color. */
export function ChartLegend({ items, className, ...rest }: {
  /** One per series, in order. */
  items: readonly ChartLegendItem[];
} & ComponentPropsWithRef<"ul">) {
  return (
    <ul role="list" className={cx("amo-chart-legend", className)} {...rest}>
      {items.map((it, i) => (
        <li key={i}>
          <Key color={it.color} kind={it.kind} dashed={it.dashed} />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

interface LegendKey extends ChartLegendItem { id: string }
/** The same keys as buttons that turn series on and off. */
function ToggleLegend({ label, items, isOn, onToggle }: {
  label: string; items: readonly LegendKey[]; isOn: (id: string) => boolean; onToggle: (id: string) => void;
}) {
  return (
    <div className="amo-chart-legend amo-chart-legend--toggle" role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" className="amo-chart-toggle" aria-pressed={isOn(it.id)} onClick={() => onToggle(it.id)}>
          <Key color={it.color} kind={it.kind} dashed={it.dashed} />
          {it.label}
        </button>
      ))}
    </div>
  );
}

interface TipRow { label: string; note: string; value: string; color?: string; kind?: "line" | "rect"; dashed?: boolean }
/** How the readout says a row: a row of your own without a label is a phrase on its own. */
const readRow = (r: TipRow) => (r.label ? `${r.label}${r.note && ` (${r.note})`} ${r.value}` : r.value);
/** Puts a tooltip `gap` beside x, on the side with more room, and keeps it between 0 and `width`. */
function useBeside(x: number, width: number, gap: number) {
  const ref = useRef<HTMLDivElement>(null);
  // After every render: other values make it wider or narrower.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    el.style.left = `${Math.max(0, Math.min(width - w, x > width * 0.6 ? x - gap - w : x + gap))}px`;
  });
  return ref;
}
function Tooltip({ x, y, width, title, rows }: { x: number; y: number; width: number; title: string; rows: TipRow[] }) {
  const ref = useBeside(x, width, 12);
  return (
    <div ref={ref} className="amo-chart-tip" style={{ top: y }} aria-hidden="true">
      <span className="amo-chart-tip__title">{title}</span>
      {rows.map((r, i) => (!r.label ? (
        <span key={i} className="amo-chart-tip__row">{isolate(r.value)}</span>
      ) : (
        <span key={i} className="amo-chart-tip__row">
          {/* A row of your own has no mark: an empty one keeps its value in line with the others. */}
          <Key color={r.color ?? "transparent"} kind={r.kind} dashed={r.dashed} />
          <strong>{isolate(r.value)}</strong>
          <span>{r.label}</span>
          {r.note && <span className="amo-chart-tip__note">{r.note}</span>}
        </span>
      )))}
    </div>
  );
}

/** A tooltip in the top layer, for charts too small to hold one. It stays beside `mark()`, which may move between renders. */
function FloatingTip({ mark, inside, onDismiss, side = "top", title, children }: {
  mark: () => Element | null | undefined; inside: () => Element | null; onDismiss: () => void; side?: "top" | "bottom"; title: string; children: ReactNode;
}) {
  const where: PlaceOptions = { side, align: "center", offset: 10 };
  const ref = useRef<HTMLSpanElement>(null);
  const latest = useRef(mark);
  latest.current = mark;
  const anchor = () => rectOf(latest.current());
  useLayer({ open: true, floating: ref, anchor, inside: () => [inside()], onDismiss, ...where });
  useLayoutEffect(() => {
    const at = anchor();
    if (at && ref.current) place(at, ref.current, where);
  });
  return (
    <span ref={ref} popover="manual" className="amo-chart-tip amo-chart-tip--floating" aria-hidden="true">
      <span className="amo-chart-tip__title">{title}</span>
      <span className="amo-chart-tip__row">{children}</span>
    </span>
  );
}

interface TableData {
  caption: string;
  head: string[];
  rows: string[][];
  /** Reference lines: a name and a value each. */
  foot?: string[][];
  visible?: boolean;
}
const sameRow = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
const sameRows = (a: readonly string[][] = [], b: readonly string[][] = []) => a.length === b.length && a.every((row, i) => sameRow(row, b[i]!));
const sameTable = (a: TableData, b: TableData) =>
  a.caption === b.caption && a.visible === b.visible && sameRow(a.head, b.head) && sameRows(a.rows, b.rows) && sameRows(a.foot, b.foot);
/** Compares the text, so a refetch with the same values renders nothing. */
const DataTable = /* @__PURE__ */ memo(function DataTable({ caption, head, rows, foot = [], visible }: TableData) {
  const { labels: t } = useWords();
  const table = (
    <table className="amo-chart-table">
      <caption className={visible ? "amo-sr-only" : undefined}>{caption}</caption>
      <thead><tr>{head.map((h, i) => (h ? <th key={i} scope="col">{h}</th> : <td key={i} />))}</tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{isolate(c)}</td>))}</tr>
        ))}
      </tbody>
      {foot.length > 0 && (
        <tfoot>{foot.map(([name, value], i) => <tr key={i}><th scope="row">{name}</th><td colSpan={head.length - 1}>{isolate(value)}</td></tr>)}</tfoot>
      )}
    </table>
  );
  // Hide a wrapper: a <table> ignores width: 1px, grows to its content and widens the page.
  if (!visible) return <div className="amo-sr-only">{table}</div>;
  return (
    <details className="amo-chart-data">
      <summary>{t.chart.table}</summary>
      <div className="amo-chart-data__scroll">{table}</div>
    </details>
  );
}, sameTable);

/** Live text for keyboard readers: what the focused point says. */
function Live({ text }: { text: string }) {
  return <span className="amo-sr-only" aria-live="polite">{text}</span>;
}

/* ============================================================
   Cartesian base: lines and columns share axes, hover, keyboard
   ============================================================ */
export interface ReferenceLine {
  /** Where the line is, on the value axis. */
  value: number;
  /** Printed on the line, and a row of the data table. */
  label: string;
  /** ComboChart: the scale the value belongs to. Default "start". */
  axis?: "start" | "end";
  /** Draw the line in a chart color: a slot (1–8), "accent" or any CSS color. The label stays in ink. Default: secondary ink. */
  color?: ChartColor;
}

interface CartesianCommon extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** One object per point of the x axis. */
  data: readonly ChartRow[];
  /** Key of the x value (a category or a date string) in each row. */
  x: string;
  /** What to draw from each row. */
  series: readonly ChartSeries[];
  /** Accessible name: what the chart shows. */
  label: string;
  /** One line above the plot that says what to see in it, e.g. "Peak on 4 March, 1,204 messages". */
  summary?: ReactNode;
  /** Plot height in px. Default 220. */
  height?: number;
  /** How the labels of the x axis are written. */
  xFormat?: (value: unknown, index: number) => string;
  /**
   * The long form of an x value ("Monday, 1 December", "14:00 UTC"): the title of the tooltip, the keyboard
   * readout and the row names of the data table. Default: `xFormat`.
   */
  xTitle?: (value: unknown, index: number) => string;
  /**
   * More rows under the series in the tooltip, such as a total or a count that has no mark of its own. They are
   * read out with the point, and each is a column of the data table, named by the first row that has it.
   * Without a `label`, the value is a phrase on its own ("3 sessions, 2h 10m"), and its column has no name.
   */
  tooltipRows?: (row: ChartRow, index: number) => readonly { label?: string; value: string }[];
  /** How values are written. Default: 1,234, and 12K from 10,000 up. */
  yFormat?: (value: number) => string;
  /** Your own ticks for a scale that has to reach `max`, e.g. `durationTicks`. Default: round numbers. */
  yTicks?: (max: number) => number[];
  /** Whole-number ticks, for counts: steps of 1, 2, 5, never 0.25. */
  integer?: boolean;
  /** Dashed lines for a target, limit or average. */
  referenceLines?: readonly ReferenceLine[];
  /**
   * A dashed line at the mean: of the first visible series, or of the one with this key. Stacked columns: the mean total.
   * As an object, `key` picks the series, `label` names the line and `color` draws it in a chart color, as on a reference line.
   */
  average?: boolean | string | { key?: string; label?: string; color?: ChartColor };
  /** Show the data table under the chart (it is always there for screen readers). */
  showTable?: boolean;
  /**
   * Render a data table. Default true. With `false` there is none, not even for screen readers: you then own the
   * text alternative, such as an accessible table of your own next to the chart.
   */
  table?: boolean;
  /** Hide the legend (shown by default for two or more series). */
  hideLegend?: boolean;
  /** The legend turns series on and off. */
  toggleable?: boolean;
  /** Keys of the series to draw (controlled). */
  visible?: readonly string[];
  /** Keys of the series to draw at first. Default: all. */
  defaultVisible?: readonly string[];
  /** Called with the keys that are on. */
  onVisibleChange?: (keys: string[]) => void;
  /** localStorage key that remembers which series are on. */
  storageKey?: string;
}

type Side = "start" | "end";
interface PlotSeries extends ChartSeries { type: "line" | "bar"; axis?: Side }
interface PlotAxis {
  label?: string;
  format?: (value: number) => string;
  ticks?: (max: number) => number[];
  zero?: boolean;
  integer?: boolean;
}
interface PlotProps extends Omit<CartesianCommon, "series" | "yFormat" | "yTicks" | "integer"> {
  series: readonly PlotSeries[];
  axes: { start: PlotAxis; end?: PlotAxis };
  area?: boolean | "gradient";
  curve?: "linear" | "smooth";
  endLabel?: boolean;
  stacked?: boolean;
  valueLabels?: boolean;
  highlight?: (row: ChartRow, index: number) => boolean;
  gap?: "normal" | "touch";
}

/** Which series are on: the caller's list, or the reader's choices on top of the default. */
function useVisible({ series, visible, defaultVisible, onVisibleChange, storageKey }: Pick<PlotProps, "series" | "visible" | "defaultVisible" | "onVisibleChange" | "storageKey">) {
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (saved && typeof saved === "object") {
        setPicked(Object.fromEntries(Object.entries(saved).filter((e): e is [string, boolean] => typeof e[1] === "boolean")));
      }
    } catch { /* blocked or broken storage: keep the defaults */ }
  }, [storageKey]);
  const isOn = (key: string) => visible?.includes(key) ?? picked[key] ?? defaultVisible?.includes(key) ?? true;
  const toggle = (key: string) => {
    const next = { ...picked, [key]: !isOn(key) };
    if (!visible) {
      setPicked(next);
      if (storageKey) try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* blocked storage */ }
    }
    onVisibleChange?.(series.map((s) => s.key).filter((k) => isOn(k) !== (k === key)));
  };
  return [isOn, toggle] as const;
}

/** A mean with as many digits as it deserves: 1,283, 12.3, 0.354. */
const roundMean = (v: number) => (Math.abs(v) >= 100 ? Math.round(v) : Number(v.toPrecision(3)));

/** LineChart, BarChart and ComboChart: one plot with lines, columns or both, on one scale or two. */
function Plot({
  data, x, series: all, axes, label, summary, height = 220, xFormat, xTitle, tooltipRows, referenceLines = [], average, showTable,
  table = true, hideLegend, toggleable, visible, defaultVisible, onVisibleChange, storageKey,
  area, curve, endLabel, stacked = false, valueLabels, highlight, gap = "normal", className, ...rest
}: PlotProps) {
  const { labels: t, locale } = useWords();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [active, setActive] = useState<number | null>(null);
  // A series that belongs to another one turns on and off with it, and has no legend button of its own.
  const parentOf = (s: ChartSeries) => (s.of !== undefined && s.of !== s.key && all.some((p) => p.key === s.of) ? s.of : undefined);
  const leaders = all.filter((s) => parentOf(s) === undefined);
  const [isOn, toggle] = useVisible({ series: leaders, visible, defaultVisible, onVisibleChange, storageKey });
  const shows = (s: ChartSeries) => isOn(parentOf(s) ?? s.key);
  const summaryId = useId(), fadeId = useId();

  const n = data.length;
  const lone = all.length === 1;
  // Colors go with the place in the full list, so hiding a series never repaints the others.
  const colored = all.map((s, i) => ({ ...s, axis: s.axis ?? ("start" as Side), color: resolveColor(s.color, i, all.length) }));
  type Mark = (typeof colored)[number];
  const series = colored.filter(shows);
  const bars = series.filter((s) => s.type === "bar");
  const lines = series.filter((s) => s.type === "line");
  const band = all.some((s) => s.type === "bar");
  const value = (s: Mark, i: number) => num(data[i]![s.key]);

  /* ---- x ---- */
  const print = (v: unknown, i: number) => (xFormat ? xFormat(v, i) : String(v ?? ""));
  // Ticks are short, everything that reads one point says it in full.
  const long = (v: unknown, i: number) => (xTitle ? xTitle(v, i) : print(v, i));
  const ownX = (s: Mark, i: number) => { const v = s.x === undefined ? null : data[i]![s.x]; return v == null ? "" : long(v, i); };
  // A row past the end of the current period has no x of its own, only the one of the earlier period.
  const compared = all.some((s) => s.x !== undefined);
  const xs = data.map((row, i) => (compared && row[x] == null ? "" : print(row[x], i)));
  const titles = data.map((row, i) => (compared && row[x] == null ? "" : long(row[x], i)) || series.map((m) => ownX(m, i)).find(Boolean) || "");

  /* ---- y ---- */
  const refs = referenceLines.map((r) => ({ ...r, axis: r.axis ?? ("start" as Side) }));
  const mean = typeof average === "object" ? average : average ? { key: average === true ? undefined : average } : undefined;
  const averaged = mean ? series.find((s) => mean.key === undefined || s.key === mean.key) : undefined;
  if (averaged) {
    const of = stacked && averaged.type === "bar" ? bars.filter((s) => s.axis === averaged.axis) : [averaged];
    const sums = data.flatMap((_, i) => {
      const values = of.map((s) => value(s, i)).filter((v) => v !== null);
      return values.length ? [values.reduce((a, b) => a + b, 0)] : [];
    });
    if (sums.length) {
      refs.push({
        value: roundMean(sums.reduce((a, b) => a + b, 0) / sums.length),
        label: mean?.label ?? t.chart.average(lone || of.length > 1 ? undefined : averaged.label),
        axis: averaged.axis,
        color: mean?.color,
      });
    }
  }
  const extent = (side: Side): [number, number] => {
    let lo = Infinity, hi = -Infinity;
    const take = (v: number) => { lo = Math.min(lo, v); hi = Math.max(hi, v); };
    data.forEach((_, i) => {
      let pos = 0, neg = 0;
      series.forEach((s) => {
        const v = value(s, i);
        if (s.axis !== side || v === null) return;
        if (!stacked || s.type === "line") take(v); else if (v >= 0) pos += v; else neg += v;
      });
      if (stacked && bars.some((s) => s.axis === side)) { take(pos); take(neg); }
    });
    refs.forEach((r) => { if (r.axis === side) take(r.value); });
    if (hi === -Infinity) return [0, 1];
    const zero = axes[side]?.zero !== false || colored.some((s) => s.type === "bar" && s.axis === side);
    return zero ? [Math.min(0, lo), Math.max(0, hi)] : [lo, hi];
  };
  const ownTicks = (side: Side, hi: number) => {
    const ticks = axes[side]?.ticks?.(hi).filter(Number.isFinite).sort((a, b) => a - b);
    return ticks?.length ? ticks : null;
  };
  const scale = (side: Side, ticks: number[], [lo, hi]: readonly [number, number]) => {
    // Round ticks always reach past the data, your own may not.
    const y0 = Math.min(lo, ticks[0]!), y1 = Math.max(hi, ticks.at(-1)!);
    const most = Math.max(Math.abs(y0), Math.abs(y1));
    // Compact numbers can make neighbors look the same ("12.5K", "12.5K"): print those in full.
    const full = new Set(ticks.map((v) => formatValue(v, most, locale))).size < ticks.length;
    const fmt = axes[side]?.format ?? ((v: number) => (full ? formatNumber(v, locale, FULL) : formatValue(v, most, locale)));
    return { y0, y1, ticks, fmt };
  };
  const steps = height < 160 ? 3 : 4;
  const range = extent("start");
  const own = ownTicks("start", range[1]);
  let startTicks = own ?? niceTicks(...range, { count: steps, integer: axes.start.integer });
  let end: ReturnType<typeof scale> | null = null;
  if (axes.end) {
    const range2 = extent("end");
    const own2 = ownTicks("end", range2[1]);
    if (own || own2) end = scale("end", own2 ?? niceTicks(...range2, { count: steps, integer: axes.end.integer }), range2);
    else {
      const [first, second] = alignTicks(startTicks, ...range2, axes.end.integer);
      startTicks = first;
      end = scale("end", second, range2);
      // The first scale may go below zero where this one has nothing to say.
      if (range2[0] >= 0) end.ticks = second.filter((v) => v >= 0);
    }
  }
  const start = scale("start", startTicks, range);
  const on = (side: Side) => (side === "end" && end) || start;
  const ticksW = (a: typeof start) => Math.ceil(Math.max(...a.ticks.map((v) => textW(a.fmt(v))))) + 10;

  /* ---- plot area ---- */
  const endAt = lone && endLabel && series[0] ? data.reduce((at, _, i) => (value(series[0]!, i) === null ? at : i), -1) : -1;
  const endText = endAt < 0 ? null : start.fmt(value(series[0]!, endAt)!);
  const left = ticksW(start);
  const right = end ? ticksW(end) : band ? 8 : 12 + (endText ? textW(endText) + 10 : 0);
  const top = valueLabels ? 22 : 12, bottom = 26;
  const pw = Math.max(10, width - left - right);
  const ph = height - top - bottom;
  const slotW = pw / Math.max(1, n);
  const X = (i: number) => (band ? left + slotW * i + slotW / 2 : left + (n <= 1 ? pw / 2 : (i * pw) / (n - 1)));
  const Y = (v: number, side: Side) => { const a = on(side); return top + (1 - (v - a.y0) / (a.y1 - a.y0 || 1)) * ph; };
  const zeroY = (side: Side) => { const a = on(side); return Y(Math.max(a.y0, Math.min(0, a.y1)), side); };

  /* ---- columns ---- */
  const colorFor = (s: Mark, i: number) =>
    lone && highlight ? (highlight(data[i]!, i) ? "var(--amo-chart-accent)" : "var(--amo-chart-base)") : s.color;
  const groups = stacked ? 1 : Math.max(1, bars.length);
  const barW = gap === "touch" && lone
    ? Math.max(1, slotW - 2)
    : Math.max(2, Math.min(24, (slotW * 0.72 - (groups - 1) * 2) / groups));
  const groupW = groups * barW + (groups - 1) * 2;
  const rects: ReactNode[] = [];
  const labels: ReactNode[] = [];
  // Value labels go on every column or on none: a few stray numbers read as noise.
  const labelsFit = !!valueLabels && lone && data.every((_, i) => { const v = value(colored[0]!, i); return v === null || slotW >= textW(start.fmt(v)) + 4; });
  data.forEach((_, i) => {
    const x0 = left + slotW * i + (slotW - groupW) / 2;
    const sums: Record<string, number> = {};
    bars.forEach((s, k) => {
      const v = value(s, i);
      if (v === null) return;
      if (stacked) {
        if (v === 0) return;
        const pile = `${s.axis}${v > 0}`;
        const from = sums[pile] ?? 0, to = from + v;
        sums[pile] = to;
        const yA = Y(Math.max(from, to), s.axis), yB = Y(Math.min(from, to), s.axis);
        // A 2px surface gap between stacked segments (cut from the side nearer the baseline).
        const cut = from === 0 ? 0 : 2;
        rects.push(<rect key={`${i}-${s.key}`} x={x0} y={v > 0 ? yA : yA + cut} width={barW} height={Math.max(0, yB - yA - cut)} fill={s.color} className="amo-chart__bar" />);
        return;
      }
      const yv = Y(v, s.axis), base = zeroY(s.axis), xx = x0 + k * (barW + 2);
      rects.push(
        <rect key={`${i}-${s.key}`} x={xx} y={Math.min(yv, base)} width={barW} height={Math.max(v === 0 ? 0 : 1, Math.abs(base - yv))} fill={colorFor(s, i)} className="amo-chart__bar" />,
      );
      if (labelsFit) {
        labels.push(<text key={`v${i}`} className="amo-chart__value" x={xx + barW / 2} y={(v >= 0 ? yv : base) - 6} textAnchor="middle">{start.fmt(v)}</text>);
      }
    });
  });

  /* ---- lines ---- */
  const paths = lines.map((s) => {
    const base = zeroY(s.axis);
    const fill = s.area ?? area;
    // A gap in the data ends one run of points and starts the next.
    const runs: [number, number][][] = [];
    let open = false;
    data.forEach((_, i) => {
      const v = value(s, i);
      if (v === null) { open = false; return; }
      if (!open) runs.push([]);
      open = true;
      runs.at(-1)!.push([X(i), Y(v, s.axis)]);
    });
    const parts = runs.map((run) => linePath(run, curve));
    const a = fill ? parts.map((p, i) => `${p}L${runs[i]!.at(-1)![0]},${base}L${runs[i]![0]![0]},${base}Z`).join("") : "";
    // The fade is strongest at the values furthest from zero, above and below it.
    const ys = runs.flat().map(([, y]) => y);
    return { s, fill, d: parts.join(""), a, base, high: Math.min(base, ...ys), low: Math.max(base, ...ys) };
  });

  /* ---- reading values ---- */
  const maxLabels = Math.max(2, Math.floor(pw / (Math.max(...xs.map(textW), 24) + 18)));
  const every = Math.max(1, Math.ceil(n / maxLabels));
  // The last label ends at its point, the one before is centered on its own.
  const xLabels = labelIndexes(n, every, ((Math.max(...xs.map(textW), 0) * 1.5 + 8) * (n - 1)) / pw);
  const pick = (e: ReactPointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - box.left) / box.width;
    setActive(Math.max(0, Math.min(n - 1, band ? Math.floor(rel * n) : Math.round(rel * (n - 1)))));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = active ?? -1;
    const keys: Record<string, number> = { ArrowRight: from + 1, ArrowLeft: from < 0 ? n - 1 : from - 1, Home: 0, End: n - 1 };
    if (e.key === "Escape") { setActive(null); return; }
    const next = keys[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(n - 1, next)));
  };
  // New data can have fewer rows than the one that was being read.
  const at = active !== null && active < n ? active : null;
  const fmtOf = (s: Mark) => s.format ?? on(s.axis).fmt;
  const extras = tooltipRows ? data.map((row, i) => tooltipRows(row, i)) : [];
  const tipRows = (i: number): TipRow[] => [
    ...series.flatMap((s): TipRow[] => {
      const v = value(s, i);
      return v === null ? [] : [{
        label: s.label, note: ownX(s, i), value: fmtOf(s)(v), color: colorFor(s, i), kind: s.type === "line" ? "line" : "rect", dashed: s.dashed && s.type === "line",
      }];
    }),
    ...(extras[i] ?? []).map((r) => ({ label: r.label ?? "", note: "", value: r.value })),
  ];
  const activeText = at === null ? "" : `${titles[at]}: ${tipRows(at).map(readRow).join(", ")}`;
  const cell = (s: Mark, i: number) => {
    const v = value(s, i), date = ownX(s, i);
    return v === null ? "—" : `${fmtOf(s)(v)}${date && ` (${date})`}`;
  };
  // Your own rows are columns by position, each named by the first row that has it. A phrase has no name.
  const extraHeads = Array.from({ length: Math.max(0, ...extras.map((r) => r.length)) }, (_, k) => extras.find((r) => r[k])![k]!.label ?? "");
  const column = (s: Mark) => { const name = axes[s.axis]?.label; return name && name !== s.label ? `${s.label} (${name})` : s.label; };
  const keyOf = (s: Mark): LegendKey => ({
    id: s.key, label: s.label, color: s.color, kind: s.type === "line" ? "line" : "rect", dashed: s.dashed && s.type === "line",
  });

  return (
    <div className={cx("amo-chart", className)} {...rest}>
      {summary != null && <p className="amo-chart__summary" id={summaryId}>{summary}</p>}
      {!lone && !hideLegend && (toggleable
        ? <ToggleLegend label={t.chart.series} items={colored.filter((s) => parentOf(s) === undefined).map(keyOf)} isOn={isOn} onToggle={toggle} />
        : <ChartLegend items={series.map(keyOf)} />)}
      {(axes.start.label || axes.end?.label) && (
        <div className="amo-chart__axes" aria-hidden="true"><span>{axes.start.label}</span><span>{axes.end?.label}</span></div>
      )}
      <div
        ref={ref}
        className="amo-chart__plot"
        tabIndex={0}
        role="group"
        aria-label={t.chart.readValues(label)}
        aria-describedby={summary != null ? summaryId : undefined}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        <svg width={width} height={height} role="img" aria-label={label} className="amo-chart__svg">
          {band && at !== null && <rect className="amo-chart__band" x={left + slotW * at} y={top} width={slotW} height={ph} />}
          {start.ticks.map((v) => (
            <g key={v}>
              <line className={cx("amo-chart__grid", v === 0 && "amo-chart__grid--zero")} x1={left} x2={left + pw} y1={Y(v, "start")} y2={Y(v, "start")} />
              <text className="amo-chart__tick" x={left - 8} y={Y(v, "start")} textAnchor="end" dominantBaseline="middle">{start.fmt(v)}</text>
            </g>
          ))}
          {end?.ticks.map((v) => (
            <text key={v} className="amo-chart__tick" x={left + pw + 8} y={Y(v, "end")} textAnchor="start" dominantBaseline="middle">{on("end").fmt(v)}</text>
          ))}
          {xs.map((s, i) => ((band ? i % every === 0 : xLabels.has(i)) ? (
            <text key={i} className="amo-chart__tick" x={X(i)} y={height - 8} textAnchor={band || n <= 1 ? "middle" : i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{s}</text>
          ) : null))}
          {rects}
          {paths.some((p) => p.fill === "gradient") && (
            <defs>
              {paths.map((p, i) => p.fill === "gradient" && (
                <linearGradient key={p.s.key} id={`${fadeId}${i}`} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={p.high} y2={p.low}>
                  {p.high < p.base && <stop className="amo-chart__fade" offset={0} stopColor={p.s.color} />}
                  <stop className="amo-chart__fade amo-chart__fade--zero" offset={(p.base - p.high) / (p.low - p.high || 1)} stopColor={p.s.color} />
                  {p.low > p.base && <stop className="amo-chart__fade" offset={1} stopColor={p.s.color} />}
                </linearGradient>
              ))}
            </defs>
          )}
          {paths.map((p, i) => p.fill && (
            <path
              key={`a-${p.s.key}`} d={p.a} fill={p.fill === "gradient" ? `url(#${fadeId}${i})` : p.s.color}
              className={cx("amo-chart__area", p.fill === "gradient" && "amo-chart__area--gradient")}
            />
          ))}
          {refs.map((r, i) => (
            <g
              key={i} className={cx("amo-chart__ref", r.color !== undefined && "amo-chart__ref--color")}
              style={r.color === undefined ? undefined : ({ "--ref": cssColor(r.color) } as CSSProperties)}
            >
              <line x1={left} x2={left + pw} y1={Y(r.value, r.axis)} y2={Y(r.value, r.axis)} />
              <text x={r.axis === "end" ? left + pw - 4 : left + 4} y={Y(r.value, r.axis) - 6} textAnchor={r.axis === "end" ? "end" : undefined}>{`${r.label} ${on(r.axis).fmt(r.value)}`}</text>
            </g>
          ))}
          {paths.map((p) => <path key={`l-${p.s.key}`} d={p.d} stroke={p.s.color} className={cx("amo-chart__line", p.s.dashed && "amo-chart__line--dashed")} />)}
          {endText && (
            <g>
              <circle className="amo-chart__dot" cx={X(endAt)} cy={Y(value(series[0]!, endAt)!, "start")} r={4} fill={series[0]!.color} />
              <text className="amo-chart__end" x={X(endAt) + 9} y={Y(value(series[0]!, endAt)!, "start")} dominantBaseline="middle">{endText}</text>
            </g>
          )}
          {at !== null && lines.length > 0 && (
            <g>
              {!band && <line className="amo-chart__crosshair" x1={X(at)} x2={X(at)} y1={top} y2={top + ph} />}
              {lines.map((s) => {
                const v = value(s, at);
                return v === null ? null : <circle key={s.key} className="amo-chart__dot" cx={X(at)} cy={Y(v, s.axis)} r={4} fill={s.color} />;
              })}
            </g>
          )}
          {labels}
          <rect
            className="amo-chart__hit"
            x={band ? left : left - 6} y={top} width={band ? pw : pw + 12} height={ph}
            onPointerMove={pick}
            onPointerDown={pick}
            onPointerLeave={() => setActive(null)}
          />
        </svg>
        {at !== null && <Tooltip x={X(at)} y={top} width={width} title={titles[at]!} rows={tipRows(at)} />}
        <Live text={activeText} />
      </div>
      {table && (
        <DataTable
          caption={label}
          visible={showTable}
          head={["", ...series.map(column), ...extraHeads]}
          rows={titles.map((title, i) => [title, ...series.map((s) => cell(s, i)), ...extraHeads.map((_, k) => extras[i]?.[k]?.value ?? "—")])}
          foot={series.length ? refs.map((r) => [r.label, on(r.axis).fmt(r.value)]) : []}
        />
      )}
    </div>
  );
}

/* ============================================================
   Line and area chart
   ============================================================ */
export interface LineChartProps extends CartesianCommon {
  /** Fill the space under each line: `true` is an even 10% wash, "gradient" fades out toward zero. */
  area?: boolean | "gradient";
  /** "smooth" rounds the corners. The line still passes through every value and never goes past one. Default "linear". */
  curve?: "linear" | "smooth";
  /** Print the last value at the end of a lone line. Default true. */
  endLabel?: boolean;
}

/**
 * Trend over an ordered x (days, hours). Crosshair and one tooltip for every series;
 * arrow keys walk the points when focused. Zero-based unless the data goes negative.
 */
export function LineChart({ series, yFormat, yTicks, integer, endLabel = true, ...rest }: LineChartProps) {
  return <Plot series={series.map((s) => ({ ...s, type: "line" }))} axes={{ start: { format: yFormat, ticks: yTicks, integer } }} endLabel={endLabel} {...rest} />;
}

/* ============================================================
   Bar (column) chart and histogram
   ============================================================ */
export interface BarChartProps extends CartesianCommon {
  /** Several series: side by side (default) or stacked with 2px gaps. */
  stacked?: boolean;
  /** Print each value on its column (lone series only). */
  valueLabels?: boolean;
  /** Columns that get the accent; the rest turn neutral. Lone series only. */
  highlight?: (row: ChartRow, index: number) => boolean;
  /** "touch": columns fill their slot with a 2px gap, for histograms. */
  gap?: "normal" | "touch";
}

/** Columns from one baseline, 24px at most. Hover or arrow keys show every series in that column. */
export function BarChart({ series, yFormat, yTicks, integer, stacked, ...rest }: BarChartProps) {
  return (
    <Plot
      series={series.map((s) => ({ ...s, type: "bar" }))}
      axes={{ start: { format: yFormat, ticks: yTicks, integer } }}
      stacked={stacked && series.length > 1}
      {...rest}
    />
  );
}

type SeriesChoice = "toggleable" | "visible" | "defaultVisible" | "onVisibleChange" | "storageKey";
export interface HistogramProps extends Omit<BarChartProps, "data" | "x" | "series" | "gap" | "stacked" | SeriesChoice> {
  /** One bin per entry, in order: hours of the day, score ranges. */
  bins: readonly { label: string; value: number }[];
  /** Name of the counted thing, for the tooltip and table. Default "Count". */
  valueLabel?: string;
}
/** Touching columns for a distribution (activity by hour, sizes by range). */
export function Histogram({ bins, valueLabel, ...rest }: HistogramProps) {
  const { labels: t } = useWords();
  return <BarChart data={bins} x="label" series={[{ key: "value", label: valueLabel ?? t.chart.count }]} gap="touch" {...rest} />;
}

/* ============================================================
   Combo chart: lines and columns on two scales
   ============================================================ */
export interface ComboSeries extends ChartSeries {
  /** Default "bar". */
  type?: "line" | "bar";
  /** The scale it is read on: "start" is on the left, "end" on the right. Without an end axis, every series is on the start one. Default "start". */
  axis?: "start" | "end";
}
export interface ChartAxis {
  /** What the scale counts. Printed above the axis and named in the data table. Two scales need one each; one scale can do without. */
  label?: string;
  /** How values of this axis are written. */
  format?: (value: number) => string;
  /** Your own ticks for a scale that has to reach `max`. Default: round numbers on the gridlines of the other scale. */
  ticks?: (max: number) => number[];
  /** Start the scale at zero. Default true. With false it fits the data, but a scale with columns always keeps its zero. */
  zero?: boolean;
  /** Whole-number ticks, for counts: steps of 1, 2, 5, never 0.25. */
  integer?: boolean;
}
export interface ComboChartProps extends Omit<CartesianCommon, "series" | "yFormat" | "yTicks" | "integer"> {
  /** Columns and lines, each on one of the two axes. */
  series: readonly ComboSeries[];
  /** The scales, each with a label. Leave out `end` for columns and lines on one scale. */
  axes: { start: ChartAxis; end?: ChartAxis };
  /** Put the columns of a scale on top of each other, with negative ones below zero. */
  stacked?: boolean;
  /** Fill the space under each line: `true` is an even 10% wash, "gradient" fades out toward zero. A series can set its own. */
  area?: boolean | "gradient";
  /** "smooth" rounds the corners of the lines. They still pass through every value and never go past one. Default "linear". */
  curve?: "linear" | "smooth";
}

/**
 * Lines and columns over the same x, on two scales: a member total in thousands above daily joins
 * and leaves. When both scales have a zero, it is on the same line. Without an `end` axis, all of them
 * share one scale: columns with a dashed line for the average.
 */
export function ComboChart({ series, axes, ...rest }: ComboChartProps) {
  return <Plot series={series.map((s) => ({ ...s, type: s.type ?? "bar", axis: axes.end ? s.axis : "start" }))} axes={axes} {...rest} />;
}

/* ============================================================
   Bar list: ranked horizontal bars in HTML
   ============================================================ */
export interface BarListItem {
  /** Name of the row. */
  label: ReactNode;
  /** Sets the length of the bar. */
  value: number;
  /** Text on the right instead of the formatted value ("1,284 · 32%"). */
  hint?: ReactNode;
  /** Makes the label a link. */
  href?: string;
  /** Leading glyph or Avatar. */
  icon?: ReactNode;
}
export interface BarListProps extends Omit<ComponentPropsWithRef<"ol">, "children"> {
  /** The rows, in the order you want them. */
  items: readonly BarListItem[];
  /** Rows that get the accent (index in items). */
  highlight?: number | readonly number[];
  /** How values are written. */
  valueFormat?: (n: number) => string;
  /** Bars scale to this instead of the largest value (e.g. a total, for shares). */
  max?: number;
}
/** Ranked rows: name, bar, value. Plain HTML, so it prerenders and every value is readable text. */
export function BarList({ items, highlight, valueFormat, max, className, ...rest }: BarListProps) {
  const { locale } = useWords();
  const link = useLink();
  const top = max ?? Math.max(0, ...items.map((i) => i.value));
  const lit = new Set(typeof highlight === "number" ? [highlight] : highlight ?? []);
  const fmt = valueFormat ?? ((n: number) => formatValue(n, top, locale));
  return (
    <ol className={cx("amo-barlist", className)} {...rest}>
      {items.map((it, i) => {
        const share = top > 0 ? Math.max(it.value > 0 ? 1 : 0, (it.value / top) * 100) : 0;
        return (
          <li key={i} className={cx("amo-barlist__row", lit.has(i) && "is-highlight")}>
            <span className="amo-barlist__label">
              {it.icon != null && <span className="amo-barlist__icon" aria-hidden="true">{it.icon}</span>}
              {it.href ? link({ href: it.href, className: "", children: it.label }) : it.label}
            </span>
            <span className="amo-barlist__track" aria-hidden="true"><span style={{ width: `${share}%` }} /></span>
            <span className="amo-barlist__value">{it.hint ?? fmt(it.value)}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ============================================================
   Sparkline
   ============================================================ */
export interface SparklineProps extends Omit<ComponentPropsWithRef<"span">, "children" | "color"> {
  /** The points, evenly spaced. null is a gap. */
  values: readonly (number | null)[];
  /** Accessible summary, e.g. "Messages, last 14 days, rising". Omit to hide it from screen readers. */
  label?: string;
  /** Height in px. Default 32. Width follows the container. */
  height?: number;
  /** A light fill under the line. */
  area?: boolean;
  /** Line color: "accent", a slot (1–8) or any CSS color. Default ink. */
  color?: ChartColor;
  /** Square dot on the last point. Default true. */
  endDot?: boolean;
  /**
   * One name per value ("Dec 1"). With names and a label, hovering, touching and the arrow keys read the points.
   * That adds a tab stop, so leave them out in long tables, and inside links and buttons.
   */
  names?: readonly string[];
  /** How values are written. */
  valueFormat?: (n: number) => string;
}
/** A word-sized trend with no axes. Scales to its box, so it prerenders. */
export function Sparkline({
  values, label, height = 32, area, color, endDot = true, names, valueFormat, className, style, ...rest
}: SparklineProps) {
  const { labels: t, locale } = useWords();
  const ref = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<number | null>(null); // index in `real`
  const pts = values.map((v, i) => ({ v: num(v), i }));
  const real = pts.filter((p) => p.v !== null) as { v: number; i: number }[];
  const lo = Math.min(...real.map((p) => p.v)), hi = Math.max(...real.map((p) => p.v));
  const n = values.length;
  const X = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const Y = (v: number) => 3 + (1 - (v - lo) / (hi - lo || 1)) * 26;
  let d = "", open = false;
  pts.forEach((p) => {
    if (p.v === null) { open = false; return; }
    d += `${open ? "L" : "M"}${X(p.i)},${Y(p.v)}`;
    open = true;
  });
  const lastP = real.at(-1);
  const a = real.length > 1 ? `M${X(real[0]!.i)},32 ${d.replace(/M/g, "L")} L${X(lastP!.i)},32Z` : "";
  const interactive = !!names && !!label && real.length > 0;
  const read = interactive && active !== null ? real[active] : undefined;
  const shown = read ?? (endDot ? lastP : undefined);
  const value = read && (valueFormat ?? ((v: number) => formatValue(v, undefined, locale)))(read.v);
  const name = read && (names?.[read.i] ?? "");
  const pick = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * 100;
    setActive(real.reduce((best, p, i) => (Math.abs(X(p.i) - at) < Math.abs(X(real[best]!.i) - at) ? i : best), 0));
  };
  const onKey = (e: KeyboardEvent<HTMLSpanElement>) => {
    const end = real.length - 1;
    const moves: Record<string, number> = { ArrowRight: (active ?? -1) + 1, ArrowLeft: (active ?? end + 1) - 1, Home: 0, End: end };
    const next = moves[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(end, next)));
  };
  return (
    <span
      className={cx("amo-sparkline", interactive && "amo-sparkline--read", className)}
      style={{ height, "--spark": cssColor(color ?? "var(--amo-chart-ink)"), ...style } as CSSProperties}
      role={label ? (interactive ? "group" : "img") : undefined}
      aria-label={label && interactive ? t.chart.readValues(label) : label}
      aria-hidden={label ? undefined : true}
      {...(interactive && {
        ref, tabIndex: 0, onKeyDown: onKey, onPointerMove: pick, onPointerDown: pick, onPointerLeave: () => setActive(null), onBlur: () => setActive(null),
      })}
      {...rest}
    >
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
        {area && a && <path d={a} className="amo-sparkline__area" />}
        <path d={d} className="amo-sparkline__line" />
      </svg>
      {shown && <span ref={dot} className="amo-sparkline__dot" style={{ left: `${X(shown.i)}%`, top: `${(Y(shown.v) / 32) * 100}%` }} />}
      {interactive && <Live text={read ? `${name}: ${value}` : ""} />}
      {read && (
        <FloatingTip mark={() => dot.current} inside={() => ref.current} onDismiss={() => setActive(null)} title={name!}>
          <strong>{isolate(value)}</strong>
        </FloatingTip>
      )}
    </span>
  );
}

/* ============================================================
   Donut
   ============================================================ */
export interface ChartPart {
  /** Name in the legend and the data table. */
  label: string;
  /** Its size. Zero draws nothing. */
  value: number;
  /** A slot 1–8, "accent" or any CSS color. Default: the slots in order. */
  color?: ChartColor;
}
export interface DonutChartProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The parts of the whole. */
  parts: readonly ChartPart[];
  /** Accessible name, and caption of the data table. */
  label: string;
  /** Outer size in px. Default 168. */
  size?: number;
  /** Ring thickness in px. Default 22. */
  thickness?: number;
  /** Big number in the middle. Default: the total. Pass null for none. */
  center?: ReactNode | null;
  /** Caption under the middle number. */
  centerLabel?: ReactNode;
  /** How values are written. */
  valueFormat?: (n: number) => string;
  /** Parts past this many fold into "Other". Default 6 (8 at most). */
  maxParts?: number;
  /** Legend beside the ring (default) or below it. */
  legend?: "side" | "below";
  /** One line above the ring that says what to see in it. */
  summary?: ReactNode;
}

function foldParts(parts: readonly ChartPart[], max: number, other: string): ChartPart[] {
  const sorted = [...parts].filter((p) => p.value > 0);
  if (sorted.length <= max) return sorted;
  const keep = [...sorted].sort((a, b) => b.value - a.value).slice(0, max - 1);
  const rest = sorted.filter((p) => !keep.includes(p)).reduce((s, p) => s + p.value, 0);
  return [...sorted.filter((p) => keep.includes(p)), { label: other, value: rest, color: "var(--amo-chart-other)" }];
}

/**
 * Shares of one whole, with 2px gaps between parts. The legend carries every value and share. Hovering,
 * touching and the arrow keys read a part, and light it up together with its row in the legend.
 */
export function DonutChart({
  parts, label, size = 168, thickness = 22, center, centerLabel, valueFormat, maxParts = 6, legend = "side", summary, className, ...rest
}: DonutChartProps) {
  const summaryId = useId();
  const { labels: t, locale } = useWords();
  const shown = foldParts(parts, Math.min(8, maxParts), t.chart.other);
  const total = shown.reduce((s, p) => s + p.value, 0);
  const fmt = valueFormat ?? ((n: number) => formatValue(n, total, locale));
  const ring = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<{ part: number; inLegend?: boolean } | null>(null);
  const lit = active && shown[active.part] ? active.part : -1;
  const clear = () => setActive(null);
  const r = size / 2 - thickness / 2 - 1;
  const cxy = size / 2;
  const gapA = 2 / r;
  let acc = 0;
  const arcs = shown.map((p, i) => {
    const a0 = (acc / total) * Math.PI * 2;
    acc += p.value;
    const a1 = (acc / total) * Math.PI * 2;
    return { p, i, a0, a1, color: resolveColor(p.color, i, Math.max(2, shown.length)) };
  });
  const pt = (a: number) => [cxy + r * Math.sin(a), cxy - r * Math.cos(a)] as const;
  const pct = (v: number) => formatPercent(total ? v / total : 0, locale, 1);
  const read = active?.inLegend ? undefined : arcs[lit]; // the legend says it all already
  const middle = read ? (read.a0 + read.a1) / 2 : 0;
  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - box.left - box.width / 2, dy = e.clientY - box.top - box.height / 2;
    // A thin ring is a little wider to the pointer than it looks.
    if (Math.abs(Math.hypot(dx, dy) - r) > thickness / 2 + 4) return clear();
    const angle = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2); // clockwise from the top, like the arcs
    const part = arcs.findIndex((a) => angle < a.a1);
    if (part >= 0) setActive({ part });
  };
  // The ring runs clockwise in every language, so Right is always the next part.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const end = shown.length - 1;
    const moves: Record<string, number> = { ArrowRight: lit + 1, ArrowLeft: (lit < 0 ? end + 1 : lit) - 1, Home: 0, End: end };
    const next = moves[e.key];
    if (next === undefined || end < 0) return;
    e.preventDefault();
    setActive({ part: Math.max(0, Math.min(end, next)) });
  };
  return (
    <div className={cx("amo-donut", legend === "below" && "amo-donut--below", className)} {...rest}>
      {summary != null && <p className="amo-chart__summary" id={summaryId}>{summary}</p>}
      <div
        ref={ring}
        className="amo-donut__ring"
        style={{ width: size, height: size }}
        tabIndex={0}
        role="group"
        aria-label={t.chart.readValues(label)}
        aria-describedby={summary != null ? summaryId : undefined}
        onKeyDown={onKey}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={clear}
        onBlur={clear}
      >
        <svg width={size} height={size} role="img" aria-label={`${label}: ${shown.map((p) => `${p.label} ${pct(p.value)}`).join(", ")}`}>
          <circle cx={cxy} cy={cxy} r={r} className="amo-donut__track" strokeWidth={thickness} />
          {arcs.map(({ i, a0, a1, color }) => {
            if (shown.length === 1) return <circle key={i} cx={cxy} cy={cxy} r={r} fill="none" stroke={color} strokeWidth={thickness} />;
            const s = a0 + gapA / 2, e = a1 - gapA / 2;
            if (e <= s) return null;
            const [x0, y0] = pt(s), [x1, y1] = pt(e);
            return (
              <path
                key={i}
                d={`M${x0},${y0} A${r},${r} 0 ${e - s > Math.PI ? 1 : 0} 1 ${x1},${y1}`}
                fill="none"
                stroke={color}
                strokeWidth={thickness}
                className={cx("amo-donut__part", lit >= 0 && lit !== i && "is-dim")}
              />
            );
          })}
        </svg>
        {center !== null && (
          <span className="amo-donut__center" aria-hidden="true">
            <strong>{center ?? fmt(total)}</strong>
            {centerLabel != null && <span>{centerLabel}</span>}
          </span>
        )}
        <Live text={read ? `${read.p.label}: ${fmt(read.p.value)}, ${pct(read.p.value)}` : ""} />
        {read && (
          <>
            <span
              ref={mark}
              className="amo-donut__mark"
              style={{ left: cxy + (size / 2) * Math.sin(middle), top: cxy - (size / 2) * Math.cos(middle) }}
              aria-hidden="true"
            />
            {/* Away from the ring, so it covers neither the part nor the total. */}
            <FloatingTip mark={() => mark.current} inside={() => ring.current} onDismiss={clear} side={Math.cos(middle) < 0 ? "bottom" : "top"} title={read.p.label}>
              <Key color={read.color} />
              <strong>{isolate(fmt(read.p.value))}</strong>
              <span>{pct(read.p.value)}</span>
            </FloatingTip>
          </>
        )}
      </div>
      <ul role="list" className="amo-donut__legend">
        {arcs.map(({ p, i, color }) => (
          <li
            key={i}
            className={cx(lit === i && "is-active")}
            onPointerEnter={() => setActive({ part: i, inLegend: true })}
            onPointerLeave={clear}
          >
            <span className="amo-chart-key" style={{ "--key": color } as CSSProperties} aria-hidden="true" />
            <span className="amo-donut__name">{p.label}</span>
            <span className="amo-donut__value">{fmt(p.value)}</span>
            <span className="amo-donut__share">{pct(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ============================================================
   Segmented bar: one whole split into parts
   ============================================================ */
export interface SegmentedBarProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The parts of the whole, in the order drawn. */
  parts: readonly ChartPart[];
  /** Accessible name, and caption of the data table. */
  label: string;
  /** thin: 8px, no text. tall: 28px, each share printed inside. Default "thin". */
  size?: "thin" | "tall";
  /** How values are written. */
  valueFormat?: (n: number) => string;
  /** Legend under the bar. Default true. */
  legend?: boolean;
  /** "accent": the parts step down one hue instead of taking the chart colors. For ranked parts, largest first. */
  ramp?: "accent";
  /** What is left of the whole, as one neutral part at the end. A number is named "Other". */
  rest?: number | { label: string; value: number };
  /** One line above the bar that says what to see in it. */
  summary?: ReactNode;
}
/** Step `i` of `n`, from the accent down to 30% of it. Close steps still have a 2px gap between them. */
const rampColor = (i: number, n: number) =>
  `color-mix(in srgb, var(--amo-accent-text) ${Math.round((100 - i * Math.min(20, 70 / Math.max(1, n - 1))) * 10) / 10}%, var(--amo-surface, var(--amo-paper)))`;
/**
 * Shares as one bar (text vs voice, roles in a server). The legend names the parts in order. Hovering,
 * touching and the arrow keys read a part, and light it up together with its row in the legend.
 */
export function SegmentedBar({
  parts, label, size = "thin", valueFormat, legend = true, ramp, rest: remainder, summary, className, ...rest
}: SegmentedBarProps) {
  const { labels: t, locale } = useWords();
  const summaryId = useId();
  const ranked = parts.filter((p) => p.value > 0);
  const left = typeof remainder === "number" ? { label: t.chart.other, value: remainder } : remainder;
  const shown: ChartPart[] = left && left.value > 0 ? [...ranked, { ...left, color: "var(--amo-chart-other)" }] : ranked;
  const total = shown.reduce((s, p) => s + p.value, 0);
  const fmt = valueFormat ?? ((n: number) => formatValue(n, total, locale));
  const pct = (v: number) => formatPercent(total ? v / total : 0, locale);
  const bar = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<{ part: number; inLegend?: boolean } | null>(null);
  const lit = active && shown[active.part] ? active.part : -1;
  const read = active?.inLegend ? undefined : shown[lit]; // the legend says it all already
  const clear = () => setActive(null);
  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    // Over the 2px gap between two parts, the last one stays.
    const part = [...bar.current!.children].findIndex((el) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX < r.right; });
    if (part >= 0) setActive({ part });
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const end = shown.length - 1;
    const moves: Record<string, number> = { ArrowRight: lit + 1, ArrowLeft: (lit < 0 ? end + 1 : lit) - 1, Home: 0, End: end };
    const next = moves[inlineKey(e)];
    if (next === undefined || end < 0) return;
    e.preventDefault();
    setActive({ part: Math.max(0, Math.min(end, next)) });
  };
  const colors = shown.map((p, i) => (ramp && p.color === undefined ? rampColor(i, ranked.length) : resolveColor(p.color, i, Math.max(2, shown.length))));
  return (
    <div className={cx("amo-segbar", `amo-segbar--${size}`, className)} {...rest}>
      {summary != null && <p className="amo-chart__summary" id={summaryId}>{summary}</p>}
      <div
        className="amo-segbar__plot"
        tabIndex={0}
        role="group"
        aria-label={t.chart.readValues(label)}
        aria-describedby={summary != null ? summaryId : undefined}
        onKeyDown={onKey}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={clear}
        onBlur={clear}
      >
        <div
          ref={bar}
          className={cx("amo-segbar__bar", lit >= 0 && "is-reading")}
          role="img"
          aria-label={`${label}: ${shown.map((p) => `${p.label} ${fmt(p.value)} (${pct(p.value)})`).join(", ")}`}
        >
          {shown.map((p, i) => (
            <span
              key={i}
              className={cx(ramp && p.color === undefined && "amo-segbar__step", lit === i && "is-active")}
              style={{ flexGrow: p.value, background: colors[i], ...(ramp && p.color === undefined ? { "--_fill": colors[i] } : { color: textOn(colors[i]!) }) } as CSSProperties}
            >
              {size === "tall" && <span className="amo-segbar__text">{pct(p.value)}</span>}
            </span>
          ))}
        </div>
        <Live text={read ? `${read.label}: ${fmt(read.value)}, ${pct(read.value)}` : ""} />
        {read && (
          <FloatingTip mark={() => bar.current?.children[lit]} inside={() => bar.current} onDismiss={clear} title={read.label}>
            <Key color={colors[lit]!} />
            <strong>{isolate(fmt(read.value))}</strong>
            <span>{pct(read.value)}</span>
          </FloatingTip>
        )}
      </div>
      {legend && (
        <ul role="list" className="amo-chart-legend">
          {shown.map((p, i) => (
            <li key={i} className={cx(lit === i && "is-active")} onPointerEnter={() => setActive({ part: i, inLegend: true })} onPointerLeave={clear}>
              <Key color={colors[i]!} />
              <span>{p.label} <span className="amo-segbar__amount">{fmt(p.value)}{size === "thin" ? ` · ${pct(p.value)}` : ""}</span></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ============================================================
   Heatmap: rows × columns of counts (weekday × hour)
   ============================================================ */
export interface HeatmapProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Row names, top to bottom ("Mon"…"Sun"). */
  rows: readonly string[];
  /** Column names, left to right ("0"…"23"). */
  columns: readonly string[];
  /** values[row][column]. */
  values: readonly (readonly number[])[];
  /** Accessible name, and caption of the data table. */
  label: string;
  /** How values are written. */
  valueFormat?: (n: number) => string;
  /** Show every nth column name. Default: fit about 12. */
  columnLabelEvery?: number;
  /** Words at the two ends of the scale. Default ["Less", "More"]. */
  scaleLabels?: [string, string];
  /** The hue of the five steps: the chart blue (default) or the accent. */
  ramp?: "blue" | "accent";
  /** One more column with a number per row: the sum, or the peak. */
  rowTotal?: { label: string; value: (values: readonly number[], row: number) => number };
  /** One line above the grid that says what to see in it. */
  summary?: ReactNode;
  /** Adds a visible button for the data table. */
  showTable?: boolean;
}

interface HeatRowProps {
  row: number;
  name: string;
  /** The step of each cell, 0–5, one digit per column. As text, so equal data is an equal prop. */
  steps: string;
  /** The column being read in this row, or -1. */
  active: number;
  total?: string;
  onRead: (cell: [number, number]) => void;
}
/** Only the rows a change touches render again: hovering moves through two of them, a refetch with equal data through none. */
const HeatRow = /* @__PURE__ */ memo(function HeatRow({ row, name, steps, active, total, onRead }: HeatRowProps) {
  return (
    <div className="amo-heatmap__row" role="presentation">
      <span className="amo-heatmap__rowname" aria-hidden="true">{name}</span>
      {[...steps].map((step, c) => (
        <span
          key={c}
          data-cell={`${row}-${c}`}
          className={cx("amo-heatmap__cell", `amo-heat-${step}`, active === c && "is-active")}
          onPointerEnter={() => onRead([row, c])}
        />
      ))}
      {total !== undefined && <span className="amo-heatmap__total" aria-hidden="true">{total}</span>}
    </div>
  );
});

function HeatTip({ x, y, width, title, value }: { x: number; y: number; width: number; title: string; value: string }) {
  const ref = useBeside(x, width, 8);
  return (
    <div ref={ref} className="amo-chart-tip" style={{ top: y, translate: "0 -100%" }} aria-hidden="true">
      <span className="amo-chart-tip__title">{title}</span>
      <span className="amo-chart-tip__row"><strong>{value}</strong></span>
    </div>
  );
}

/**
 * A grid of cells in five steps of one hue (empty cells stay paper). Hover or arrow keys
 * read a cell. HTML grid, so it prerenders and fits any width.
 */
export function Heatmap({
  rows, columns, values, label, valueFormat, columnLabelEvery, scaleLabels, ramp, rowTotal, summary, showTable, className, style, ...rest
}: HeatmapProps) {
  const { labels: t, locale } = useWords();
  const max = Math.max(0, ...values.flat());
  const fmt = valueFormat ?? ((n: number) => formatValue(n, max, locale));
  const step = (v: number) => (v <= 0 || max <= 0 ? 0 : Math.min(5, Math.max(1, Math.ceil((v / max) * 5))));
  const every = columnLabelEvery ?? Math.max(1, Math.ceil(columns.length / 12));
  const [active, setActive] = useState<[number, number] | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const [r, c] = active ?? [0, -1];
    const moves: Record<string, [number, number]> = {
      ArrowRight: [r, Math.min(columns.length - 1, c + 1)], ArrowLeft: [r, Math.max(0, c - 1)],
      ArrowDown: [Math.min(rows.length - 1, r + 1), Math.max(0, c)], ArrowUp: [Math.max(0, r - 1), Math.max(0, c)],
      Home: [r, 0], End: [r, columns.length - 1],
    };
    if (e.key === "Escape") { setActive(null); return; }
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    setActive(m);
  };
  const tip = useMemo(() => {
    if (!active || !gridRef.current) return null;
    const cell = gridRef.current.querySelector<HTMLElement>(`[data-cell="${active[0]}-${active[1]}"]`);
    if (!cell) return null;
    return { x: cell.offsetLeft + cell.offsetWidth / 2, y: cell.offsetTop, w: gridRef.current.clientWidth };
  }, [active]);
  const totals = rowTotal && rows.map((_, r) => {
    const v = rowTotal.value(values[r] ?? [], r);
    return valueFormat ? valueFormat(v) : formatValue(v, undefined, locale);
  });
  const activeVal = active ? values[active[0]]?.[active[1]] ?? 0 : 0;
  const activeText = active ? `${rows[active[0]]} ${columns[active[1]]}: ${fmt(activeVal)}` : "";
  return (
    <div
      className={cx("amo-heatmap", ramp === "accent" && "amo-heatmap--accent", totals && "amo-heatmap--totals", className)}
      style={{ "--cols": columns.length, ...style } as CSSProperties}
      {...rest}
    >
      {summary != null && <p className="amo-chart__summary" id={`${id}-summary`}>{summary}</p>}
      <div
        ref={gridRef}
        className="amo-heatmap__grid"
        tabIndex={0}
        role="group"
        aria-label={t.chart.readCells(label)}
        aria-describedby={summary != null ? `${id}-summary ${id}-scale` : `${id}-scale`}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        <span />
        {columns.map((col, c) => <span key={c} className="amo-heatmap__col" aria-hidden="true">{c % every === 0 ? col : ""}</span>)}
        {rowTotal && <span className="amo-heatmap__total" aria-hidden="true">{rowTotal.label}</span>}
        {rows.map((row, r) => (
          <HeatRow
            key={r}
            row={r}
            name={row}
            steps={columns.map((_, c) => step(values[r]?.[c] ?? 0)).join("")}
            active={active?.[0] === r ? active[1] : -1}
            total={totals?.[r]}
            onRead={setActive}
          />
        ))}
        {active && tip && (
          <HeatTip x={tip.x} y={tip.y} width={tip.w} title={`${rows[active[0]]} · ${columns[active[1]]}`} value={fmt(activeVal)} />
        )}
        <Live text={activeText} />
      </div>
      <div className="amo-heatmap__scale" id={`${id}-scale`}>
        <span>{scaleLabels?.[0] ?? t.chart.less}</span>
        {[0, 1, 2, 3, 4, 5].map((s) => <span key={s} className={cx("amo-heatmap__cell", `amo-heat-${s}`)} aria-hidden="true" />)}
        <span>{scaleLabels?.[1] ?? t.chart.more}</span>
        <span className="amo-sr-only">{t.chart.scale(fmt(max))}</span>
      </div>
      <DataTable
        caption={label}
        visible={showTable}
        head={["", ...columns, ...(rowTotal ? [rowTotal.label] : [])]}
        rows={rows.map((row, r) => [row, ...columns.map((_, c) => fmt(values[r]?.[c] ?? 0)), ...(totals ? [totals[r]!] : [])])}
      />
    </div>
  );
}
