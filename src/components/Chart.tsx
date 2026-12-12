import {
  useId, useLayoutEffect, useMemo, useRef, useState,
  type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode,
} from "react";
import { formatNumber, formatPercent } from "../format";
import { useLink } from "../link";
import { cx } from "../utils";
import { useWords } from "./Provider";

/* ============================================================
   Shared: colors, numbers, scales, size
   ============================================================ */

/** A categorical slot (1–8) or any CSS color. */
export type ChartColor = number | string;
export interface ChartSeries {
  /** Key of the value in each data row. */
  key: string;
  label: string;
  /** Default: the next categorical slot; a lone series is ink. */
  color?: ChartColor;
}
export type ChartRow = Record<string, unknown>;

const slot = (n: number) => `var(--amo-chart-${((n - 1) % 8) + 1})`;
const resolveColor = (c: ChartColor | undefined, index: number, total: number) =>
  c === undefined ? (total === 1 ? "var(--amo-chart-ink)" : slot(index + 1)) : typeof c === "number" ? slot(c) : c;
/** Text color for a fill: the chart colors have a matching one, any other color gets white. */
const textOn = (fill: string) => (fill.startsWith("var(--amo-chart-") ? fill.replace("--amo-chart-", "--amo-on-chart-") : "#ffffff");

const FULL = { maximumFractionDigits: 2 };
const COMPACT = { notation: "compact", maximumFractionDigits: 1 } as const;
/** Full under 10,000 (1,284), compact above (12.9K). Pass the axis maximum to keep one style per axis. */
export function formatValue(n: number, scaleMax = Math.abs(n), locale?: string): string {
  return formatNumber(n, locale, Math.abs(scaleMax) >= 10000 ? COMPACT : FULL);
}

/** Round axis ticks covering [lo, hi]: steps of 1, 2, 2.5 or 5 × 10ⁿ. */
export function niceTicks(lo: number, hi: number, count = 4): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (hi === lo) hi = lo + (lo === 0 ? 1 : Math.abs(lo));
  const raw = (hi - lo) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const out: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) out.push(Math.round(v / step) * step);
  return out;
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

/** Which x labels to print: every nth, plus the last, never crowding it. */
function labelIndexes(n: number, every: number): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < n; i += every) if (n - 1 - i >= every * 0.6 || i === 0) out.add(i);
  if (n > 0) out.add(n - 1);
  return out;
}

/** Approximate width of an 11px mono axis label. */
const textW = (s: string) => s.length * 6.7;

/* ============================================================
   Legend, tooltip, table
   ============================================================ */
