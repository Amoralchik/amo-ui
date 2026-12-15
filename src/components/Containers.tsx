import { createElement, useMemo, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { cx, frameClass, isolate, px, vars, type BlockTag, type Frame, type Length } from "../utils";
import { useLink } from "../link";
import { Sparkline } from "./Chart";
import { QuarterMark } from "./Patterns";
import { KeyValue, type KeyValueProps } from "./Primitives";
import { Button } from "./Button";
import { useWords } from "./Provider";

export type SurfaceTone = "paper" | "accent" | "inverse";
const toneClass = (tone: SurfaceTone | undefined) =>
  tone === "accent" ? "amo-accent-block" : tone === "inverse" ? "amo-inverse" : undefined;

/* ============================================================
   Card
   ============================================================ */
interface CardOwnProps {
  /** Mono label above the title: "ENTRY 001". */
  index?: ReactNode;
  /** Renders as `<h3>`; see `titleAs`. */
  title?: ReactNode;
  /** Heading tag for the title. Default h3. */
  titleAs?: "h2" | "h3" | "h4" | "p";
  /** Short description under the title. */
  text?: ReactNode;
  /** Image, video or pattern on top. */
  media?: ReactNode;
  /** Media aspect ratio. Default "16 / 10". */
  ratio?: string;
  /** Bottom bar: tags, date, meta line. */
  footer?: ReactNode;
  /** Square glyph in the top end corner. `true` renders → (or ↗ for external links). */
  corner?: boolean | ReactNode;
  /** "accent" and "inverse" remap the tokens inside, so nested parts adapt. */
  tone?: SurfaceTone;
  /** 2px ink border instead of a hairline. */
  strong?: boolean;
  /** "brackets" or "plain". Default: what the skin sets. */
  frame?: Frame;
  /** lg: a big call-to-action card: 2px border, larger title, corner glyph centred on the right. */
  size?: "md" | "lg";
}
type CardAsDiv = CardOwnProps & Omit<ComponentPropsWithRef<"article">, "title" | "media"> & { href?: undefined };
type CardAsLink = CardOwnProps & Omit<ComponentPropsWithRef<"a">, "title" | "media"> & {
  /** The whole card is one link, and lifts on hover. */
  href: string;
};
export type CardProps = CardAsDiv | CardAsLink;

/**
 * Project / entry card. With `href` the whole card is a link and lifts on hover.
 * ```tsx
 * <Card href="https://rem.amochi.dev" index="ENTRY 001" title="Rem" text="Discord stats + AI"
 *   media={<img src="/rem.webp" alt="" />} footer={<Meta items={["Bot", "TypeScript"]} />} corner />
 * ```
 */
export function Card(props: CardProps) {
  const { index, title, titleAs: T = "h3", text, media, ratio, footer, corner, tone, strong, frame, size, className, style, children, ...rest } = props;
  const link = useLink();
  const external = "target" in rest && rest.target === "_blank";
  const glyph = corner === true ? <span className="amo-mirror">{external ? "↗" : "→"}</span> : corner;
  const inner = (
    <>
      {media != null && (
        <div className="amo-card__media" style={ratio ? vars(undefined, { "--ratio": ratio }) : undefined}>{media}</div>
      )}
      <div className="amo-card__body">
        {(index != null || glyph) && (
          <div className="amo-card__head">
            {index != null ? <span className="amo-card__index">{index}</span> : <span />}
            {glyph && <span className="amo-card__corner" aria-hidden="true">{glyph}</span>}
          </div>
        )}
        {title != null && <T className="amo-card__title">{title}</T>}
        {text != null && <p className="amo-card__text">{text}</p>}
        {children}
      </div>
      {footer != null && <div className="amo-card__footer">{footer}</div>}
    </>
  );
  const cls = cx("amo-card", strong && "amo-card--strong", size === "lg" && "amo-card--lg", frameClass(frame), toneClass(tone), className);
  if (rest.href !== undefined) {
    const a = rest as Omit<CardAsLink, keyof CardOwnProps>;
    return link({ ...a, rel: a.rel ?? (external ? "noopener noreferrer" : undefined), className: cls ?? "", style, children: inner });
  }
  return <article {...(rest as Omit<CardAsDiv, keyof CardOwnProps>)} className={cls} style={style}>{inner}</article>;
}

/* ============================================================
   Spec card
   ============================================================ */
export interface SpecCardProps extends Omit<ComponentPropsWithRef<"article">, "title"> {
  /** The big code: "TRS-933". */
  code: ReactNode;
  /** Name line under it: `THE "TYPHOON"`. */
  name?: ReactNode;
  /** Glyph top-right. Default: QuarterMark. Pass null to hide. */
  glyph?: ReactNode;
  /** Spec lines, shown as a prompt-style key/value list. */
  specs?: KeyValueProps["items"];
  /** Barcode seed (also printed under it). false hides the barcode. */
  barcode?: string | false;
  /** Caption under the barcode. Default: the seed. A pair puts text at both ends: ["AMO-2026", "V.1"]. */
  barcodeCaption?: BarcodeProps["caption"];
  /** Right side of the footer. */
  footer?: ReactNode;
  /** Accent by default. */
  tone?: SurfaceTone;
  /** Checker strip along the right edge. */
  edge?: boolean;
  /** The element to render. */
  as?: BlockTag;
}
/** Datasheet block: giant code, name, specs, barcode footer. Accent by default. */
export function SpecCard({
  code, name, glyph, specs, barcode, barcodeCaption, footer, tone = "accent", edge, as = "article", className, children, ...rest
}: SpecCardProps) {
  const seed = barcode === false ? undefined : barcode ?? (typeof code === "string" ? code : undefined);
  return createElement(
    as,
    { className: cx("amo-spec", edge && "amo-spec--edge", toneClass(tone), className), ...rest },
    <div className="amo-spec__top">
      <div className="amo-stack" style={vars(undefined, { "--gap": "14px" })}>
        <p className="amo-spec__code">{code}</p>
        {name != null && <p className="amo-spec__name">{name}</p>}
      </div>
      {glyph !== null && <span className="amo-spec__glyph">{glyph ?? <QuarterMark size={64} />}</span>}
    </div>,
    (specs || children) && (
      <div className="amo-spec__body">
        {specs && <KeyValue prompt stack items={specs} />}
        {children}
      </div>
    ),
    (seed || footer) && (
      <div className="amo-spec__foot">
        {seed ? <Barcode value={seed} caption={barcodeCaption} /> : <span />}
        {footer}
      </div>
    ),
  );
}

/* ============================================================
   Panel
   ============================================================ */
export interface PanelProps extends Omit<ComponentPropsWithRef<"section">, "title"> {
  /** Header label (left). */
  title?: ReactNode;
  /** Header meta (right): status, timestamp, actions. */
  meta?: ReactNode;
  /** Header style. Default paper-2. */
  head?: "default" | "accent" | "ink" | "plain";
  /** Below the content, usually buttons. */
  footer?: ReactNode;
  /** Hairline border instead of ink. */
  quiet?: boolean;
  /** "brackets" or "plain". Default: what the skin sets. */
  frame?: Frame;
  /** No body padding (tables, lists, media). */
  flush?: boolean;
  /** The element to render. */
  as?: BlockTag;
}
/** Box with a mono header bar: "SYS_IMG ........ VERIFIED". */
export function Panel({ title, meta, head = "default", footer, quiet, frame, flush, as = "section", className, children, ...rest }: PanelProps) {
  return createElement(
    as,
    { className: cx("amo-panel", head !== "default" && `amo-panel--head-${head}`, quiet && "amo-panel--quiet", frameClass(frame), className), ...rest },
    (title != null || meta != null) && (
      <div className="amo-panel__head">
        <span className="amo-panel__title">{title}</span>
        {meta != null && <span className="amo-panel__meta">{meta}</span>}
      </div>
    ),
    <div className={cx("amo-panel__body", flush && "amo-panel__body--flush")}>{children}</div>,
    footer != null && <div className="amo-panel__foot">{footer}</div>,
  );
}

/* ============================================================
   Stat
   ============================================================ */
interface StatOwnProps {
  /** Mono caption. */
  label: ReactNode;
  /** The number. A long one wraps inside the tile. */
  value: ReactNode;
  /** Small mono unit after the value: "MS", "TB/S", "%". */
  unit?: ReactNode;
  /** Change text: "+12% vs last week". */
  delta?: ReactNode;
  /** Arrow and color for the delta. */
  trend?: "up" | "down" | "flat";
  /** Size of the number. */
  size?: "sm" | "md" | "lg";
  /** Caption under the number instead of above. */
  labelBelow?: boolean;
  /** A small trend line under the number (e.g. the last 14 days). */
  spark?: readonly (number | null)[];
  /** Accessible summary of the sparkline: "Last 14 days, rising". */
  sparkLabel?: string;
  /** One name per point ("Dec 1"): hovering, touching and the arrow keys then read the points. Needs `sparkLabel`. Not in a tile with `href`. */
  sparkNames?: readonly string[];
  /** How the points are written in the tooltip. */
  sparkFormat?: (n: number) => string;
  /** A plain line under the number: "3 in voice now". */
  note?: ReactNode;
  /** The previous period, smaller, beside the current one. Each has its own caption. */
  compare?: StatCompare;
  /**
   * No data yet: a placeholder as tall as the value. `delta`, `note`, `compare` and `spark` keep their
   * lines too if you pass the prop, even as undefined, so nothing moves when the data lands. Pass null for no line.
   */
  loading?: boolean;
  /** "brackets" draws a box with corner brackets around it. Leave it off inside <AutoGrid ruled>. */
  frame?: Frame;
}
export interface StatCompare {
  /** Controlled value. */
  value: ReactNode;
  /** Caption of the previous number: "Last week". */
  label: ReactNode;
  /** Caption of the current number: "This week". */
  currentLabel?: ReactNode;
}
type StatAsDiv = StatOwnProps & Omit<ComponentPropsWithRef<"div">, keyof StatOwnProps> & { href?: undefined };
type StatAsLink = StatOwnProps & Omit<ComponentPropsWithRef<"a">, keyof StatOwnProps> & {
  /** The whole tile is a link, and lifts on hover. */
  href: string;
};
export type StatProps = StatAsDiv | StatAsLink;

/** Placeholder text: the "0" gives it the exact line height of what it stands for. */
const blank = (width: string) => <span className="amo-skeleton amo-stat__blank" style={{ width }} aria-hidden="true">0</span>;

/** Big number with a mono caption. With `href` the whole tile is a link. Put several in <AutoGrid ruled>. */
export function Stat(props: StatProps) {
  const {
    label, value, unit, delta, trend = "flat", size = "md", labelBelow, spark, sparkLabel, sparkNames, sparkFormat, note, compare, loading, frame,
    className, children, ...rest
  } = props;
  const { labels: t } = useWords();
  const link = useLink();
  const waits = (key: "delta" | "note" | "spark") => loading && key in props && props[key] !== null;
  const number = (
    <p className="amo-stat__value">
      {loading ? <><span className="amo-sr-only">{t.stat.loading}</span>{blank("3.2ch")}</> : isolate(value)}
      {unit != null && <span className="amo-stat__unit">{unit}</span>}
    </p>
  );
  const inner = (
    <>
      {compare ? (
        <div className="amo-stat__pair">
          <div className="amo-stat__side">
            {number}
            {compare.currentLabel != null && <span className="amo-stat__caption">{compare.currentLabel}</span>}
          </div>
          <div className="amo-stat__side amo-stat__side--before">
            <p className="amo-stat__before">{loading ? blank("4ch") : isolate(compare.value)}</p>
            <span className="amo-stat__caption">{compare.label}</span>
          </div>
        </div>
      ) : number}
      <span className="amo-stat__label">{label}</span>
      {waits("delta") ? <span className="amo-stat__delta">{blank("12ch")}</span> : delta != null && (
        <span className={cx("amo-stat__delta", trend !== "flat" && `amo-stat__delta--${trend}`)}>
          {trend !== "flat" && <span className="amo-sr-only">{trend === "up" ? t.stat.up : t.stat.down}: </span>}
          {isolate(delta)}
        </span>
      )}
      {waits("note") ? <p className="amo-stat__note">{blank("14ch")}</p> : note != null && <p className="amo-stat__note">{note}</p>}
      {waits("spark")
        ? <span className="amo-stat__spark amo-skeleton" style={{ height: 28 }} aria-hidden="true" />
        : spark && spark.length > 1 && (
          <Sparkline
            className="amo-stat__spark" values={spark} label={sparkLabel} height={28}
            names={rest.href === undefined ? sparkNames : undefined} valueFormat={sparkFormat}
          />
        )}
      {children}
    </>
  );
  const cls = cx("amo-stat", size !== "md" && `amo-stat--${size}`, labelBelow && "amo-stat--label-below", frameClass(frame), className);
  const busy = loading || undefined;
  if (rest.href !== undefined) {
    const a = rest as Omit<StatAsLink, keyof StatOwnProps>;
    return link({ ...a, "aria-busy": busy, rel: a.rel ?? (a.target === "_blank" ? "noopener noreferrer" : undefined), className: cls ?? "", children: inner });
  }
  return <div aria-busy={busy} {...(rest as Omit<StatAsDiv, keyof StatOwnProps>)} className={cls}>{inner}</div>;
}

/* ============================================================
   Terminal
   ============================================================ */
export type TerminalLine =
  | string
  | { type?: "cmd" | "out" | "comment" | "ok" | "warn" | "fault"; text: ReactNode };

export interface TerminalProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  /** Header label. Omit to hide the header. */
  title?: ReactNode;
  /** Lines. Strings starting with "$ " are commands; "# " are comments; the rest are output. */
  lines: readonly TerminalLine[];
  /** Blinking cursor after the last line. */
  cursor?: boolean;
  /** Prompt glyph for commands. Default "$ ". */
  prompt?: string;
}
/** Always-dark terminal transcript. Commands get an accent prompt. */
export function Terminal({ title, lines, cursor, prompt, className, style, ...rest }: TerminalProps) {
  const parsed = lines.map((l) => {
    if (typeof l !== "string") return { type: l.type ?? "out", text: l.text };
    if (l.startsWith("$ ")) return { type: "cmd", text: l.slice(2) };
    if (l.startsWith("# ")) return { type: "comment", text: l };
    return { type: "out", text: l };
  });
  return (
    <div className={cx("amo-terminal", className)} style={vars(style, { "--prompt": prompt && JSON.stringify(prompt) })} {...rest}>
      {title != null && (
        <div className="amo-terminal__head">
          <span className="amo-terminal__lights" aria-hidden="true"><i /><i /><i /></span>
          <span>{title}</span>
        </div>
      )}
      <pre className="amo-terminal__body">
        {parsed.map((l, i) => (
          <span key={i} className={`amo-terminal__line amo-terminal__line--${l.type}`}>
            {l.text}
            {cursor && i === parsed.length - 1 && <span className="amo-terminal__cursor" aria-hidden="true" />}
          </span>
        ))}
      </pre>
    </div>
  );
}

