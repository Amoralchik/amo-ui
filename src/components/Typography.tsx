import { createElement, type ComponentPropsWithRef, type ElementType } from "react";
import { cx } from "../utils";

export type TextVariant =
  | "display" | "h1" | "h2" | "h3" | "h4" | "sub"
  | "lead" | "body" | "small"
  | "label" | "micro" | "index" | "mono";

const DEFAULT_TAG: Record<TextVariant, ElementType> = {
  display: "h1", h1: "h1", h2: "h2", h3: "h3", h4: "h4", sub: "p",
  lead: "p", body: "p", small: "p",
  label: "span", micro: "span", index: "p", mono: "span",
};

export interface TextProps extends ComponentPropsWithRef<"p"> {
  /** Visual style. The loud voice: display → h4, sub. The quiet voice: label, micro, index. */
  variant?: TextVariant;
  /** Element to render. Defaults to a sensible tag for the variant. */
  as?: ElementType;
  /** Color: ink (default), ink-2, muted (ink-3), accent (AA-safe accent text). */
  tone?: "ink" | "ink-2" | "muted" | "accent";
  /** Uppercase. */
  upper?: boolean;
  /** Archivo width axis shortcut. */
  width?: "condensed" | "wide";
  /** Accent marker after the text: "> " prompt. */
  prompt?: boolean;
}

/**
 * Every type style in one component.
 * ```tsx
 * <Text variant="display">Override</Text>
 * <Text variant="label" tone="muted">Kernel: ARC-10</Text>
 * <Text variant="h3" as="h2">Visual size h3, semantic h2</Text>
 * ```
 */
export function Text({ variant = "body", as, tone, upper, width, prompt, className, ...rest }: TextProps) {
  return createElement(as ?? DEFAULT_TAG[variant], {
    className: cx(
      `amo-${variant}`,
      tone === "ink" && "amo-ink",
      tone === "ink-2" && "amo-ink-2",
      tone === "muted" && "amo-muted",
      tone === "accent" && "amo-accent-text",
      upper && "amo-upper",
      width === "condensed" && "amo-condensed",
      width === "wide" && "amo-wide",
      prompt && "amo-prompt",
      className,
    ),
    ...rest,
  });
}

export interface HeadingProps extends ComponentPropsWithRef<"h2"> {
  /** Semantic level (h1–h6). */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Visual size, independent of level. Defaults to the level (h5/h6 → h4). */
  size?: "display" | "h1" | "h2" | "h3" | "h4";
}
/** Semantic heading with an independent visual size. */
export function Heading({ level = 2, size, className, ...rest }: HeadingProps) {
  const visual = size ?? (level >= 4 ? "h4" : (`h${level}` as "h1" | "h2" | "h3"));
  return createElement(`h${level}`, { className: cx(`amo-${visual}`, className), ...rest });
}

export interface HlProps extends ComponentPropsWithRef<"span"> {
  /**
   * "stroke": filled letters, outlined in light. "slab": a skewed accent block behind the word.
   * "block": an upright accent block behind ink letters, cut to the type and repeated on every line,
   * so it can cover a whole title. Default "stroke".
   */
  variant?: "stroke" | "slab" | "block";
}
/** The one accented word inside a headline. */
export function Hl({ variant = "stroke", className, ...rest }: HlProps) {
  return <span className={cx("amo-hl", variant !== "stroke" && `amo-hl--${variant}`, className)} {...rest} />;
}

/** Accent block behind inline text, like a highlighted spec value. */
export function Mark({ className, ...rest }: ComponentPropsWithRef<"mark">) {
  return <mark className={cx("amo-mark", className)} {...rest} />;
}