export interface ChartLegendItem { label: ReactNode; color: string; kind?: "line" | "rect" }
/** Keys for two or more series. Text stays in ink; the mark beside it carries the color. */
export function ChartLegend({ items, className, ...rest }: { items: readonly ChartLegendItem[] } & ComponentPropsWithRef<"ul">) {
  return (
    <ul role="list" className={cx("amo-chart-legend", className)} {...rest}>
      {items.map((it, i) => (
        <li key={i}>
          <span className={cx("amo-chart-key", it.kind === "line" && "amo-chart-key--line")} style={{ "--key": it.color } as CSSProperties} aria-hidden="true" />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

interface TipRow { label: string; value: string; color: string; kind?: "line" | "rect" }
function Tooltip({ x, y, width, title, rows }: { x: number; y: number; width: number; title: string; rows: TipRow[] }) {
  const flip = x > width * 0.6;
  return (
    <div
      className="amo-chart-tip"
      style={{ left: x, top: y, translate: flip ? "calc(-100% - 12px) 0" : "12px 0" }}
      aria-hidden="true"
    >
      <span className="amo-chart-tip__title">{title}</span>
      {rows.map((r) => (
        <span key={r.label} className="amo-chart-tip__row">
          <span className={cx("amo-chart-key", r.kind !== "rect" && "amo-chart-key--line")} style={{ "--key": r.color } as CSSProperties} />
          <strong>{r.value}</strong>
          <span>{r.label}</span>
        </span>
      ))}
    </div>
  );
}

function DataTable({ caption, head, rows, visible }: { caption: string; head: string[]; rows: (string | number)[][]; visible?: boolean }) {
  const { labels: t } = useWords();
  const table = (
    <table className="amo-chart-table">
      <caption className={visible ? "amo-sr-only" : undefined}>{caption}</caption>
      <thead><tr>{head.map((h, i) => (h ? <th key={i} scope="col">{h}</th> : <td key={i} />))}</tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>
        ))}
      </tbody>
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
}

/** Live text for keyboard readers: what the focused point says. */
function Live({ text }: { text: string }) {
  return <span className="amo-sr-only" aria-live="polite">{text}</span>;
}

/* ============================================================
   Cartesian base (line and bar share axes, hover, keyboard)
   ============================================================ */
export interface ReferenceLine { value: number; label: string }

interface CartesianCommon extends Omit<ComponentPropsWithRef<"div">, "children"> {
  data: readonly ChartRow[];
  /** Key of the x value (a category or a date string) in each row. */
  x: string;
  series: readonly ChartSeries[];
  /** Accessible name: what the chart shows. */
  label: string;
  /** Plot height in px. Default 220. */
  height?: number;
  xFormat?: (value: unknown, index: number) => string;
  yFormat?: (value: number) => string;
  /** Dashed lines for a target, limit or average. */
  referenceLines?: readonly ReferenceLine[];
  /** Show the data table under the chart (it is always there for screen readers). */
  showTable?: boolean;
  /** Hide the legend (shown by default for two or more series). */
  hideLegend?: boolean;
}

function useCartesian(props: CartesianCommon, kind: "line" | "bar", stacked: boolean) {
  const { locale } = useWords();
  const { data, x, series, height = 220, xFormat, yFormat, referenceLines = [] } = props;
  const n = data.length;
  const colors = series.map((s, i) => resolveColor(s.color, i, series.length));
  const xs = data.map((row, i) => (xFormat ? xFormat(row[x], i) : String(row[x] ?? "")));

  let lo = Infinity, hi = -Infinity;
  data.forEach((row) => {
    if (stacked) {
      let pos = 0, neg = 0;
      series.forEach((s) => { const v = num(row[s.key]) ?? 0; if (v >= 0) pos += v; else neg += v; });
      hi = Math.max(hi, pos); lo = Math.min(lo, neg);
    } else {
      series.forEach((s) => { const v = num(row[s.key]); if (v !== null) { hi = Math.max(hi, v); lo = Math.min(lo, v); } });
    }
  });
  referenceLines.forEach((r) => { hi = Math.max(hi, r.value); lo = Math.min(lo, r.value); });
  if (!Number.isFinite(hi)) { lo = 0; hi = 1; }
  const ticks = niceTicks(Math.min(0, lo), Math.max(0, hi), height < 160 ? 3 : 4);
  const y0 = ticks[0]!, y1 = ticks.at(-1)!;
  const fmt = yFormat ?? ((v: number) => formatValue(v, Math.max(Math.abs(y0), Math.abs(y1)), locale));
  const left = Math.ceil(Math.max(...ticks.map((t) => textW(fmt(t))))) + 10;
  return { n, colors, xs, ticks, y0, y1, fmt, left, height, kind };
}

/* ============================================================
   Line and area chart
   ============================================================ */
export interface LineChartProps extends CartesianCommon {
  /** Fill a 10% wash under each line. */
  area?: boolean;
  /** Print the last value at the end of a lone line. Default true. */
  endLabel?: boolean;
}

/**
 * Trend over an ordered x (days, hours). Crosshair and one tooltip for every series;
 * arrow keys walk the points when focused. Zero-based unless the data goes negative.
 */
export function LineChart(props: LineChartProps) {
  const { data, series, label, area, endLabel = true, referenceLines = [], showTable, hideLegend, className, x: _x, xFormat: _xf, yFormat: _yf, height: _h, ...rest } = props;
  const { labels: t } = useWords();
  const c = useCartesian(props, "line", false);
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [active, setActive] = useState<number | null>(null);
  const top = 12, bottom = 26;
  const lone = series.length === 1;
  const last = (key: string) => { for (let i = c.n - 1; i >= 0; i--) { const v = num(data[i]![key]); if (v !== null) return [i, v] as const; } return null; };
  const endText = lone && endLabel ? last(series[0]!.key) : null;
  const right = 12 + (endText ? textW(c.fmt(endText[1])) + 10 : 0);
  const pw = Math.max(10, width - c.left - right);
  const ph = c.height - top - bottom;
  const X = (i: number) => c.left + (c.n <= 1 ? pw / 2 : (i * pw) / (c.n - 1));
  const Y = (v: number) => top + (1 - (v - c.y0) / (c.y1 - c.y0 || 1)) * ph;

  const paths = series.map((s) => {
    let d = "", a = "", open = false, startX = 0, lastX = 0;
    data.forEach((row, i) => {
      const v = num(row[s.key]);
      if (v === null) {
        if (open && area) a += `L${lastX},${Y(Math.max(c.y0, 0))}L${startX},${Y(Math.max(c.y0, 0))}Z`;
        open = false;
        return;
      }
      const px = X(i), py = Y(v);
      d += `${open ? "L" : "M"}${px},${py}`;
      if (area) a += open ? `L${px},${py}` : `M${px},${py}`;
      if (!open) startX = px;
      open = true;
      lastX = px;
    });
    if (open && area) a += `L${lastX},${Y(Math.max(c.y0, 0))}L${startX},${Y(Math.max(c.y0, 0))}Z`;
    return { d, a };
  });

  const maxLabels = Math.max(2, Math.floor(pw / (Math.max(...c.xs.map(textW), 24) + 18)));
  const every = Math.max(1, Math.ceil(c.n / maxLabels));
  const xLabels = labelIndexes(c.n, every);
  const pick = (e: ReactPointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - box.left) / box.width;
    setActive(Math.max(0, Math.min(c.n - 1, Math.round(rel * (c.n - 1)))));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = active ?? -1;
    const keys: Record<string, number> = { ArrowRight: at + 1, ArrowLeft: at < 0 ? c.n - 1 : at - 1, Home: 0, End: c.n - 1 };
    if (e.key === "Escape") { setActive(null); return; }
    const next = keys[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(c.n - 1, next)));
  };
  const tipRows = (i: number): TipRow[] => series.flatMap((s, k) => {
    const v = num(data[i]![s.key]);
    return v === null ? [] : [{ label: s.label, value: c.fmt(v), color: c.colors[k]!, kind: "line" as const }];
  });
  const activeText = active === null ? "" : `${c.xs[active]}: ${tipRows(active).map((r) => `${r.label} ${r.value}`).join(", ")}`;

  return (
    <div className={cx("amo-chart", className)} {...rest}>
      {!lone && !hideLegend && <ChartLegend items={series.map((s, i) => ({ label: s.label, color: c.colors[i]!, kind: "line" }))} />}
      <div
        ref={ref}
        className="amo-chart__plot"
        tabIndex={0}
        role="group"
        aria-label={t.chart.readValues(label)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        <svg width={width} height={c.height} role="img" aria-label={label} className="amo-chart__svg">
          {c.ticks.map((v) => (
            <g key={v}>
              <line className={cx("amo-chart__grid", v === 0 && "amo-chart__grid--zero")} x1={c.left} x2={c.left + pw} y1={Y(v)} y2={Y(v)} />
              <text className="amo-chart__tick" x={c.left - 8} y={Y(v)} textAnchor="end" dominantBaseline="middle">{c.fmt(v)}</text>
            </g>
          ))}
          {c.xs.map((s, i) => xLabels.has(i) ? (
            <text key={i} className="amo-chart__tick" x={X(i)} y={c.height - 8} textAnchor={c.n > 1 && i === 0 ? "start" : i === c.n - 1 && c.n > 1 ? "end" : "middle"}>{s}</text>
          ) : null)}
          {area && paths.map((p, k) => <path key={`a${k}`} d={p.a} fill={c.colors[k]} className="amo-chart__area" />)}
          {referenceLines.map((r) => (
            <g key={r.label} className="amo-chart__ref">
              <line x1={c.left} x2={c.left + pw} y1={Y(r.value)} y2={Y(r.value)} />
              <text x={c.left + 4} y={Y(r.value) - 6}>{`${r.label} ${c.fmt(r.value)}`}</text>
            </g>
          ))}
          {paths.map((p, k) => <path key={`l${k}`} d={p.d} stroke={c.colors[k]} className="amo-chart__line" />)}
          {endText && (
            <g>
              <circle className="amo-chart__dot" cx={X(endText[0])} cy={Y(endText[1])} r={4} fill={c.colors[0]} />
              <text className="amo-chart__end" x={X(endText[0]) + 9} y={Y(endText[1])} dominantBaseline="middle">{c.fmt(endText[1])}</text>
            </g>
          )}
          {active !== null && (
            <g>
              <line className="amo-chart__crosshair" x1={X(active)} x2={X(active)} y1={top} y2={top + ph} />
              {series.map((s, k) => {
                const v = num(data[active]![s.key]);
                return v === null ? null : <circle key={s.key} className="amo-chart__dot" cx={X(active)} cy={Y(v)} r={4} fill={c.colors[k]} />;
              })}
            </g>
          )}
          <rect
            className="amo-chart__hit"
            x={c.left - 6} y={top} width={pw + 12} height={ph}
            onPointerMove={pick}
            onPointerDown={pick}
            onPointerLeave={() => setActive(null)}
          />
        </svg>
        {active !== null && <Tooltip x={X(active)} y={top} width={width} title={c.xs[active]!} rows={tipRows(active)} />}
        <Live text={activeText} />
      </div>
      <DataTable
        caption={label}
        visible={showTable}
        head={["", ...series.map((s) => s.label)]}
        rows={data.map((row, i) => [c.xs[i]!, ...series.map((s) => { const v = num(row[s.key]); return v === null ? "—" : c.fmt(v); })])}
      />
    </div>
  );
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
export function BarChart(props: BarChartProps) {
  const {
    data, series, label, stacked = false, valueLabels, highlight, gap = "normal", referenceLines = [], showTable, hideLegend, className,
    x: _x, xFormat: _xf, yFormat: _yf, height: _h, ...rest
  } = props;
  const { labels: t } = useWords();
  const c = useCartesian(props, "bar", stacked && series.length > 1);
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [active, setActive] = useState<number | null>(null);
  const top = valueLabels ? 22 : 12, bottom = 26, right = 8;
  const lone = series.length === 1;
  const pw = Math.max(10, width - c.left - right);
  const ph = c.height - top - bottom;
  const band = pw / Math.max(1, c.n);
  const Y = (v: number) => top + (1 - (v - c.y0) / (c.y1 - c.y0 || 1)) * ph;
  const base = Y(Math.max(c.y0, Math.min(0, c.y1)));
  const groups = stacked || lone ? 1 : series.length;
  const barW = gap === "touch" && lone
    ? Math.max(1, band - 2)
    : Math.max(2, Math.min(24, (band * 0.72 - (groups - 1) * 2) / groups));
  const groupW = groups * barW + (groups - 1) * 2;
  const colorFor = (k: number, i: number) => {
    if (!lone || !highlight) return c.colors[k]!;
    return highlight(data[i]!, i) ? "var(--amo-chart-accent)" : "var(--amo-chart-base)";
  };

  const rects: ReactNode[] = [];
  const labels: ReactNode[] = [];
  // Value labels go on every column or on none: a few stray numbers read as noise.
  const labelsFit = !!valueLabels && lone && data.every((row) => { const v = num(row[series[0]!.key]); return v === null || band >= textW(c.fmt(v)) + 4; });
  data.forEach((row, i) => {
    const x0 = c.left + band * i + (band - groupW) / 2;
    if (stacked && !lone) {
      let pos = 0, neg = 0;
      series.forEach((s, k) => {
        const v = num(row[s.key]) ?? 0;
        if (v === 0) return;
        const from = v > 0 ? pos : neg;
        const to = from + v;
        if (v > 0) pos = to; else neg = to;
        const yA = Y(Math.max(from, to)), yB = Y(Math.min(from, to));
        const first = from === 0;
        // A 2px surface gap between stacked segments (cut from the side nearer the baseline).
        const h = Math.max(0, yB - yA - (first ? 0 : 2));
        const yy = v > 0 ? yA : yA + (first ? 0 : 2);
        rects.push(<rect key={`${i}-${k}`} x={x0} y={yy} width={barW} height={h} fill={c.colors[k]} className="amo-chart__bar" />);
      });
    } else {
      series.forEach((s, k) => {
        const v = num(row[s.key]);
        if (v === null) return;
        const yv = Y(v);
        const xx = x0 + (lone || stacked ? 0 : k * (barW + 2));
        rects.push(
          <rect key={`${i}-${k}`} x={xx} y={Math.min(yv, base)} width={barW} height={Math.max(v === 0 ? 0 : 1, Math.abs(base - yv))} fill={colorFor(k, i)} className="amo-chart__bar" />,
        );
        if (labelsFit) {
          labels.push(<text key={`v${i}`} className="amo-chart__value" x={xx + barW / 2} y={(v >= 0 ? yv : base) - 6} textAnchor="middle">{c.fmt(v)}</text>);
        }
      });
    }
  });

  const maxLabels = Math.max(2, Math.floor(pw / (Math.max(...c.xs.map(textW), 24) + 18)));
  const every = Math.max(1, Math.ceil(c.n / maxLabels));
  const pick = (e: ReactPointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setActive(Math.max(0, Math.min(c.n - 1, Math.floor(((e.clientX - box.left) / box.width) * c.n))));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = active ?? -1;
    const keys: Record<string, number> = { ArrowRight: at + 1, ArrowLeft: at < 0 ? c.n - 1 : at - 1, Home: 0, End: c.n - 1 };
    if (e.key === "Escape") { setActive(null); return; }
    const next = keys[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(c.n - 1, next)));
  };
  const tipRows = (i: number): TipRow[] => series.flatMap((s, k) => {
    const v = num(data[i]![s.key]);
    return v === null ? [] : [{ label: s.label, value: c.fmt(v), color: colorFor(k, i), kind: "rect" as const }];
  });
  const activeText = active === null ? "" : `${c.xs[active]}: ${tipRows(active).map((r) => `${r.label} ${r.value}`).join(", ")}`;

  return (
    <div className={cx("amo-chart", className)} {...rest}>
      {!lone && !hideLegend && <ChartLegend items={series.map((s, i) => ({ label: s.label, color: c.colors[i]!, kind: "rect" }))} />}
      <div ref={ref} className="amo-chart__plot" tabIndex={0} role="group" aria-label={t.chart.readValues(label)} onKeyDown={onKey} onBlur={() => setActive(null)}>
        <svg width={width} height={c.height} role="img" aria-label={label} className="amo-chart__svg">
          {active !== null && <rect className="amo-chart__band" x={c.left + band * active} y={top} width={band} height={ph} />}
          {c.ticks.map((v) => (
            <g key={v}>
              <line className={cx("amo-chart__grid", v === 0 && "amo-chart__grid--zero")} x1={c.left} x2={c.left + pw} y1={Y(v)} y2={Y(v)} />
              <text className="amo-chart__tick" x={c.left - 8} y={Y(v)} textAnchor="end" dominantBaseline="middle">{c.fmt(v)}</text>
            </g>
          ))}
          {c.xs.map((s, i) => (i % every === 0 ? (
            <text key={i} className="amo-chart__tick" x={c.left + band * i + band / 2} y={c.height - 8} textAnchor="middle">{s}</text>
          ) : null))}
          {rects}
          {referenceLines.map((r) => (
            <g key={r.label} className="amo-chart__ref">
              <line x1={c.left} x2={c.left + pw} y1={Y(r.value)} y2={Y(r.value)} />
              <text x={c.left + 4} y={Y(r.value) - 6}>{`${r.label} ${c.fmt(r.value)}`}</text>
            </g>
          ))}
          {labels}
          <rect className="amo-chart__hit" x={c.left} y={top} width={pw} height={ph} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)} />
        </svg>
        {active !== null && <Tooltip x={c.left + band * active + band / 2} y={top} width={width} title={c.xs[active]!} rows={tipRows(active)} />}
        <Live text={activeText} />
      </div>
      <DataTable
        caption={label}
        visible={showTable}
        head={["", ...series.map((s) => s.label)]}
        rows={data.map((row, i) => [c.xs[i]!, ...series.map((s) => { const v = num(row[s.key]); return v === null ? "—" : c.fmt(v); })])}
      />
    </div>
  );
}