/** Trailing comment inside a terminal line: `npm run dev  <TerminalComment># :5188</TerminalComment>`. */
export function TerminalComment({ className, ...rest }: ComponentPropsWithRef<"span">) {
  return <span className={cx("amo-terminal__comment", className)} {...rest} />;
}
/** Accent glyph inside a terminal line, such as an arrow between values. Default "→". */
export function TerminalGlyph({ className, children = "→", ...rest }: ComponentPropsWithRef<"span">) {
  return <span className={cx("amo-terminal__glyph", className)} {...rest}>{children}</span>;
}

/* ============================================================
   Code block
   ============================================================ */
export interface CodeBlockProps extends ComponentPropsWithRef<"div"> {
  /** The text. It is shown as it is, without highlighting. */
  code: string;
  /** Label in the header: file name or language. */
  label?: ReactNode;
  /** Show a copy button. Default true. */
  copy?: boolean;
  /** Line numbers. */
  numbered?: boolean;
}
/** Preformatted code with a label bar and copy button. No highlighting: zero dependencies. */
export function CodeBlock({ code, label, copy = true, numbered, className, ...rest }: CodeBlockProps) {
  const { labels: t } = useWords();
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  const text = code.replace(/\n$/, "");
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("fail");
    }
    setTimeout(() => setState("idle"), 1400);
  };
  return (
    <div className={cx("amo-code", numbered && "amo-code--numbered", className)} {...rest}>
      {(label != null || copy) && (
        <div className="amo-code__head">
          <span>{label}</span>
          {copy && (
            <Button size="sm" variant="ghost" onClick={onCopy} aria-live="polite">
              {state === "ok" ? t.code.copied : state === "fail" ? t.code.failed : t.code.copy}
            </Button>
          )}
        </div>
      )}
      <pre className="amo-code__pre">
        <code>
          {numbered ? text.split("\n").map((l, i) => <span key={i} className="amo-code__line">{l}{"\n"}</span>) : text}
        </code>
      </pre>
    </div>
  );
}

