import { createElement, useEffect, useState, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from "react";
import { cx, px, space, vars, type BlockTag, type Length, type Space } from "../utils";
import { formatNumber } from "../format";
import { useWords } from "./Provider";

type BoxProps = ComponentPropsWithRef<"div"> & {
  /** The element to render. */
  as?: BlockTag;
};

/* ---------------- Container ---------------- */
/** Centered, max-width wrapper with the fluid gutter. */
export function Container({ as = "div", className, ...rest }: BoxProps) {
  return createElement(as, { className: cx("amo-container", className), ...rest });
}

/* ---------------- Grid ---------------- */
export interface GridProps extends BoxProps {
  /** Columns at full width. Default 12. */
  cols?: number;
  /** Columns below 760px. Default 1. */
  colsSm?: number;
  /** Space between the children: a step of the scale, or a CSS length. */
  gap?: Space;
}
/** Explicit column grid. Children use <GridSpan span={n}>. */
export function Grid({ as = "div", cols, colsSm, gap, className, style, ...rest }: GridProps) {
  return createElement(as, {
    className: cx("amo-grid", className),
    style: vars(style, { "--cols": cols, "--cols-sm": colsSm, "--gap": space(gap) }),
    ...rest,
  });
}

export interface GridSpanProps extends BoxProps {
  /** How many of the 12 columns. */
  span?: number;
  /** Span below 760px. Defaults to full width. */
  spanSm?: number;
  /** All columns. */
  full?: boolean;
}
/** A cell of a `Grid`. */
export function GridSpan({ as = "div", span, spanSm, full, className, style, ...rest }: GridSpanProps) {
  return createElement(as, {
    className: cx(full ? "amo-span-full" : "amo-span", className),
    style: vars(style, { "--span": span, "--span-sm": spanSm }),
    ...rest,
  });
}

export interface AutoGridProps extends BoxProps {
  /** Minimum item width before wrapping. Default 240px. */
  min?: Length;
  /** Space between the children: a step of the scale, or a CSS length. */
  gap?: Space;
  /** Separate cells with rules instead of gaps, like a spec table. "strong" draws 2px ink rules. */
  ruled?: boolean | "strong";
  /** A fixed number of columns instead of `min`: up to 760px wide, up to 1100px, and above. A missing step takes the one before it. */
  cols?: number | { base?: number; md?: number; lg?: number };
  /** Children fade in one after another when the grid first appears. Never again after that, and not under reduced motion. */
  stagger?: boolean;
}
/** Longest entrance: eight steps of 40ms and the fade itself, with room to spare. */
const STAGGER_MS = 1000;

/** Responsive grid: as many columns as fit, or a fixed number per screen size. */
export function AutoGrid({ as = "div", min, gap, ruled, cols, stagger, className, style, ...rest }: AutoGridProps) {
  // Children that come later (a refetch, a new row) must not animate, so the class goes away.
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    if (!stagger) return;
    const timer = setTimeout(() => setEntering(false), STAGGER_MS);
    return () => clearTimeout(timer);
  }, [stagger]);
  const { base = 1, md = base, lg = md } = typeof cols === "number" ? { base: cols } : cols ?? {};
  return createElement(as, {
    className: cx(
      ruled ? "amo-rule-grid" : "amo-auto-grid", ruled === "strong" && "amo-rule-grid--strong",
      cols !== undefined && "amo-grid-cols", stagger && entering && "amo-stagger", className,
    ),
    style: vars(style, {
      "--min": px(min), "--gap": ruled ? undefined : space(gap),
      ...(cols !== undefined && { "--cols-base": base, "--cols-md": md, "--cols-lg": lg }),
    }),
    ...rest,
  });
}

/* ---------------- Flow ---------------- */
export interface FlowProps extends BoxProps {
  /** Space between the children: a step of the scale, or a CSS length. */
  gap?: Space;
}

/** Vertical flow with a consistent gap. */
export function Stack({ as = "div", gap, className, style, ...rest }: FlowProps) {
  return createElement(as, { className: cx("amo-stack", className), style: vars(style, { "--gap": space(gap) }), ...rest });
}
/** Horizontal, wrapping row of items. */
export function Cluster({ as = "div", gap, className, style, ...rest }: FlowProps) {
  return createElement(as, { className: cx("amo-cluster", className), style: vars(style, { "--gap": space(gap) }), ...rest });
}
export interface SplitProps extends FlowProps {
  /** Vertical alignment of the two sides. */
  align?: "start" | "center" | "end" | "baseline" | "stretch";
}
/** Items pushed to opposite ends. */
export function Split({ as = "div", gap, align, className, style, ...rest }: SplitProps) {
  return createElement(as, {
    className: cx("amo-split", className),
    style: vars(style, { "--gap": space(gap), "--align": align }),
    ...rest,
  });
}

