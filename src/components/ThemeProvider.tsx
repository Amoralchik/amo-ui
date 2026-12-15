import {
  createContext, useContext, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  accentVars, currentTheme, paintTheme, parseTheme, saveTheme, themeConfig,
  type SavedTheme, type ThemeConfig, type ThemeOptions, type ThemeState,
} from "../theme-state";
import type { ThemeMode } from "./Theme";

export type { ThemeOptions, ThemeState } from "../theme-state";

type Migrate = (stored: unknown) => Partial<ThemeState> | null | undefined;

export interface ThemeProviderProps extends ThemeOptions {
  /**
   * Carry over a choice from before this provider. Called once, when nothing of ours is saved, with what is under
   * `storageKey`, if anything. Read your old keys in it and return what you find.
   */
  migrate?: Migrate;
  /** Cross-fade when the theme or a preset changes, where the browser can. Off under reduced motion. Default true. */
  transition?: boolean;
  /** The app. */
  children?: ReactNode;
}

export interface ThemeControls extends ThemeState {
  /** What is on screen: "auto" resolved to the system's setting. */
  resolvedTheme: "light" | "dark";
  /** Names of the presets, in order. */
  accents: readonly string[];
  /** CSS variables of each preset, for a picker of your own: put them and `data-accent` on its swatch. Empty for the built-in ones. */
  accentVars: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Changes it, and remembers it. */
  setTheme: (theme: ThemeMode) => void;
  /** A preset name, or "custom" to go back to the last custom color. */
  setAccent: (accent: string) => void;
  /** Use any hex color, and remember it. Safe to call while dragging in a color picker. `null` forgets it. */
  setCustomAccent: (color: string | null) => void;
}

type Snapshot = ThemeState & Pick<ThemeControls, "resolvedTheme">;
const systemDark = () => matchMedia("(prefers-color-scheme: dark)");

/** The state lives outside React, so the page is painted before anything renders and other tabs can change it. */
function createStore(options: ThemeOptions, first: ThemeConfig, migrate: Migrate | undefined) {
  let config = first;
  let surfaces = options.surfaces;
  let saved: SavedTheme | null = null;
  let snapshot: Snapshot | null = null;
  let unsaved = false;
  const listeners = new Set<() => void>();

  /** The colors as they come out today: they were saved with other surfaces, or by an older version. */
  const recompute = (theme: SavedTheme) => {
    if (!theme.custom) return theme;
    const vars = accentVars(theme.custom, surfaces);
    if (JSON.stringify(vars) !== JSON.stringify(theme.vars)) unsaved = true;
    return { ...theme, vars };
  };
  const load = (): SavedTheme => {
    if (saved) return saved;
    let raw: string | null = null;
    try { raw = config.key && localStorage.getItem(config.key); } catch { /* blocked */ }
    const own = parseTheme(raw);
    saved = own && recompute(own);
    if (!saved) {
      saved = { v: 1 };
      try {
        let old: unknown = raw;
        try { old = JSON.parse(raw ?? "null"); } catch { /* a plain string */ }
        const found = migrate?.(old);
        if (found) { saved = saveTheme(saved, found, config, surfaces); unsaved = true; }
      } catch { /* blocked storage, or an old value we can't read */ }
    }
    return saved;
  };
  const write = () => {
    unsaved = false;
    if (!config.key) return;
    try { localStorage.setItem(config.key, JSON.stringify(saved)); } catch { /* blocked, or full */ }
  };
  const read = (): Snapshot => {
    if (snapshot) return snapshot;
    const state = currentTheme(load(), config);
    return (snapshot = { ...state, resolvedTheme: state.theme === "auto" ? (systemDark().matches ? "dark" : "light") : state.theme });
  };
  const refresh = () => {
    const before = snapshot;
    snapshot = null;
    const now = read();
    if (before && (Object.keys(now) as (keyof Snapshot)[]).every((k) => before[k] === now[k])) snapshot = before;
    paintTheme(load(), config, now.resolvedTheme === "dark");
    for (const listener of listeners) listener();
  };

  return {
    read,
    serverRead: ((): (() => Snapshot) => {
      const state = currentTheme({ v: 1 }, first);
      const server: Snapshot = { ...state, resolvedTheme: state.theme === "dark" ? "dark" : "light" };
      return () => server;
    })(),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    configure(next: ThemeConfig, nextSurfaces: ThemeOptions["surfaces"]) {
      if (next === config) return;
      config = next;
      surfaces = nextSurfaces;
      saved = recompute(load());
      refresh();
      if (unsaved) write();
    },
    start() {
      refresh();
      if (unsaved) write();
      const media = systemDark();
      const onStorage = (e: StorageEvent) => {
        if (e.storageArea !== localStorage || (e.key !== null && e.key !== config.key)) return;
        saved = recompute(parseTheme(e.newValue) ?? { v: 1 });
        refresh();
      };
      media.addEventListener("change", refresh);
      window.addEventListener("storage", onStorage);
      return () => {
        media.removeEventListener("change", refresh);
        window.removeEventListener("storage", onStorage);
      };
    },
    set(patch: Partial<ThemeState>, fade: boolean) {
      const update = () => {
        saved = saveTheme(load(), patch, config, surfaces);
        write();
        refresh();
      };
      if (!fade || !document.startViewTransition || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
      // flushSync: what React draws from the theme has to be in the same picture.
      document.startViewTransition(() => flushSync(update)).ready.catch(() => { /* skipped by a newer one */ });
    },
  };
}

const ThemeStateContext = /* @__PURE__ */ createContext<ThemeControls | null>(null);

/**
 * Remembers the theme and accent of the whole app, and applies them to `<html>`. Add `themeScript()` from
 * `amo-ui/theme-script` to `<head>` with the same options, and reloads don't flash.
 *
 * ```tsx
 * <ThemeProvider storageKey="app-theme" accents={{ lime: "#c4ff00", blue: "#1463ff" }} defaultAccent="lime">
 * ```
 */
export function ThemeProvider({ migrate, transition = true, children, ...options }: ThemeProviderProps) {
  // By value, so options written inline don't start over on every render.
  const key = JSON.stringify([options.storageKey, options.accents, options.defaultAccent, options.defaultTheme, options.surfaces, options.themeColor]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const config = useMemo(() => themeConfig(options), [key]);
  const [store] = useState(() => createStore(options, config, migrate));
  const fade = useRef(transition);
  useLayoutEffect(() => { fade.current = transition; });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => store.configure(config, options.surfaces), [store, config]);
  useLayoutEffect(() => store.start(), [store]);
  const state = useSyncExternalStore(store.subscribe, store.read, store.serverRead);
  const value = useMemo<ThemeControls>(() => ({
    ...state,
    accents: Object.keys(config.accents),
    accentVars: config.accents,
    setTheme: (theme) => store.set({ theme }, fade.current),
    setAccent: (accent) => store.set({ accent }, fade.current),
    setCustomAccent: (customAccent) => store.set({ customAccent, ...(customAccent !== null && { accent: "custom" }) }, false),
  }), [state, config, store]);
  return <ThemeStateContext.Provider value={value}>{children}</ThemeStateContext.Provider>;
}

/** The current theme and accent, and the setters. Needs a `<ThemeProvider>` above. */
export function useTheme(): ThemeControls {
  const value = useContext(ThemeStateContext);
  if (!value) throw new Error("amo-ui: useTheme() needs a <ThemeProvider> above it");
  return value;
}