export interface HistogramProps extends Omit<BarChartProps, "data" | "x" | "series" | "gap" | "stacked"> {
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
   Bar list: ranked horizontal bars in HTML
   ============================================================ */
export interface BarListItem {
  label: ReactNode;
  value: number;
  /** Text on the right instead of the formatted value ("1,284 · 32%"). */
  hint?: ReactNode;
  href?: string;
  /** Leading glyph or Avatar. */
  icon?: ReactNode;
}
export interface BarListProps extends Omit<ComponentPropsWithRef<"ol">, "children"> {
  items: readonly BarListItem[];
  /** Rows that get the accent (index in items). */
  highlight?: number | readonly number[];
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
export interface SparklineProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  values: readonly (number | null)[];
  /** Accessible summary, e.g. "Messages, last 14 days, rising". Omit to hide it from screen readers. */
  label?: string;
  /** Height in px. Default 32. Width follows the container. */
  height?: number;
  area?: boolean;
  /** Line color. Default ink. */
  color?: string;
  /** Square dot on the last point. Default true. */
  endDot?: boolean;
}
/** A word-sized trend with no axes. Scales to its box, so it prerenders. */
export function Sparkline({ values, label, height = 32, area, color, endDot = true, className, style, ...rest }: SparklineProps) {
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
  return (
    <span
      className={cx("amo-sparkline", className)}
      style={{ height, "--spark": color ?? "var(--amo-chart-ink)", ...style } as CSSProperties}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
    >
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
        {area && a && <path d={a} className="amo-sparkline__area" />}
        <path d={d} className="amo-sparkline__line" />
      </svg>
      {endDot && lastP && <span className="amo-sparkline__dot" style={{ left: `${X(lastP.i)}%`, top: `${(Y(lastP.v) / 32) * 100}%` }} />}
    </span>
  );
}

/* ============================================================
   Donut
   ============================================================ */
export interface ChartPart { label: string; value: number; color?: ChartColor }
export interface DonutChartProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  parts: readonly ChartPart[];
  label: string;
  /** Outer size in px. Default 168. */
  size?: number;
  /** Ring thickness in px. Default 22. */
  thickness?: number;
  /** Big number in the middle. Default: the total. Pass null for none. */
  center?: ReactNode | null;
  /** Caption under the middle number. */
  centerLabel?: ReactNode;
  valueFormat?: (n: number) => string;
  /** Parts past this many fold into "Other". Default 6 (8 at most). */
  maxParts?: number;
  /** Legend beside the ring (default) or below it. */
  legend?: "side" | "below";
}

