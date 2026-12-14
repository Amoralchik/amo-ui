import {
  Children, Fragment, useEffect, useId, useMemo, useRef, useState,
  type ComponentPropsWithRef, type CSSProperties, type Key, type ReactNode,
} from "react";
import { cx, frameClass, isolate, isRtl, px, seededRandom, vars, type Frame, type Length } from "../utils";
import { accentTokens } from "../accent";
import { useLink } from "../link";
import { useWords } from "./Provider";

/* ============================================================
   Table
   ============================================================ */
export type SortDirection = "ascending" | "descending";
export interface SortState<K extends string = string> {
  /** The column's `key`. */
  key: K;
  direction: SortDirection;
}

export interface TableColumn<T, K extends string = string> {
  /** The field of the row, or any other name together with `render`. */
  key: K;
  /** Text of the header cell. */
  header: ReactNode;
  /** Cell content. Default: row[key]. */
  render?: (row: T, index: number) => ReactNode;
  /** Value used for sorting. Default: row[key]. Setting it makes the column sortable. */
  sortValue?: (row: T) => string | number | null | undefined;
  /** Sort by row[key] without a sortValue. */
  sortable?: boolean;
  /** Default: the end for numeric columns. */
  align?: "start" | "center" | "end";
  /** Monospace cells (ids, hashes, timestamps). */
  mono?: boolean;
  /** Any CSS width. */
  width?: Length;
  /** The column never gets narrower; the table scrolls sideways instead. */
  minWidth?: Length;
  /** For numbers: aligned to the end, and never broken over two lines. */
  numeric?: boolean;
  /** Use a <th scope="row"> for this column's cells. */
  rowHeader?: boolean;
  /** First click sorts this way. Default "ascending"; "descending" suits counts. */
  firstSort?: SortDirection;
  /** Keep the column in view while the table scrolls sideways. A length is its left offset. */
  pin?: boolean | Length;
}

export interface TableProps<T, K extends string = string> extends Omit<ComponentPropsWithRef<"table">, "children" | "frame"> {
  /** What to show of each row. */
  columns: readonly TableColumn<T, K>[];
  /** The data. */
  rows: readonly T[];
  /** Stable key per row. Default: index. */
  rowKey?: (row: T, index: number) => Key;
  /** Name of the table. */
  caption?: ReactNode;
  /** Shown when rows is empty. */
  empty?: ReactNode;
  /** Lower rows. */
  dense?: boolean;
  /** Shades every second row. */
  striped?: boolean;
  /** Vertical rules between cells. */
  ruled?: boolean;
  /** Leading 01, 02… column. */
  numbered?: boolean;
  /** Controlled sort. */
  sort?: SortState<K> | null;
  /** First sorting, when uncontrolled. */
  defaultSort?: SortState<K> | null;
  /** Called when a header is clicked. null means unsorted. */
  onSortChange?: (sort: SortState<K> | null) => void;
  /** Rows already come sorted (by a server, say): headers only report the choice. */
  manualSort?: boolean;
  /** Rows to mark aria-selected. */
  isSelected?: (row: T) => boolean;
  /** Max height before the body scrolls (header stays). */
  maxHeight?: Length;
  /** "brackets" or "plain". Default: what the skin sets. */
  frame?: Frame;
  /** Class for the outer frame. The table scrolls in a box inside it. */
  wrapperClassName?: string;
  /** @internal DataTable's cards: names each cell, and keeps the roles that CSS takes away from a restyled table. */
  cardLabel?: (column: TableColumn<T, K>) => string;
}

/** @internal */
export const cellValue = <T,>(row: T, key: string): unknown => (row as Record<string, unknown>)[key];

