import { accentStyle, type AccentSurfaces } from "./accent";
import type { ThemeMode } from "./components/Theme";

// What ThemeProvider and themeScript() agree on. No React in here: the script also runs in build tools.

/** Shared by `<ThemeProvider>` and `themeScript()`. Keep them in one object, so both get the same. */
export interface ThemeOptions {
  /** localStorage key for the choice. `null` remembers nothing. Default "amo-theme". */
  storageKey?: string | null;
  /** Your accents: name → hex color. Text and focus colors are derived. Default: acid, signal and cobalt. */
  accents?: Readonly<Record<string, string>>;
  /** Until the user picks one. Default: the first of `accents`. */
  defaultAccent?: string;
  /** Until the user picks one. Default "auto", the system's setting. */
  defaultTheme?: ThemeMode;
  /** The backgrounds your app puts text on, as in `accentTokens()`. */
  surfaces?: AccentSurfaces;
  /** Page color for the browser's toolbar, [light, dark]. `false` leaves `<meta name="theme-color">` alone. Default: the library's paper. */
  themeColor?: readonly [light: string, dark: string] | false;
}

export interface ThemeState {
  /** What the user picked. */
  theme: ThemeMode;
  /** A name from `accents`, or "custom". */
  accent: string;
  /** The last custom color, also while a preset is in use. */
  customAccent: string | null;
}

type Vars = Record<string, string>;
/** In localStorage. `vars` are the finished custom colors, so the script has nothing to compute. */
export interface SavedTheme { v: 1; theme?: ThemeMode; accent?: string; custom?: string; vars?: Vars }

export interface ThemeConfig {
  key: string | null;
  theme: ThemeMode;
  accent: string;
  /** CSS variables per preset. Empty for the built-in ones, which the stylesheet knows. */
  accents: Record<string, Vars>;
  color: readonly [string, string] | null;
}

const BUILT_IN = { acid: {}, signal: {}, cobalt: {} };
const PAPER = ["#ffffff", "#0d0d10"] as const;
const isMode = (v: unknown): v is ThemeMode => v === "auto" || v === "light" || v === "dark";
const isHex = (v: unknown): v is string => typeof v === "string" && /^#([\da-f]{3}|[\da-f]{6})$/i.test(v);

export const accentVars = (color: string, surfaces?: AccentSurfaces): Vars => accentStyle(color, undefined, surfaces) as Vars;
const VAR_NAMES = /* @__PURE__ */ Object.keys(/* @__PURE__ */ accentVars("#000"));

export function themeConfig({ storageKey = "amo-theme", accents, defaultAccent, defaultTheme = "auto", surfaces, themeColor = PAPER }: ThemeOptions): ThemeConfig {
  const sets: Record<string, Vars> = accents
    ? Object.fromEntries(Object.entries(accents).map(([name, color]) => [name, accentVars(color, surfaces)]))
    : BUILT_IN;
  const accent = defaultAccent ?? Object.keys(sets)[0];
  if (accent === undefined || !Object.hasOwn(sets, accent)) throw new Error(`amo-ui: defaultAccent "${accent}" is not in accents`);
  if (Object.hasOwn(sets, "custom")) throw new Error('amo-ui: "custom" can\'t be the name of an accent, it stands for the user\'s own color');
  return { key: storageKey, theme: defaultTheme, accent, accents: sets, color: themeColor || null };
}

/** A saved choice, or null when it isn't ours or is broken. */
export function parseTheme(raw: string | null): SavedTheme | null {
  let value: unknown;
  try { value = JSON.parse(raw ?? "null"); } catch { return null; }
  if (typeof value !== "object" || value === null || (value as SavedTheme).v !== 1) return null;
  const { theme, accent, custom, vars } = value as SavedTheme;
  const own = isHex(custom) && typeof vars === "object" && vars !== null;
  return {
    v: 1,
    ...(isMode(theme) && { theme }),
    ...(typeof accent === "string" && { accent }),
    ...(own && { custom, vars }),
  };
}

/** Add a choice to the saved one. Unknown names and values are left out. */
export function saveTheme(saved: SavedTheme, patch: Partial<ThemeState>, config: ThemeConfig, surfaces?: AccentSurfaces): SavedTheme {
  const next = { ...saved };
  if (isMode(patch.theme)) next.theme = patch.theme;
  if (patch.customAccent === null) { delete next.custom; delete next.vars; }
  else if (patch.customAccent !== undefined) { next.vars = accentVars(patch.customAccent, surfaces); next.custom = patch.customAccent; }
  if (patch.accent !== undefined && (patch.accent === "custom" ? next.custom : Object.hasOwn(config.accents, patch.accent))) next.accent = patch.accent;
  return next;
}

/** The choice with the defaults filled in. Accents that are gone fall back to the default. */
export function currentTheme(saved: SavedTheme, config: ThemeConfig): ThemeState {
  const known = saved.accent !== undefined && (saved.accent === "custom" ? saved.custom !== undefined : Object.hasOwn(config.accents, saved.accent));
  return { theme: saved.theme ?? config.theme, accent: known ? saved.accent! : config.accent, customAccent: saved.custom ?? null };
}

/** Put a theme on <html>. The script below does the same for the first paint; a test compares the two. */
export function paintTheme(saved: SavedTheme, config: ThemeConfig, dark: boolean) {
  const { theme, accent } = currentTheme(saved, config);
  const root = document.documentElement;
  if (theme === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
  root.setAttribute("data-accent", accent);
  const set = accent === "custom" ? saved.vars! : config.accents[accent]!;
  for (const name of VAR_NAMES) {
    if (set[name]) root.style.setProperty(name, set[name]);
    else root.style.removeProperty(name);
  }
  if (!config.color) return;
  let metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (!metas.length) {
    document.head.append(Object.assign(document.createElement("meta"), { name: "theme-color" }));
    metas = document.querySelectorAll('meta[name="theme-color"]');
  }
  for (const meta of metas) meta.content = config.color[dark ? 1 : 0];
}

/** `c` is a ThemeConfig, `n` the names a saved color set may contain. Old syntax on purpose: nothing compiles it. */
const SCRIPT = `(function(c,n){
var r=document.documentElement,s=null,h=Object.prototype.hasOwnProperty,i,m;
try{s=c.key&&JSON.parse(localStorage.getItem(c.key))}catch(e){}
if(!s||s.v!==1)s={};
var t=/^(auto|light|dark)$/.test(s.theme)?s.theme:c.theme,a=c.accent,v;
if(s.accent==="custom"&&s.custom&&s.vars){a="custom";v=s.vars}
else if(s.accent&&h.call(c.accents,s.accent))a=s.accent;
v=v||c.accents[a];
if(t==="auto")r.removeAttribute("data-theme");else r.setAttribute("data-theme",t);
r.setAttribute("data-accent",a);
for(i=n.length;i--;)if(v[n[i]])r.style.setProperty(n[i],v[n[i]]);
if(c.color){
m=document.querySelectorAll('meta[name="theme-color"]');
if(!m.length){m=document.createElement("meta");m.name="theme-color";document.head.appendChild(m);m=[m]}
t=t==="dark"||t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches;
for(i=m.length;i--;)m[i].content=c.color[t?1:0]
}
})`;

export const scriptFor = (config: ThemeConfig): string =>
  // No "<" anywhere, so nothing in the options can close the <script> element.
  `${SCRIPT.replaceAll("\n", "")}(${[config, VAR_NAMES].map((v) => JSON.stringify(v).replaceAll("<", "\\u003c")).join(",")})`;