function foldParts(parts: readonly ChartPart[], max: number, other: string): ChartPart[] {
  const sorted = [...parts].filter((p) => p.value > 0);
  if (sorted.length <= max) return sorted;
  const keep = [...sorted].sort((a, b) => b.value - a.value).slice(0, max - 1);
  const rest = sorted.filter((p) => !keep.includes(p)).reduce((s, p) => s + p.value, 0);
  return [...sorted.filter((p) => keep.includes(p)), { label: other, value: rest, color: "var(--amo-chart-other)" }];
}

/** Shares of one whole, with 2px gaps between parts. The legend carries every value and share. */
export function DonutChart({
  parts, label, size = 168, thickness = 22, center, centerLabel, valueFormat, maxParts = 6, legend = "side", className, ...rest
}: DonutChartProps) {
  const { labels: t, locale } = useWords();
  const shown = foldParts(parts, Math.min(8, maxParts), t.chart.other);
  const total = shown.reduce((s, p) => s + p.value, 0);
  const fmt = valueFormat ?? ((n: number) => formatValue(n, total, locale));
  const [hover, setHover] = useState<number | null>(null);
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
  return (
    <div className={cx("amo-donut", legend === "below" && "amo-donut--below", className)} {...rest}>
      <div className="amo-donut__ring" style={{ width: size, height: size }}>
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
                className={cx("amo-donut__part", hover !== null && hover !== i && "is-dim")}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
              />
            );
          })}
        </svg>
        {center !== null && (
          <span className="amo-donut__center" aria-hidden="true">
            <strong>{hover !== null ? pct(arcs[hover]!.p.value) : center ?? fmt(total)}</strong>
            {(hover !== null || centerLabel != null) && <span>{hover !== null ? arcs[hover]!.p.label : centerLabel}</span>}
          </span>
        )}
      </div>
      <ul role="list" className="amo-donut__legend">
        {arcs.map(({ p, i, color }) => (
          <li
            key={i}
            className={cx(hover === i && "is-active")}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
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
  parts: readonly ChartPart[];
  label: string;
  /** thin: 8px, no text. tall: 28px, each share printed inside. Default "thin". */
  size?: "thin" | "tall";
  valueFormat?: (n: number) => string;
  /** Legend under the bar. Default true. */
  legend?: boolean;
}
/** Shares as one bar (text vs voice, roles in a server). The legend names the parts in order. */
export function SegmentedBar({ parts, label, size = "thin", valueFormat, legend = true, className, ...rest }: SegmentedBarProps) {
  const { locale } = useWords();
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((s, p) => s + p.value, 0);
  const fmt = valueFormat ?? ((n: number) => formatValue(n, total, locale));
  const pct = (v: number) => formatPercent(total ? v / total : 0, locale);
  const colors = shown.map((p, i) => resolveColor(p.color, i, Math.max(2, shown.length)));
  return (
    <div className={cx("amo-segbar", `amo-segbar--${size}`, className)} {...rest}>
      <div className="amo-segbar__bar" role="img" aria-label={`${label}: ${shown.map((p) => `${p.label} ${fmt(p.value)} (${pct(p.value)})`).join(", ")}`}>
        {shown.map((p, i) => (
          <span key={p.label} style={{ flexGrow: p.value, background: colors[i], color: textOn(colors[i]!) }} title={`${p.label}: ${fmt(p.value)} (${pct(p.value)})`}>
            {size === "tall" && <span className="amo-segbar__text">{pct(p.value)}</span>}
          </span>
        ))}
      </div>
      {legend && (
        <ChartLegend
          items={shown.map((p, i) => ({ label: <>{p.label} <span className="amo-segbar__amount">{fmt(p.value)}{size === "thin" ? ` · ${pct(p.value)}` : ""}</span></>, color: colors[i]! }))}
        />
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
  label: string;
  valueFormat?: (n: number) => string;
  /** Show every nth column name. Default: fit about 12. */
  columnLabelEvery?: number;
  /** Words at the two ends of the scale. Default ["Less", "More"]. */
  scaleLabels?: [string, string];
  showTable?: boolean;
}

/**
 * A grid of cells in five steps of one hue (empty cells stay paper). Hover or arrow keys
 * read a cell. HTML grid, so it prerenders and fits any width.
 */
export function Heatmap({
  rows, columns, values, label, valueFormat, columnLabelEvery, scaleLabels, showTable, className, style, ...rest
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
  const activeVal = active ? values[active[0]]?.[active[1]] ?? 0 : 0;
  const activeText = active ? `${rows[active[0]]} ${columns[active[1]]}: ${fmt(activeVal)}` : "";
  return (
    <div className={cx("amo-heatmap", className)} style={{ "--cols": columns.length, ...style } as CSSProperties} {...rest}>
      <div
        ref={gridRef}
        className="amo-heatmap__grid"
        tabIndex={0}
        role="group"
        aria-label={t.chart.readCells(label)}
        aria-describedby={`${id}-scale`}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        <span />
        {columns.map((col, c) => <span key={c} className="amo-heatmap__col" aria-hidden="true">{c % every === 0 ? col : ""}</span>)}
        {rows.map((row, r) => (
          <div key={r} className="amo-heatmap__row" role="presentation">
            <span className="amo-heatmap__rowname" aria-hidden="true">{row}</span>
            {columns.map((_, c) => {
              const v = values[r]?.[c] ?? 0;
              return (
                <span
                  key={c}
                  data-cell={`${r}-${c}`}
                  className={cx("amo-heatmap__cell", `amo-heat-${step(v)}`, active?.[0] === r && active?.[1] === c && "is-active")}
                  onPointerEnter={() => setActive([r, c])}
                />
              );
            })}
          </div>
        ))}
        {active && tip && (
          <div className="amo-chart-tip" aria-hidden="true" style={{ left: tip.x, top: tip.y, translate: tip.x > tip.w * 0.6 ? "calc(-100% - 8px) -100%" : "8px -100%" }}>
            <span className="amo-chart-tip__title">{rows[active[0]]} · {columns[active[1]]}</span>
            <span className="amo-chart-tip__row"><strong>{fmt(activeVal)}</strong></span>
          </div>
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
        head={["", ...columns]}
        rows={rows.map((row, r) => [row, ...columns.map((_, c) => fmt(values[r]?.[c] ?? 0))])}
      />
    </div>
  );
}