/** @internal Rows with their original index, in sort order. Missing values go last either way. */
export function sortRows<T>(rows: readonly T[], columns: readonly TableColumn<T, string>[], sort: SortState | null, locale?: string): (readonly [T, number])[] {
  const indexed = rows.map((r, i) => [r, i] as const);
  const col = sort && columns.find((c) => c.key === sort.key);
  if (!col) return indexed;
  const get = col.sortValue ?? ((r: T) => cellValue(r, col.key) as string | number | null | undefined);
  const dir = sort.direction === "ascending" ? 1 : -1;
  return indexed.sort(([a], [b]) => {
    const va = get(a), vb = get(b);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
    return String(va).localeCompare(String(vb), locale, { numeric: true }) * dir;
  });
}

/** Marks the sides where columns are scrolled out of view, for the shade at the edge. */
function useOverflowHint() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const frame = el.parentElement!;
    const measure = () => {
      const at = Math.abs(el.scrollLeft);
      frame.toggleAttribute("data-more-start", at > 1);
      frame.toggleAttribute("data-more-end", el.scrollWidth - el.clientWidth - at > 1);
      // The shade starts where the pinned columns end.
      const pin = at > 1 ? [...el.querySelectorAll("thead [data-pin]")].at(-1)?.getBoundingClientRect() : undefined;
      const box = el.getBoundingClientRect();
      frame.style.setProperty("--_pin", `${pin ? Math.max(0, isRtl(el) ? box.right - pin.left : pin.right - box.left) : 0}px`);
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    if (el.firstElementChild) ro?.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", measure); ro?.disconnect(); };
  }, []);
  return ref;
}

