import { act, render, renderHook, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { accentStyle, Theme, ThemeProvider, useRootTheme, useTheme, type ThemeProviderProps } from "amo-ui";
import { themeScript, themeScriptHash } from "amo-ui/theme-script";
import type { ReactNode } from "react";

const root = document.documentElement;
const reset = () => {
  for (const { name } of [...root.attributes]) root.removeAttribute(name);
  document.head.querySelectorAll("meta").forEach((m) => m.remove());
};
beforeEach(() => { localStorage.clear(); reset(); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const accents = { lime: "#c4ff00", blue: "#1463ff" };
const setup = (props: ThemeProviderProps = {}) =>
  renderHook(() => useTheme(), { wrapper: ({ children }: { children: ReactNode }) => <ThemeProvider storageKey="t" accents={accents} {...props}>{children}</ThemeProvider> }).result;
const saved = () => JSON.parse(localStorage.getItem("t") ?? "null");
const painted = () => ({
  attributes: Object.fromEntries([...root.attributes].filter((a) => a.name !== "style").map((a) => [a.name, a.value])),
  accent: root.style.getPropertyValue("--amo-accent"), text: root.style.getPropertyValue("--amo-accent-text"), all: root.style.length,
  meta: [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => m.content),
});
const run = (options: ThemeProviderProps) => new Function(themeScript(options))();
const systemIsDark = (matches: boolean) => {
  const media = Object.assign(new EventTarget(), { matches, media: "" });
  vi.spyOn(window, "matchMedia").mockImplementation((q) => (q.includes("dark") ? media : { matches: false }) as MediaQueryList);
  return media;
};

test("remembers the theme and accent, and brings the custom color back", () => {
  const state = setup();
  expect(state.current).toMatchObject({ theme: "auto", accent: "lime", customAccent: null, resolvedTheme: "light", accents: ["lime", "blue"] });
  expect(saved()).toBeNull(); // nothing chosen yet, so a new default still reaches this user
  act(() => state.current.setTheme("dark"));
  act(() => state.current.setCustomAccent("#ff2f8e"));
  expect(painted()).toMatchObject({ attributes: { "data-theme": "dark", "data-accent": "custom" }, accent: "#ff2f8e", meta: ["#0d0d10"] });
  act(() => state.current.setAccent("blue"));
  expect(painted()).toMatchObject({ attributes: { "data-accent": "blue" }, accent: "#1463ff" });
  expect(state.current.customAccent).toBe("#ff2f8e");
  expect(setup().current).toMatchObject({ theme: "dark", accent: "blue", customAccent: "#ff2f8e" });
  act(() => state.current.setAccent("custom"));
  expect(painted().accent).toBe("#ff2f8e");
  act(() => state.current.setCustomAccent(null));
  expect(state.current).toMatchObject({ accent: "lime", customAccent: null });
});

/* ---------- the script and the provider paint the same ---------- */
const custom = { v: 1, accent: "custom", custom: "#ff2f8e", vars: accentStyle("#ff2f8e") };
const choices: Record<string, unknown> = {
  "nothing saved": undefined, "a preset": { v: 1, theme: "dark", accent: "blue" }, light: { v: 1, theme: "light" }, "a custom color": custom,
  "a preset that is gone": { v: 1, accent: "old" }, "a name from Object.prototype": { v: 1, accent: "toString" },
  "custom without a color": { v: 1, accent: "custom" }, "someone else's value": { theme: "dark" }, "a list": [1], "broken JSON": "{nope",
};
const optionSets: Record<string, ThemeProviderProps> = {
  "own accents": { accents }, "built-in accents": {}, "other defaults": { accents, defaultAccent: "blue", defaultTheme: "dark" },
  "own page color": { accents, themeColor: ["#f6f6f4", "#0a0a0b"] }, "no page color": { accents, themeColor: false }, "no storage": { accents, storageKey: null },
};
const cases = Object.keys(optionSets).flatMap((o) => Object.keys(choices).flatMap((c) => [false, true].map((dark) => [o, c, dark] as const)));
test.each(cases)("script and provider agree: %s, %s, dark system %s", (o, c, dark) => {
  systemIsDark(dark);
  const options = { storageKey: "t", ...optionSets[o] };
  const choice = choices[c];
  if (choice !== undefined) localStorage.setItem("t", typeof choice === "string" ? choice : JSON.stringify(choice));
  run(options);
  const first = painted();
  expect(first.attributes["data-accent"]).toBeTruthy();
  render(<ThemeProvider {...options} />);
  expect(painted()).toEqual(first); // after it
  reset();
  render(<ThemeProvider {...options} />);
  expect(painted()).toEqual(first); // and without it
});

test("the script is one safe line, the same every time, and its hash matches", async () => {
  const options = { accents: { "</script><b>": "#c4ff00" } };
  const script = themeScript(options);
  expect(script).not.toContain("<");
  expect(script).not.toContain("\n");
  expect(script).toBe(themeScript(options));
  run(options);
  expect(root.dataset.accent).toBe("</script><b>");
  expect(await themeScriptHash(options)).toBe(`'sha256-${createHash("sha256").update(script).digest("base64")}'`);
});

test("blocked storage never throws", () => {
  vi.stubGlobal("localStorage", { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } });
  expect(() => run({ storageKey: "t", accents })).not.toThrow();
  const state = setup({ migrate: () => ({ accent: localStorage.getItem("old") ?? undefined }) });
  act(() => state.current.setTheme("dark"));
  expect(state.current.theme).toBe("dark");
  expect(root.dataset.theme).toBe("dark");
});

test("migrate runs once, with the old value, and bad parts are dropped", () => {
  localStorage.setItem("t", "dark");
  const migrate = vi.fn((old: unknown) => ({ theme: old as "dark", accent: "nope", customAccent: "#f0a" }));
  expect(setup({ migrate }).current).toMatchObject({ theme: "dark", accent: "lime", customAccent: "#f0a" });
  expect(migrate).toHaveBeenCalledExactlyOnceWith("dark");
  expect(saved()).toMatchObject({ v: 1, theme: "dark", custom: "#f0a" });
  setup({ migrate });
  expect(migrate).toHaveBeenCalledOnce();
});

test("a saved custom color follows new surfaces", () => {
  localStorage.setItem("t", JSON.stringify({ v: 1, accent: "custom", custom: "#7d97ff", vars: accentStyle("#7d97ff") }));
  const surfaces = { light: ["#d0d0d0"], dark: ["#303030"] };
  setup({ surfaces });
  const now = accentStyle("#7d97ff", undefined, surfaces) as Record<string, string>;
  expect(painted().text).toBe(now["--amo-accent-text"]);
  expect(saved().vars).toEqual(now);
});

test("follows the system and other tabs", () => {
  const media = systemIsDark(false);
  const state = setup();
  act(() => { media.matches = true; media.dispatchEvent(new Event("change")); });
  expect(state.current.resolvedTheme).toBe("dark");
  expect(painted().meta).toEqual(["#0d0d10"]);
  act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "t", newValue: JSON.stringify({ v: 1, theme: "light", accent: "blue" }), storageArea: localStorage })); });
  expect(state.current).toMatchObject({ theme: "light", accent: "blue", resolvedTheme: "light" });
  expect(painted()).toMatchObject({ attributes: { "data-theme": "light", "data-accent": "blue" }, meta: ["#ffffff"] });
});

