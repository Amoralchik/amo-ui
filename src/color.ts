import { parse, toHex } from "./accent";

/** Hue 0–360, saturation and brightness 0–100. */
export interface HSV { h: number; s: number; v: number }

/** "#RGB", "#RRGGBB", with or without the "#", as "#rrggbb". null when it isn't one. */
export function parseHex(text: string | null | undefined): string | null {
  const t = text?.trim() ?? "";
  return /^#?([\da-f]{3}|[\da-f]{6})$/i.test(t) ? toHex(parse(t)) : null;
}

export function hsvToHex({ h, s, v }: HSV): string {
  const top = (v / 100) * 255;
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return top - top * (s / 100) * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return toHex([channel(5), channel(3), channel(1)]);
}

/** Gray has no hue, and black no saturation either: those come from `last`, so a slider doesn't jump on the way through. */
export function hexToHsv(hex: string, last: HSV = { h: 0, s: 0, v: 0 }): HSV {
  const [r, g, b] = parse(hex);
  const max = Math.max(r, g, b), span = max - Math.min(r, g, b);
  if (max === 0) return { ...last, v: 0 };
  const v = (max / 255) * 100;
  if (span === 0) return { h: last.h, s: 0, v };
  const h = max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return { h: h * 60, s: (span / max) * 100, v };
}
