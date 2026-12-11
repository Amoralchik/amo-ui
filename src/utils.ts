import type { CSSProperties } from "react";

export type ClassValue = string | false | null | undefined | 0;

/** Join class names, skipping falsy values. */
export function cx(...classes: ClassValue[]): string | undefined {
  const out = classes.filter(Boolean).join(" ");
  return out || undefined;
}

/** Spacing scale keys from tokens.json (--amo-space-N). */
export type SpaceKey = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24 | 32;
/** A spacing token key, or any CSS length. */
export type Space = SpaceKey | (string & {});

export function space(v: Space | undefined): string | undefined {
  if (v === undefined) return undefined;
  return typeof v === "number" ? `var(--amo-space-${v})` : v;
}

/** A pixel number or any CSS length. */
export type Length = number | (string & {});
export const px = (v: Length | undefined): string | undefined =>
  v === undefined ? undefined : typeof v === "number" ? `${v}px` : v;

/** Merge CSS custom properties into a style object, dropping undefined values. */
export function vars(style: CSSProperties | undefined, custom: Record<string, string | number | undefined>): CSSProperties | undefined {
  const entries = Object.entries(custom).filter(([, v]) => v !== undefined);
  if (!entries.length) return style;
  return { ...Object.fromEntries(entries), ...style } as CSSProperties;
}

/** Block-level tags that layout components may render as. */
export type BlockTag =
  | "div" | "section" | "article" | "aside" | "header" | "footer" | "main" | "nav" | "ul" | "ol" | "li" | "form" | "span";
