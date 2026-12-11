import type { CSSProperties } from "react";

/* ============================================================
   Custom accents: any hex color → the full accent token set,
   with text and focus colors adjusted until they pass WCAG AA
   on both paper levels in each theme.
   ============================================================ */

type RGB = [number, number, number];

const PAPER_LIGHT = ["#ffffff", "#efefec"];
const PAPER_DARK = ["#0d0d10", "#16161a"];
const INK = "#0c0c0e";
const WHITE = "#ffffff";

function parse(hex: string): RGB {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (full.length !== 6 || Number.isNaN(n)) throw new Error(`defineAccent: "${hex}" is not a hex color`);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = ([r, g, b]: RGB) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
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

/** Move `color` toward `target` in small steps until it reaches `ratio` against every background. */
function adjust(color: string, target: string, backgrounds: string[], ratio: number): string {
  const from = parse(color), to = parse(target);
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const hex = toHex(mix(from, to, t));
    if (backgrounds.every((bg) => contrast(hex, bg) >= ratio)) return hex;
  }
  return target;
}

export interface AccentTokens {
  accent: string;
  deep: string;
  onAccent: string;
  /** [light, dark] */
  text: [string, string];
  /** [light, dark] */
  focus: [string, string];
}

/** Compute the accent token set for any hex color. Pure, so it works in SSR and at build time. */
export function accentTokens(color: string, overrides: Partial<AccentTokens> = {}): AccentTokens {
  const accent = toHex(parse(color));
  const onAccent = contrast(INK, accent) >= contrast(WHITE, accent) ? INK : WHITE;
  const deep = toHex(mix(parse(accent), parse(INK), 0.14));
  const textLight = adjust(accent, INK, PAPER_LIGHT, 4.5);
  const textDark = adjust(accent, WHITE, PAPER_DARK, 4.5);
  // Focus ring: 3:1 is the non-text minimum; keep ink in light mode when the accent is pale.
  const focusLight = contrast(accent, PAPER_LIGHT[0]!) >= 3 ? accent : INK;
  const focusDark = adjust(accent, WHITE, PAPER_DARK, 3);
  return { accent, deep, onAccent, text: [textLight, textDark], focus: [focusLight, focusDark], ...overrides };
}

/**
 * A custom accent as inline CSS custom properties. Spread it on any element,
 * or pass the color straight to `<Theme accent="#7d97ff">`.
 *
 * ```tsx
 * <body style={accentStyle("#ff2f8e")}>
 * ```
 */
export function accentStyle(color: string, overrides?: Partial<AccentTokens>): CSSProperties {
  const t = accentTokens(color, overrides);
  return {
    "--amo-accent": t.accent,
    "--amo-accent-deep": t.deep,
    "--amo-on-accent": t.onAccent,
    "--amo-accent-text": `light-dark(${t.text[0]}, ${t.text[1]})`,
    "--amo-focus": `light-dark(${t.focus[0]}, ${t.focus[1]})`,
  } as CSSProperties;
}
