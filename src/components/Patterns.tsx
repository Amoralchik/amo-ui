import type { ComponentPropsWithRef } from "react";
import { cx, px, vars, type Length } from "../utils";

export interface PatternProps extends ComponentPropsWithRef<"span"> {
  /** Fill color. Any CSS color or var(--amo-…). */
  color?: string;
  /** Pattern cell size. */
  size?: Length;
  /** Height of the block. Patterns are blocks; size them like one. */
  height?: Length;
  /** A number is px. */
  width?: Length;
}

function pattern(base: string, displayName: string) {
  function Pattern(props: PatternProps & { weight?: Length; reverse?: boolean }) {
    const { color, size, height, width, weight, reverse, className, style, ...rest } = props;
    return (
      <span
        aria-hidden="true"
        className={cx(base, reverse && "amo-stripes--reverse", className)}
        style={vars({ height: px(height), width: px(width), ...style }, {
          "--pattern-color": color,
          "--pattern-size": px(size),
          "--pattern-weight": px(weight),
        })}
        {...rest}
      />
    );
  }
  Pattern.displayName = displayName;
  return Pattern;
}

/** Accent checkerboard. Decorative. */
export const Checker = pattern("amo-checker", "Checker");
/** 45° hazard stripes. `reverse` flips the angle. Decorative. */
export const Stripes = pattern("amo-stripes", "Stripes");
/** Fine diagonal hatch, for pending/disabled fills. Decorative. */
export const Hatch = pattern("amo-hatch", "Hatch");
/** Dot matrix. `weight` is the dot radius. Decorative. */
export const Dots = pattern("amo-dots", "Dots");
/** Construction grid of hairlines. Decorative. */
export const GridPaper = pattern("amo-grid-paper", "GridPaper");

export interface GlyphProps extends ComponentPropsWithRef<"span"> {
  /** How big it is. */
  size?: Length;
  /** Any CSS color. */
  color?: string;
}

/** The two-quarter-circle brand glyph. */
export function QuarterMark({ size, color, className, style, ...rest }: GlyphProps) {
  return (
    <span
      aria-hidden="true"
      className={cx("amo-quarter-mark", className)}
      style={vars(style, { "--size": px(size), "--pattern-color": color })}
      {...rest}
    >
      <i />
      <i />
    </span>
  );
}

/** A solid square that punctuates the grid. Accent by default. */
export function Block({ size, color, className, style, ...rest }: GlyphProps) {
  return (
    <span
      aria-hidden="true"
      className={cx("amo-block", className)}
      style={vars(style, { "--size": px(size), "--pattern-color": color })}
      {...rest}
    />
  );
}
