import { createElement, useEffect, type ComponentPropsWithRef } from "react";
import { cx, type BlockTag } from "../utils";

export type Accent = "acid" | "signal" | "cobalt";
export type ThemeMode = "auto" | "light" | "dark";

export const ACCENTS: readonly Accent[] = ["acid", "signal", "cobalt"];

export interface ThemeProps extends ComponentPropsWithRef<"div"> {
  /** Force light or dark for this subtree. `auto` (default) inherits. */
  theme?: ThemeMode;
  /** Accent preset for this subtree. */
  accent?: Accent;
  /** Dark panel styling (paper-2 background, dark scheme) regardless of the page theme. */
  inverse?: boolean;
  as?: BlockTag;
}

/**
 * Scopes theme and accent to a subtree. All tokens are `light-dark()` pairs,
 * so nested scopes just work:
 *
 * ```tsx
 * <Theme accent="signal"><Button variant="accent">Orange</Button></Theme>
 * <Theme inverse>Dark panel inside a light page</Theme>
 * ```
 */
export function Theme({ theme, accent, inverse, as = "div", className, ...rest }: ThemeProps) {
  return createElement(as, {
    "data-theme": theme && theme !== "auto" ? theme : undefined,
    "data-accent": accent,
    className: cx(inverse && "amo-inverse", className),
    ...rest,
  });
}

/**
 * Applies theme and accent to `<html>`, for app-wide settings.
 * `auto` removes the override so the OS preference wins.
 */
export function useRootTheme(theme: ThemeMode = "auto", accent?: Accent) {
  useEffect(() => {
    const el = document.documentElement;
    if (theme === "auto") delete el.dataset.theme;
    else el.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    const el = document.documentElement;
    if (accent) el.dataset.accent = accent;
    else delete el.dataset.accent;
  }, [accent]);
}