/* ============================================================
   Barcode
   ============================================================ */
/** Deterministic bar widths for a string. Same input, same bars. */
export function barcodeBars(value: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = h >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const count = Math.min(64, 26 + value.length * 3);
  // guard bars, body (alternating bar / gap), guard bars
  const out = [1, 1, 1, 1];
  for (let i = 0; i < count; i++) out.push(i % 2 === 0 ? 1 + Math.floor(rand() * 4) : 1 + Math.floor(rand() * 2));
  out.push(1, 1, 1);
  return out;
}

export interface BarcodeProps extends Omit<ComponentPropsWithRef<"figure">, "children"> {
  /** Seed string. Also printed as the caption unless `caption` is false. */
  value: string;
  /** Caption under the bars. Default: the value. Pass an array for left/right parts. */
  caption?: ReactNode | [ReactNode, ReactNode] | false;
  /** A number is px. */
  width?: Length;
  /** A number is px. */
  height?: Length;
}
/** Decorative barcode generated from a string. Not scannable. */
export function Barcode({ value, caption, width, height, className, style, ...rest }: BarcodeProps) {
  const bars = useMemo(() => barcodeBars(value), [value]);
  const total = bars.reduce((a, b) => a + b, 0);
  let x = 0;
  const rects: ReactNode[] = [];
  bars.forEach((w, i) => {
    if (i % 2 === 0) rects.push(<rect key={i} x={x} y={0} width={w} height={1} />);
    x += w;
  });
  const cap = caption === undefined ? value : caption;
  return (
    <figure
      className={cx("amo-barcode", className)}
      style={vars(style, { "--barcode-w": px(width), "--barcode-h": px(height) })}
      aria-hidden={cap === false ? true : undefined}
      {...rest}
    >
      <svg viewBox={`0 0 ${total} 1`} preserveAspectRatio="none" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
        {rects}
      </svg>
      {cap !== false && (
        <figcaption>
          {Array.isArray(cap) ? <><span>{cap[0]}</span><span>{cap[1]}</span></> : <span>{cap}</span>}
        </figcaption>
      )}
    </figure>
  );
}