test("cross-fades a theme or preset, not a custom color, reduced motion or transition={false}", async () => {
  const start = vi.fn((update: () => void) => { update(); return { ready: Promise.reject(new Error("skipped")) }; });
  vi.stubGlobal("document", Object.assign(document, { startViewTransition: start }));
  Object.defineProperty(document, "hidden", { value: false, configurable: true });
  const state = setup();
  act(() => state.current.setTheme("dark"));
  expect(root.dataset.theme).toBe("dark");
  act(() => state.current.setAccent("blue"));
  expect(start).toHaveBeenCalledTimes(2);
  act(() => state.current.setCustomAccent("#ff2f8e"));
  expect(start).toHaveBeenCalledTimes(2);
  const plain = setup({ transition: false });
  act(() => plain.current.setTheme("light"));
  vi.spyOn(window, "matchMedia").mockImplementation((q) => Object.assign(new EventTarget(), { matches: q.includes("reduced"), media: q }) as MediaQueryList);
  act(() => state.current.setTheme("auto"));
  expect(start).toHaveBeenCalledTimes(2);
  delete (document as Partial<Document>).startViewTransition;
});

test("server markup hydrates with the saved choice and no mismatch", async () => {
  localStorage.setItem("t", JSON.stringify({ v: 1, theme: "dark", accent: "blue" }));
  const Show = () => { const t = useTheme(); return <p>{t.theme} {t.accent} {t.resolvedTheme}</p>; };
  const app = <ThemeProvider storageKey="t" accents={accents}><Show /></ThemeProvider>;
  const box = document.body.appendChild(document.createElement("div"));
  box.innerHTML = renderToString(app);
  expect(box.textContent).toBe("auto lime light");
  const problems: unknown[] = [];
  const hydrated = await act(async () => hydrateRoot(box, app, { onRecoverableError: (e) => problems.push(e) }));
  expect(problems).toEqual([]);
  expect(box.textContent).toBe("dark blue dark");
  await act(async () => hydrated.unmount());
  box.remove();
});

test("says what is wrong with the setup", () => {
  expect(() => themeScript({ accents, defaultAccent: "red" })).toThrow(/defaultAccent "red" is not in accents/);
  expect(() => themeScript({ accents: { custom: "#000000" } })).toThrow(/can't be the name/);
  expect(() => renderToString(<Uses />)).toThrow(/needs a <ThemeProvider>/);
});
function Uses() { useTheme(); return null; }

test("useRootTheme still works on its own", () => {
  const { rerender } = renderHook(({ accent }: { accent: "signal" | "#ff2f8e" }) => useRootTheme("dark", accent), { initialProps: { accent: "#ff2f8e" } as { accent: "signal" | "#ff2f8e" } });
  expect(painted()).toMatchObject({ attributes: { "data-theme": "dark", "data-accent": "custom" }, accent: "#ff2f8e" });
  rerender({ accent: "signal" });
  expect(painted()).toMatchObject({ attributes: { "data-accent": "signal" }, accent: "" });
  expect(localStorage).toHaveLength(0);
  render(<Theme accent="#ff2f8e">nested</Theme>);
  expect(screen.getByText("nested").dataset.accent).toBe("custom");
});
