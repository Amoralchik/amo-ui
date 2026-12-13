import { createElement, type CSSProperties, type ReactNode } from "react";

export type ClassValue = string | false | null | undefined | 0;

/** Join class names, skipping falsy values. */
export function cx(...classes: ClassValue[]): string | undefined {
  const out = classes.filter(Boolean).join(" ");
  return out || undefined;
}

/** "brackets": a hairline box with corner brackets. "plain": none, even if the skin draws them. Default: up to the skin. */
export type Frame = "plain" | "brackets";
/** @internal */
export const frameClass = (frame: Frame | undefined): string | undefined =>
  frame === "brackets" ? "amo-brackets" : frame === "plain" ? "amo-brackets-none" : undefined;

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

/** Does this element lay out right to left? Reads the computed style, so call it from handlers and effects. */
export const isRtl = (el: Element): boolean => getComputedStyle(el).direction === "rtl";

/** Isolate plain values, so "+8%" or "−3" keeps its sign in front inside right-to-left text. */
export const isolate = (v: ReactNode): ReactNode => (typeof v === "string" || typeof v === "number" ? createElement("bdi", null, v) : v);

/**
 * The pressed key with Left and Right swapped in right-to-left text, so handlers can keep
 * reading ArrowRight as "forward".
 */
export function inlineKey(e: { key: string; currentTarget: Element }): string {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return e.key;
  return isRtl(e.currentTarget) === (e.key === "ArrowRight") ? "ArrowLeft" : "ArrowRight";
}

/** @internal Arrow keys, Home and End for a row of buttons that is one tab stop. Keys from anything else inside are left alone. */
export function roveFocus(e: { key: string; currentTarget: Element; target: EventTarget; preventDefault: () => void }, buttons: readonly HTMLElement[]) {
  const at = buttons.indexOf(e.target as HTMLElement);
  if (at < 0) return;
  const next = ({ ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: -1 } as Record<string, number>)[inlineKey(e)];
  if (next === undefined) return;
  e.preventDefault();
  buttons.at(next % buttons.length)?.focus();
}

/** Block-level tags that layout components may render as. */
export type BlockTag =
  | "div" | "section" | "article" | "aside" | "header" | "footer" | "main" | "nav" | "ul" | "ol" | "li" | "form" | "span";

/** Deterministic PRNG (FNV-1a seed + mulberry32). Same seed, same sequence; returns [0, 1). */
export function seededRandom(seed: string | number): () => number {
  let h = 2166136261;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