/* ---------------- Rail layout ---------------- */
export interface RailLayoutProps extends BoxProps {
  /** Content of the left meta rail. */
  rail: ReactNode;
  /** Passed to the rail's `<aside>`. */
  railProps?: ComponentPropsWithRef<"aside">;
}
/** Meta rail on the left, content on the right. Stacks below 760px. */
export function RailLayout({ as = "div", rail, railProps, className, children, ...rest }: RailLayoutProps) {
  return createElement(
    as,
    { className: cx("amo-rail-layout", className), ...rest },
    <aside {...railProps} className={cx("amo-rail", railProps?.className)}>{rail}</aside>,
    <div>{children}</div>,
  );
}

/* ---------------- Section ---------------- */
/** A part of a page, with the space above and below it. */
export function Section({ as = "section", className, ...rest }: BoxProps) {
  return createElement(as, { className: cx("amo-section", className), ...rest });
}

export interface SectionHeadProps extends Omit<ComponentPropsWithRef<"header">, "title"> {
  /** "01 / Selected entries" */
  num?: ReactNode;
  /** The heading. */
  title: ReactNode;
  /** A paragraph beside the title. */
  lede?: ReactNode;
  /** Title left, lede right. */
  split?: boolean;
  /** Heading level for the title. Default 2. */
  level?: 1 | 2 | 3;
  /** Id of the heading, for `aria-labelledby` on the section. */
  titleId?: string;
}
/** Numbered section header: mono index, giant title, lede. */
export function SectionHead({ num, title, lede, split, level = 2, titleId, className, ...rest }: SectionHeadProps) {
  const H = `h${level}` as const;
  const titleBlock = (
    <>
      {num != null && <p className="amo-sec-num">{num}</p>}
      <H className="amo-sec-title" id={titleId}>{title}</H>
    </>
  );
  return (
    <header className={cx("amo-sec-head", split && "amo-sec-head--split", className)} {...rest}>
      {split ? <div className="amo-stack" style={{ "--gap": "16px" } as CSSProperties}>{titleBlock}</div> : titleBlock}
      {lede != null && <p className="amo-sec-lede">{lede}</p>}
    </header>
  );
}

export interface SectionTitleProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  /** The heading. */
  title: ReactNode;
  /** Number in a small box after the title. Numbers are formatted for the locale. */
  count?: ReactNode;
  /** The three slanted bars in front. Default "hatch". */
  mark?: "hatch" | "none";
  /** Heading level. Default 2. */
  level?: 2 | 3 | 4;
  /** Id of the heading, for `aria-labelledby` on the section. */
  titleId?: string;
}
/** Title of a block on a dashboard page: the tool-sized sibling of SectionHead. */
export function SectionTitle({ title, count, mark = "hatch", level = 2, titleId, className, ...rest }: SectionTitleProps) {
  const { locale } = useWords();
  const H = `h${level}` as const;
  return (
    <div className={cx("amo-section-title", className)} {...rest}>
      {mark === "hatch" && <span className="amo-section-title__mark" aria-hidden="true" />}
      <H className="amo-section-title__text" id={titleId}>{title}</H>
      {count != null && <span className="amo-section-title__count">{typeof count === "number" ? formatNumber(count, locale) : count}</span>}
    </div>
  );
}

/* ---------------- Surfaces ---------------- */
export interface SurfaceProps extends BoxProps {
  /** "accent" and "inverse" remap the tokens inside, so nested parts adapt. */
  tone?: "paper" | "paper-2" | "paper-3" | "accent" | "inverse";
  /** 1px hairline or 2px strong border. */
  rule?: boolean | "strong";
  /** Hard offset shadow. */
  shadow?: boolean | "lg";
  /** Lift onto the shadow on hover. */
  lift?: boolean;
}
/** A plain block with background, border and shadow options. */
export function Surface({ as = "div", tone = "paper", rule, shadow, lift, className, ...rest }: SurfaceProps) {
  return createElement(as, {
    className: cx(
      tone === "paper" && "amo-surface",
      tone === "paper-2" && "amo-surface-2",
      tone === "paper-3" && "amo-surface-3",
      tone === "accent" && "amo-accent-block",
      tone === "inverse" && "amo-inverse",
      rule === true && "amo-rule",
      rule === "strong" && "amo-rule-strong",
      shadow === true && "amo-shadow",
      shadow === "lg" && "amo-shadow-lg",
      lift && "amo-lift",
      className,
    ),
    ...rest,
  });
}

/** Rotated side text for poster rails. Reads bottom-to-top by default. */
export function VerticalText({ down, className, ...rest }: ComponentPropsWithRef<"span"> & {
  /** Reads top to bottom. */
  down?: boolean;
}) {
  return <span className={cx(down ? "amo-vertical--down" : "amo-vertical", className)} {...rest} />;
}
