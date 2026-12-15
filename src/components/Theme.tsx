import { createElement, useEffect, type ComponentPropsWithRef } from "react";
import { cx, type BlockTag } from "../utils";
import { accentStyle } from "../accent";

export type Accent = "acid" | "signal" | "cobalt";
export type ThemeMode = "auto" | "light" | "dark";
/** Control heights, padding and text size: for pages, or for dashboards. */
export type Density = "comfortable" | "compact";
export type HoverMode = "lift" | "invert" | "none";

/** The names of the built-in accents. */
export const ACCENTS: readonly Accent[] = ["acid", "signal", "cobalt"];

/** A preset name, or any hex color (tokens are derived with accentTokens()). */
export type AccentValue = Accent | `#${string}`;
const isCustom = (a: AccentValue | undefined): a is `#${string}` => typeof a === "string" && a.startsWith("#");

export interface ThemeProps extends ComponentPropsWithRef<"div"> {
  /** Force light or dark for this subtree. `auto` (default) inherits. */
  theme?: ThemeMode;
  /** Accent preset, or any hex color, for this subtree. */
  accent?: AccentValue;
  /** Dark panel styling (paper-2 background, dark scheme) regardless of the page theme. */
  inverse?: boolean;
  /** A skin for this subtree: load `amo-ui/skins/workspace.css`, or a skin of your own with the same selector. */
  skin?: "editorial" | "workspace" | (string & {});
  /** What buttons and link cards do on hover: rise onto a shadow, swap colors, or nothing. Default: what the skin says. */
  hover?: HoverMode;
  /** `compact` makes controls, tables and text smaller for this subtree. Touch targets stay at 44px. Default: inherits. */
  density?: Density;
  /** The element to render. */
  as?: BlockTag;
}

/**
 * Scopes theme, accent, skin and density to a subtree. All tokens are `light-dark()` pairs,
 * so nested scopes just work:
 *
 * ```tsx
 * <Theme accent="signal"><Button variant="accent">Orange</Button></Theme>
 * <Theme inverse>Dark panel inside a light page</Theme>
 * ```
 */
export function Theme({ theme, accent, inverse, skin, hover, density, as = "div", className, style, ...rest }: ThemeProps) {
  return createElement(as, {
    "data-theme": theme && theme !== "auto" ? theme : undefined,
    "data-accent": isCustom(accent) ? "custom" : accent,
    "data-amo-skin": skin,
    "data-amo-hover": hover,
    "data-density": density,
    className: cx(inverse && "amo-inverse", className),
    style: isCustom(accent) ? { ...accentStyle(accent), ...style } : style,
    ...rest,
  });
}

/**
 * Applies theme and accent to `<html>`, for app-wide settings.
 * `auto` removes the override so the OS preference wins.
 */
export function useRootTheme(theme: ThemeMode = "auto", accent?: AccentValue) {
  useEffect(() => {
    const el = document.documentElement;
    if (theme === "auto") delete el.dataset.theme;
    else el.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    const el = document.documentElement;
    if (!accent) { delete el.dataset.accent; return; }
    if (!isCustom(accent)) { el.dataset.accent = accent; return; }
    el.dataset.accent = "custom";
    const vars = Object.entries(accentStyle(accent)) as [string, string][];
    for (const [k, v] of vars) el.style.setProperty(k, v);
    return () => { for (const [k] of vars) el.style.removeProperty(k); };
  }, [accent]);
}