/** Table with sortable columns (aria-sort), sticky header and tabular numbers. */
export function Table<T, K extends string = string>({
  columns, rows, rowKey, caption, empty: emptyProp, dense, striped, ruled, numbered,
  sort, defaultSort = null, onSortChange, manualSort, isSelected, maxHeight, frame, wrapperClassName, cardLabel, className, ...rest
}: TableProps<T, K>) {
  const { labels: t, locale } = useWords();
  const scroller = useOverflowHint();
  const empty = emptyProp === undefined ? t.table.empty : emptyProp;
  const [inner, setInner] = useState<SortState<K> | null>(defaultSort);
  const current = sort === undefined ? inner : sort;

  const sorted = useMemo(
    () => sortRows(rows, columns as readonly unknown[] as readonly TableColumn<T, string>[], manualSort ? null : current, locale),
    [rows, columns, current, manualSort, locale],
  );

  const toggle = (key: K) => {
    const first = columns.find((c) => c.key === key)?.firstSort ?? "ascending";
    const next: SortState<K> | null =
      current?.key !== key ? { key, direction: first }
      : current.direction === first ? { key, direction: first === "ascending" ? "descending" : "ascending" }
      : null;
    if (sort === undefined) setInner(next);
    onSortChange?.(next);
  };

  const pad = String(rows.length).length < 2 ? 2 : String(rows.length).length;
  const pinned = (c: TableColumn<T, K>): CSSProperties | undefined =>
    // 1px past the edge: at fractional scaling, scrolled cells would peek through beside it.
    c.pin ? { insetInlineStart: c.pin === true ? -1 : px(c.pin) } : undefined;
  const alignOf = (c: TableColumn<T, K>) => {
    const align = c.align ?? (c.numeric ? "end" : "start");
    return align === "start" ? undefined : align;
  };
  const role = (name: string) => (cardLabel ? name : undefined);
  return (
    <div className={cx("amo-table-wrap", frameClass(frame), wrapperClassName)}>
      <div ref={scroller} className="amo-table-scroll" style={maxHeight !== undefined ? { maxHeight: px(maxHeight), overflowY: "auto" } : undefined}>
        <table role={role("table")} className={cx("amo-table", dense && "amo-table--dense", striped && "amo-table--striped", ruled && "amo-table--ruled", className)} {...rest}>
          {caption != null && <caption>{caption}</caption>}
          <thead role={role("rowgroup")}>
            <tr role={role("row")}>
              {numbered && <th scope="col" className="amo-table__index"><span className="amo-sr-only">{t.table.row}</span>#</th>}
              {columns.map((c) => {
                const canSort = c.sortable || c.sortValue !== undefined;
                const state = current?.key === c.key ? current.direction : undefined;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    role={role("columnheader")}
                    data-align={alignOf(c)}
                    aria-sort={canSort ? state ?? "none" : undefined}
                    data-pin={c.pin ? "" : undefined}
                    data-select={c.key === "__select" ? "" : undefined}
                    data-label={c.key === "__select" ? cardLabel?.(c) : undefined}
                    style={c.width !== undefined || c.minWidth !== undefined || c.pin ? { width: px(c.width), minWidth: px(c.minWidth), ...pinned(c) } : undefined}
                  >
                    {canSort ? <button type="button" className="amo-table__sort" onClick={() => toggle(c.key)}>{c.header}</button> : c.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody role={role("rowgroup")}>
            {sorted.length === 0 && (
              <tr role={role("row")} className="amo-table__empty"><td role={role("cell")} colSpan={columns.length + (numbered ? 1 : 0)}>{empty}</td></tr>
            )}
            {sorted.map(([row, original], i) => (
              <tr key={rowKey ? rowKey(row, original) : original} role={role("row")} aria-selected={isSelected ? isSelected(row) : undefined}>
                {numbered && <td className="amo-table__index">{String(i + 1).padStart(pad, "0")}</td>}
                {columns.map((c) => {
                  const content = c.render ? c.render(row, original) : isolate(cellValue(row, c.key) as ReactNode);
                  const props = {
                    role: role(c.rowHeader ? "rowheader" : "cell"),
                    "data-label": cardLabel?.(c),
                    "data-align": alignOf(c),
                    "data-select": (c.key as string) === "__select" ? "" : undefined,
                    "data-numeric": c.numeric ? "" : undefined,
                    "data-mono": c.mono ? "" : undefined,
                    "data-pin": c.pin ? "" : undefined,
                    style: pinned(c),
                  };
                  return c.rowHeader
                    ? <th key={c.key} scope="row" {...props}>{content}</th>
                    : <td key={c.key} {...props}>{content}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================
   Marquee
   ============================================================ */
export interface MarqueeProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Items to loop. An array is joined with `separator`. */
  children: ReactNode;
  /** Between the items. */
  separator?: ReactNode;
  /** Seconds per loop. Default 30. */
  duration?: number;
  /** Runs the other way. */
  reverse?: boolean;
  /** Pause on hover and focus. Default true. */
  pauseOnHover?: boolean;
  /** display: poster-size type. label: mono ticker. */
  variant?: "plain" | "display" | "label";
  /** Space between the items. */
  gap?: Length;
  /** Copies of the items per track, for short content on wide screens. Default 1. */
  repeat?: number;
}
/**
 * Endless horizontal ticker. The duplicate track is aria-hidden, so content is read once.
 * With prefers-reduced-motion it stops and wraps.
 */
export function Marquee({
  children, separator = "✦", duration = 30, reverse, pauseOnHover = true, variant = "plain", gap, repeat = 1,
  className, style, ...rest
}: MarqueeProps) {
  const items = Children.toArray(children);
  const row = (hidden: boolean) => (
    <div className="amo-marquee__track" aria-hidden={hidden || undefined}>
      {Array.from({ length: Math.max(1, repeat) }, (_, r) => (
        <Fragment key={r}>
          {items.map((it, i) => (
            <Fragment key={i}>
              <span className="amo-marquee__item">{it}</span>
              {separator != null && <span className="amo-marquee__sep" aria-hidden="true">{separator}</span>}
            </Fragment>
          ))}
        </Fragment>
      ))}
    </div>
  );
  return (
    <div
      className={cx("amo-marquee", reverse && "amo-marquee--reverse", pauseOnHover && "amo-marquee--pause", variant !== "plain" && `amo-marquee--${variant}`, className)}
      style={vars(style, { "--_dur": `${duration}s`, "--_gap": px(gap) })}
      {...rest}
    >
      {row(false)}
      {row(true)}
    </div>
  );
}

/* ============================================================
   Topo
   ============================================================ */
export interface TopoProps extends Omit<ComponentPropsWithRef<"svg">, "children"> {
  /** Same seed, same map. */
  seed?: string | number;
  /** Hills (and hollows) in the terrain. Default 3. */
  peaks?: number;
  /** Number of contour levels. Default 16. */
  levels?: number;
  /** Terrain noise, 0–1. Higher means wobblier lines. Default 0.5. */
  roughness?: number;
  /** Every nth line is drawn thicker. 0 disables. Default 5. */
  major?: number;
  /** Color of the lines. */
  color?: string;
  /** Width of the lines in px. */
  weight?: number;
  /** viewBox aspect, width / height. Default 4 / 3. The SVG covers its box (slice). */
  aspect?: number;
  /** Repeat a seamless tile this many pixels wide, instead of stretching one map over the box. For large areas. */
  tile?: number;
}

type Pt = [number, number];

/** Catmull-Rom through the points as cubic Béziers (open or closed). */
function smoothPath(pts: Pt[], closed: boolean): string {
  const n = pts.length;
  if (n < 2) return "";
  const p = (i: number): Pt => (closed ? pts[((i % n) + n) % n]! : pts[Math.min(n - 1, Math.max(0, i))]!);
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(pts[0]![0])},${f(pts[0]![1])}`;
  const end = closed ? n : n - 1;
  for (let i = 0; i < end; i++) {
    const [x0, y0] = p(i - 1), [x1, y1] = p(i), [x2, y2] = p(i + 1), [x3, y3] = p(i + 2);
    d += `C${f(x1 + (x2 - x0) / 6)},${f(y1 + (y2 - y0) / 6)} ${f(x2 - (x3 - x1) / 6)},${f(y2 - (y3 - y1) / 6)} ${f(x2)},${f(y2)}`;
  }
  return closed ? `${d}Z` : d;
}

/**
 * Marching squares over a height grid → chained contour lines for one level.
 * Segment endpoints are keyed by the grid edge they sit on, so segments join into polylines.
 */
function contour(grid: Float64Array, cols: number, rows: number, level: number, sx: number, sy: number): { pts: Pt[]; closed: boolean }[] {
  const v = (i: number, j: number) => grid[j * cols + i]!;
  const segs: [string, Pt, string, Pt][] = [];
  const edgePt = (i: number, j: number, horiz: boolean): [string, Pt] => {
    const a = v(i, j), b = horiz ? v(i + 1, j) : v(i, j + 1);
    const t = (level - a) / (b - a || 1e-9);
    return [horiz ? `h${i},${j}` : `v${i},${j}`, horiz ? [(i + t) * sx, j * sy] : [i * sx, (j + t) * sy]];
  };
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const idx = (v(i, j) > level ? 8 : 0) | (v(i + 1, j) > level ? 4 : 0) | (v(i + 1, j + 1) > level ? 2 : 0) | (v(i, j + 1) > level ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const T = () => edgePt(i, j, true), B = () => edgePt(i, j + 1, true);
      const L = () => edgePt(i, j, false), R = () => edgePt(i + 1, j, false);
      const add = (a: [string, Pt], b: [string, Pt]) => segs.push([a[0], a[1], b[0], b[1]]);
      switch (idx) {
        case 1: case 14: add(L(), B()); break;
        case 2: case 13: add(B(), R()); break;
        case 3: case 12: add(L(), R()); break;
        case 4: case 11: add(T(), R()); break;
        case 6: case 9: add(T(), B()); break;
        case 7: case 8: add(L(), T()); break;
        case 5: add(L(), T()); add(B(), R()); break;
        case 10: add(T(), R()); add(L(), B()); break;
      }
    }
  }
  // Chain segments through shared edge keys.
  const byKey = new Map<string, number[]>();
  segs.forEach(([ka, , kb], s) => {
    byKey.set(ka, [...(byKey.get(ka) ?? []), s]);
    byKey.set(kb, [...(byKey.get(kb) ?? []), s]);
  });
  const used = new Uint8Array(segs.length);
  const lines: { pts: Pt[]; closed: boolean }[] = [];
  const walk = (key: string, out: Pt[]) => {
    for (;;) {
      const next = byKey.get(key)?.find((s) => !used[s]);
      if (next === undefined) return key;
      used[next] = 1;
      const [ka, pa, kb, pb] = segs[next]!;
      if (ka === key) { out.push(pb); key = kb; } else { out.push(pa); key = ka; }
    }
  };
  for (let s = 0; s < segs.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const [ka, pa, kb, pb] = segs[s]!;
    const fwd: Pt[] = [pb];
    const endKey = walk(kb, fwd);
    const back: Pt[] = [];
    walk(ka, back);
    const pts = [...back.reverse(), pa, ...fwd];
    const closed = endKey === ka;
    if (closed) pts.pop();
    if (pts.length > 2) lines.push({ pts, closed });
  }
  return lines;
}

/** Cells a tile is drawn past its edges, so curves run through the seam without a kink. */
const OVERLAP = 3;

/** Contour-line pattern (a seeded height field traced with marching squares). Decorative. */
export function Topo({
  seed = "amo", peaks = 3, levels = 16, roughness = 0.5, major = 5, color, weight, aspect = 4 / 3, tile,
  className, style, ...rest
}: TopoProps) {
  const W = 400, H = Math.round(400 / aspect);
  const tiled = tile !== undefined;
  const id = useId();
  const paths = useMemo(() => {
    const rand = seededRandom(seed);
    const cols = tiled ? 41 : 65, rows = Math.round((cols - 1) / aspect) + 1;
    const sx = W / (cols - 1), sy = H / (rows - 1);
    // Terrain: gaussian hills/hollows plus a few low-frequency waves for noise.
    const hills = Array.from({ length: Math.max(1, peaks) }, (_, i) => ({
      x: W * (0.1 + rand() * 0.8),
      y: H * (0.1 + rand() * 0.8),
      h: (i === 0 ? 1 : rand() < 0.25 ? -0.6 : 0.5 + rand() * 0.6),
      s: Math.min(W, H) * (0.18 + rand() * 0.3),
    }));
    // Whole cycles per tile make a wave repeat.
    const cycles = (f: number, size: number) => (tiled ? (Math.round((f * size) / (2 * Math.PI)) * 2 * Math.PI) / size : f);
    const waves = Array.from({ length: 5 }, () => ({
      fx: cycles((rand() * 2 - 1) * 0.04, W), fy: cycles((rand() * 2 - 1) * 0.04, H), p: rand() * Math.PI * 2, a: (0.03 + rand() * 0.05) * roughness * 2,
    }));
    // Squared distance to a hill. On a tile it wraps around, so a hill on one edge continues on the other.
    const gap = (d: number, size: number) => (tiled ? (1 - Math.cos((2 * Math.PI * d) / size)) * 2 * (size / (2 * Math.PI)) ** 2 : d * d);
    const pad = tiled ? OVERLAP : 0;
    const across = cols + pad * 2, down = rows + pad * 2;
    const grid = new Float64Array(across * down);
    let lo = Infinity, hi = -Infinity;
    for (let j = 0; j < down; j++) {
      for (let i = 0; i < across; i++) {
        const x = (i - pad) * sx, y = (j - pad) * sy;
        let z = 0;
        for (const h of hills) z += h.h * Math.exp(-(gap(x - h.x, W) + gap(y - h.y, H)) / (2 * h.s * h.s));
        for (const w of waves) z += w.a * Math.sin(x * w.fx + y * w.fy + w.p);
        grid[j * across + i] = z;
        lo = Math.min(lo, z);
        hi = Math.max(hi, z);
      }
    }
    const out: { d: string; major: boolean }[] = [];
    for (let k = 1; k <= levels; k++) {
      const level = lo + ((hi - lo) * k) / (levels + 1);
      const d = contour(grid, across, down, level, sx, sy)
        .map((l) => smoothPath(pad ? l.pts.map(([x, y]): Pt => [x - pad * sx, y - pad * sy]) : l.pts, l.closed)).join("");
      if (d) out.push({ d, major: major > 0 && k % major === 0 });
    }
    return out;
  }, [seed, peaks, levels, roughness, major, aspect, tiled, W, H]);
  const lines = paths.map((p, i) => <path key={i} d={p.d} data-major={p.major ? "" : undefined} />);
  return (
    <svg
      {...(tiled ? undefined : { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid slice" })}
      aria-hidden="true"
      focusable="false"
      className={cx("amo-topo", tiled && "amo-topo--tile", className)}
      style={vars(style, { "--topo-color": color, "--topo-weight": weight, "--_unit": tiled ? W / tile : undefined })}
      {...rest}
    >
      {tiled ? (
        <>
          <defs>
            <pattern id={id} patternUnits="userSpaceOnUse" width={tile} height={(tile * H) / W} viewBox={`0 0 ${W} ${H}`}>{lines}</pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id})`} />
        </>
      ) : lines}
    </svg>
  );
}

/* ============================================================
   Ground
   ============================================================ */
export interface GroundProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What is drawn behind the page. */
  pattern?: "topo" | "dots" | "grid";
  /** Pattern color. Default ink. */
  color?: string;
  /** Strength, 0 to 1. Default 0.1. Keep it low: text sits on top. */
  opacity?: number;
  /** Tile or cell size in pixels. */
  size?: number;
  /** For topo: same seed, same map. */
  seed?: string | number;
  /** Fill the nearest positioned parent instead of the window. Give that parent `isolation: isolate`. */
  contained?: boolean;
}
/**
 * A faint pattern fixed behind the whole page. Put it once, anywhere inside the element that
 * paints the page background. Panels and cards are opaque, so it only shows between them.
 */
export function Ground({ pattern = "topo", color, opacity, size, seed = "amo", contained, className, style, ...rest }: GroundProps) {
  return (
    <div
      aria-hidden="true"
      className={cx("amo-ground", pattern === "dots" && "amo-dots", pattern === "grid" && "amo-grid-paper", contained && "amo-ground--contained", className)}
      style={vars(style, { "--ground-opacity": opacity, "--pattern-color": color, "--pattern-size": px(size) })}
      {...rest}
    >
      {pattern === "topo" && <Topo seed={seed} tile={size ?? 640} peaks={4} levels={10} color="var(--pattern-color)" />}
    </div>
  );
}

/* ============================================================
   Circle icon
   ============================================================ */
export interface CircleIconProps extends ComponentPropsWithRef<"span"> {
  /** How big it is. */
  size?: "sm" | "md" | "lg" | "xl";
  /** Fill of the circle. */
  tone?: "default" | "ink" | "accent";
  /** A dashed outline. */
  dashed?: boolean;
  /** Dashed outer ring. */
  ticks?: boolean;
  /** Accessible name. Without it the icon is decorative (aria-hidden). */
  label?: string;
}
/** A glyph, letter or SVG in a circle: ⏻, →, 7, ✦. */
export function CircleIcon({ size = "md", tone = "default", dashed, ticks, label, className, children, ...rest }: CircleIconProps) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx(
        "amo-circle-icon",
        size !== "md" && `amo-circle-icon--${size}`,
        tone !== "default" && `amo-circle-icon--${tone}`,
        dashed && "amo-circle-icon--dashed",
        ticks && "amo-circle-icon--ticks",
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

/* ============================================================
   Arc gauge
   ============================================================ */
export interface ArcGaugeProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Where the arc ends. */
  value: number;
  /** Start of the scale. Default 0. */
  min?: number;
  /** End of the scale. Default 100. */
  max?: number;
  /** Caption under the value (also the accessible name). */
  label: string;
  /** Arc length in degrees: 180 (half), 270 (default) or 360 (ring). */
  sweep?: number;
  /** Center text. Default: rounded value. */
  format?: (value: number) => ReactNode;
  /** Tick marks around the arc. 0 hides. Default 0. Not drawn under 72px. */
  ticks?: number;
  /** Show min / max under the arc. */
  showScale?: boolean;
  /** Color of the arc. */
  tone?: "accent" | "ink" | "ok" | "warn" | "fault";
  /** Width in px. Default 200. Under 72px only the arc and a larger number are left, so it fits a table row at 28px. */
  size?: number;
  /** Stroke width in viewBox units (box is 200). Default 14, or 22 under 72px. */
  thickness?: number;
}
/** Radial meter (role="meter"). Half, three-quarter or full ring. */
export function ArcGauge({
  value, min = 0, max = 100, label, sweep = 270, format, ticks: allTicks = 0, showScale, tone = "accent", size,
  thickness = size !== undefined && size < 72 ? 22 : 14, className, style, ...rest
}: ArcGaugeProps) {
  const small = size !== undefined && size < 72;
  const ticks = small ? 0 : allTicks;
  const S = 200, c = 100, r = 100 - thickness / 2 - (ticks ? 14 : 2);
  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min || 1)));
  const full = sweep >= 360;
  const start = 90 + (360 - Math.min(sweep, 360)) / 2; // degrees, clockwise from +x
  const at = (deg: number, rad = r): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [c + Math.cos(a) * rad, c + Math.sin(a) * rad];
  };
  const [sx, sy] = at(start);
  const [ex, ey] = at(start + sweep);
  const d = full ? undefined : `M${sx},${sy} A${r},${r} 0 ${sweep > 180 ? 1 : 0} 1 ${ex},${ey}`;
  const half = sweep <= 180;
  const viewH = half ? c + thickness + 4 : S;
  const stroke = { strokeWidth: thickness, strokeLinecap: "butt" as const };
  const dash: CSSProperties = { strokeDasharray: 100, strokeDashoffset: 100 - ratio * 100 };
  const arc = (cls: string, extra?: CSSProperties) =>
    full
      ? <circle className={cls} cx={c} cy={c} r={r} pathLength={100} transform={`rotate(-90 ${c} ${c})`} style={extra} {...stroke} />
      : <path className={cls} d={d} pathLength={100} style={extra} {...stroke} />;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cx("amo-gauge", small && "amo-gauge--small", tone !== "accent" && `amo-gauge--${tone}`, className)}
      style={vars(style, { "--gauge-size": size !== undefined ? `${size}px` : undefined })}
      {...rest}
    >
      <svg viewBox={`0 0 ${S} ${viewH}`} aria-hidden="true" focusable="false">
        {ticks > 0 && Array.from({ length: ticks + (full ? 0 : 1) }, (_, i) => {
          const deg = start + (sweep / ticks) * i;
          const [x1, y1] = at(deg, r + thickness / 2 + 4);
          const [x2, y2] = at(deg, r + thickness / 2 + (i % 5 === 0 ? 12 : 8));
          return <line key={i} className="amo-gauge__tick" data-major={i % 5 === 0 ? "" : undefined} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
        {arc("amo-gauge__track")}
        {arc("amo-gauge__bar", dash)}
      </svg>
      <div className="amo-gauge__center" style={half ? { alignSelf: "end", paddingBottom: 4 } : undefined} aria-hidden="true">
        <span className="amo-gauge__value">{format ? format(value) : Math.round(value)}</span>
        {!small && <span className="amo-gauge__label">{label}</span>}
      </div>
      {showScale && !full && !small && (
        <div className="amo-gauge__scale" aria-hidden="true" style={half ? { alignSelf: "end", marginBottom: -18 } : undefined}>
          <span>{min}</span><span>{max}</span>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   Corner meta
   ============================================================ */
export interface CornerMetaProps extends ComponentPropsWithRef<"div"> {
  /** Text in this corner. */
  topLeft?: ReactNode;
  /** Text in this corner. */
  topRight?: ReactNode;
  /** Text in this corner. */
  bottomLeft?: ReactNode;
  /** Text in this corner. */
  bottomRight?: ReactNode;
  /** Crop marks in the corners. Default true. */
  marks?: boolean;
  /** Inner padding. Default 28px. */
  pad?: Length;
}
/** Frame with crop marks and mono labels in the corners, like a print proof. */
export function CornerMeta({
  topLeft, topRight, bottomLeft, bottomRight, marks = true, pad, className, style, children, ...rest
}: CornerMetaProps) {
  const corners = [["tl", topLeft], ["tr", topRight], ["bl", bottomLeft], ["br", bottomRight]] as const;
  return (
    <div className={cx("amo-corners", className)} style={vars(style, { "--corners-pad": px(pad) })} {...rest}>
      {marks && corners.map(([c]) => <span key={c} className="amo-corners__mark" data-c={c} aria-hidden="true" />)}
      {corners.map(([c, v]) => v != null && <span key={`l${c}`} className="amo-corners__label" data-c={c}>{v}</span>)}
      {children}
    </div>
  );
}

/* ============================================================
   Index list: one big row per entry (portfolio, changelog, catalogue)
   ============================================================ */
export interface IndexListProps extends ComponentPropsWithRef<"ul"> {}
/** Ruled list of IndexRows. Rows fill with their accent on hover. */
export function IndexList({ className, ...rest }: IndexListProps) {
  return <ul role="list" className={cx("amo-index", className)} {...rest} />;
}

export interface IndexRowProps extends Omit<ComponentPropsWithRef<"li">, "title"> {
  /** Entry number: "001". Printed as "ENTRY 001" unless `label` is set. */
  no?: ReactNode;
  /** Label before the number. Default "ENTRY". */
  label?: ReactNode;
  /** The giant line. */
  title: ReactNode;
  /** A description under it. */
  text?: ReactNode;
  /** Mono line under the text: tags, stack, date. */
  meta?: ReactNode;
  /** Thumbnail on the right (hidden below 1180px). */
  media?: ReactNode;
  /** Makes the whole row a link. */
  href?: string;
  /** Passed to the link. */
  target?: string;
  /** Passed to the link. */
  rel?: string;
  /** Row colour for the marker and the hover fill. Any hex; default the page accent. */
  accent?: string;
  /** Glyph on the right. Links default to ↗ (http/https) or →; rows without href show none. false hides it. */
  arrow?: ReactNode | false;
}
/** One entry: number with an accent marker, giant title, text, thumbnail, arrow. */
export function IndexRow({
  no, label, title, text, meta, media, href, target, rel, accent, arrow, className, style, ...rest
}: IndexRowProps) {
  const { labels: t } = useWords();
  const link = useLink();
  const external = href !== undefined && /^https?:/.test(href);
  const glyph = arrow === false ? null : arrow ?? (href === undefined ? null : <span className="amo-mirror">{external ? "↗" : "→"}</span>);
  const tokens = accent ? accentTokens(accent) : undefined;
  const inner = (
    <>
      <span className="amo-index__no">{no != null && <>{label === undefined ? t.indexRow.entry : label} {no}</>}</span>
      <span className="amo-index__title">{title}</span>
      <span className="amo-index__text">
        {text}
        {meta != null && <span className="amo-index__meta">{meta}</span>}
      </span>
      {media != null && <span className="amo-index__media">{media}</span>}
      {glyph != null && <span className="amo-index__arrow" aria-hidden="true">{glyph}</span>}
    </>
  );
  return (
    <li
      className={cx("amo-index__item", className)}
      style={vars(style, { "--_row": tokens?.accent, "--_on-row": tokens?.onAccent })}
      {...rest}
    >
      {href !== undefined
        ? link({ href, target, rel: rel ?? (external ? "noopener" : undefined), className: "amo-index__row", children: inner })
        : <div className="amo-index__row">{inner}</div>}
    </li>
  );
}
