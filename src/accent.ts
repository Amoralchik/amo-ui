import type { CSSProperties } from "react";

/* ============================================================
   Custom accents: any hex color → the full accent token set,
   with text and focus colors adjusted until they pass WCAG AA
   on every surface in each theme.
   ============================================================ */

type RGB = [number, number, number];

const PAPER_LIGHT: readonly string[] = ["#ffffff", "#efefec"];
const PAPER_DARK: readonly string[] = ["#0d0d10", "#16161a"];
const INK = "#0c0c0e";
const WHITE = "#ffffff";

/** @internal */
export function parse(hex: string): RGB {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (full.length !== 6 || Number.isNaN(n)) throw new Error(`amo-ui: "${hex}" is not a hex color (#rgb or #rrggbb)`);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** @internal */
export const toHex = ([r, g, b]: RGB) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function luminance(rgb: RGB): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast ratio between two hex colors. */
export function contrast(a: string, b: string): number {
  const la = luminance(parse(a)), lb = luminance(parse(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** @internal Ink or white, whichever reads better on all of these. */
export const readableOn = (...colors: string[]): string => {
  const worst = (text: string) => Math.min(...colors.map((c) => contrast(text, c)));
  return worst(INK) >= worst(WHITE) ? INK : WHITE;
};

/** Move `color` toward `target` in small steps until it reaches `ratio` against every background. */
function adjust(color: string, target: string, backgrounds: readonly string[], ratio: number): string {
  const from = parse(color), to = parse(target);
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const hex = toHex(mix(from, to, t));
    if (backgrounds.every((bg) => contrast(hex, bg) >= ratio)) return hex;
  }
  return target;
}

export interface AccentTokens {
  /** The fill. */
  accent: string;
  /** The fill while hovered. */
  deep: string;
  /** Text on the fill. */
  onAccent: string;
  /** [light, dark] */
  text: [string, string];
  /** [light, dark] */
  focus: [string, string];
}

/** The backgrounds your app puts text on, as hex colors. */
export interface AccentSurfaces {
  /** Default: the library's two light papers. */
  light?: readonly string[];
  /** Default: the library's two dark papers. */
  dark?: readonly string[];
}

/**
 * Compute the accent token set for any hex color. Pure, so it works in SSR and at build time.
 * Text is at least 4.5:1 and the focus ring 3:1 on every surface. With your own backgrounds
 * (or a skin), pass them:
 *
 * ```ts
 * accentTokens("#7d97ff", {}, { light: ["#f6f6f4", "#ffffff"], dark: ["#0a0a0b", "#101113"] });
 * ```
 */
export function accentTokens(
  color: string,
  overrides: Partial<AccentTokens> = {},
  { light = PAPER_LIGHT, dark = PAPER_DARK }: AccentSurfaces = {},
): AccentTokens {
  const accent = toHex(parse(color));
  const onAccent = readableOn(accent);
  const deep = toHex(mix(parse(accent), parse(INK), 0.14));
  const textLight = adjust(accent, INK, light, 4.5);
  const textDark = adjust(accent, WHITE, dark, 4.5);
  // Focus ring: 3:1 is the non-text minimum; keep ink in light mode when the accent is pale.
  const focusLight = light.every((bg) => contrast(accent, bg) >= 3) ? accent : INK;
  const focusDark = adjust(accent, WHITE, dark, 3);
  return { accent, deep, onAccent, text: [textLight, textDark], focus: [focusLight, focusDark], ...overrides };
}

/**
 * A custom accent as inline CSS custom properties. Spread it on any element,
 * or pass the color straight to `<Theme accent="#7d97ff">`.
 *
 * ```tsx
 * <body style={accentStyle("#ff2f8e")}>
 * ```
 *
 * `surfaces` are the backgrounds to check against, as in `accentTokens()`.
 */
export function accentStyle(color: string, overrides?: Partial<AccentTokens>, surfaces?: AccentSurfaces): CSSProperties {
  const t = accentTokens(color, overrides, surfaces);
  return {
    "--amo-accent": t.accent,
    "--amo-accent-deep": t.deep,
    "--amo-on-accent": t.onAccent,
    "--amo-accent-text": `light-dark(${t.text[0]}, ${t.text[1]})`,
    "--amo-focus": `light-dark(${t.focus[0]}, ${t.focus[1]})`,
  } as CSSProperties;
}
