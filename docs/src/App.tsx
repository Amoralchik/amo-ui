import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import {
  ACCENTS, CommandPalette, ToastProvider, Container, Hl, Kbd, QuarterMark, Segmented, Stripes, Text, useCommandPalette, useRootTheme,
  type Accent, type Command, type Density, type ThemeMode,
} from "amo-ui";
import { Foundations } from "./pages/Foundations";
import { Primitives } from "./pages/Primitives";
import { Forms } from "./pages/Forms";
import { Containers } from "./pages/Containers";
import { Navigation } from "./pages/Navigation";
import { Feedback } from "./pages/Feedback";
import { Overlays } from "./pages/Overlays";
import { Display } from "./pages/Display";
import { Shell } from "./pages/Shell";
import { Charts } from "./pages/Charts";
import { Dates } from "./pages/Dates";
import { Conversation } from "./pages/Conversation";
import { Data } from "./pages/Data";
import { Poster } from "./pages/Poster";
import { Skins } from "./pages/Skins";

const PAGES = [
  { slug: "", num: "00", title: "Foundations", Page: Foundations },
  { slug: "primitives", num: "01", title: "Primitives", Page: Primitives },
  { slug: "forms", num: "02", title: "Forms", Page: Forms },
  { slug: "containers", num: "03", title: "Containers", Page: Containers },
  { slug: "navigation", num: "04", title: "Navigation", Page: Navigation },
  { slug: "feedback", num: "05", title: "Feedback", Page: Feedback },
  { slug: "overlays", num: "06", title: "Overlays", Page: Overlays },
  { slug: "display", num: "07", title: "Display", Page: Display },
  { slug: "shell", num: "08", title: "Shell", Page: Shell },
  { slug: "charts", num: "09", title: "Charts", Page: Charts },
  { slug: "dates", num: "10", title: "Dates", Page: Dates },
  { slug: "conversation", num: "11", title: "Conversation", Page: Conversation },
  { slug: "data", num: "12", title: "Data", Page: Data },
  { slug: "poster", num: "13", title: "Poster", Page: Poster },
  { slug: "skins", num: "14", title: "Skins", Page: Skins },
] as const;

/* ---------- hash routing: #/primitives/button → page "primitives", anchor "button" ---------- */
function parseHash() {
  const [, page = "", anchor] = location.hash.replace(/^#/, "").split("/");
  return { page, anchor };
}
function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const on = () => setRoute(parseHash());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    if (route.anchor) document.getElementById(route.anchor)?.scrollIntoView();
    else scrollTo({ top: 0, behavior: "instant" });
  }, [route]);
  return route;
}

/* ---------- theme state shared with the inline pre-paint script in index.html ---------- */
const STORE = "amo-docs";
type Dir = "ltr" | "rtl";
function readStore(): { theme: ThemeMode; accent: Accent; dir: Dir; density: Density } {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? "{}");
    return { theme: s.theme ?? "auto", accent: s.accent ?? "acid", dir: s.dir === "rtl" ? "rtl" : "ltr", density: s.density === "compact" ? "compact" : "comfortable" };
  } catch {
    return { theme: "auto", accent: "acid", dir: "ltr", density: "comfortable" };
  }
}

export function App() {
  const [prefs, setPrefs] = useState(readStore);
  useRootTheme(prefs.theme, prefs.accent);
  useLayoutEffect(() => { document.documentElement.dir = prefs.dir; }, [prefs.dir]);
  useLayoutEffect(() => { document.documentElement.dataset.density = prefs.density; }, [prefs.density]);
  useEffect(() => localStorage.setItem(STORE, JSON.stringify(prefs)), [prefs]);

  const { page } = useRoute();
  const current = PAGES.find((p) => p.slug === page) ?? PAGES[0];
  useEffect(() => { document.title = `AMO/UI — ${current.title}`; }, [current]);

  /* Ctrl+K palette: every page, the sections of the current page, theme and accent. */
  const [paletteOpen, setPaletteOpen] = useCommandPalette();
  const [sections, setSections] = useState<{ id: string; num: string; title: string }[]>([]);
  useEffect(() => {
    if (!paletteOpen) return;
    setSections([...document.querySelectorAll<HTMLElement>(".d-block[id]")].map((s) => ({
      id: s.id,
      num: s.querySelector(".amo-sec-num")?.textContent ?? "",
      title: s.querySelector("h2")?.textContent ?? s.id,
    })));
  }, [paletteOpen, page]);
  const commands = useMemo<Command[]>(() => [
    ...PAGES.map((p) => ({
      id: `page-${p.slug}`, group: "Pages", label: p.title, icon: p.num, hint: p === current ? "Current" : "Page",
      onSelect: () => { location.hash = `#/${p.slug}`; },
    })),
    ...sections.map((s) => ({
      id: `sec-${s.id}`, group: `On this page / ${current.title}`, label: s.title, icon: "#", hint: s.num,
      keywords: [s.num], onSelect: () => { location.hash = `#/${current.slug}/${s.id}`; },
    })),
    ...(["light", "dark", "auto"] as const).map((theme) => ({
      id: `theme-${theme}`, group: "Theme", label: `Theme: ${theme}`, icon: "◐", keywords: ["mode", "scheme"],
      onSelect: () => setPrefs((p) => ({ ...p, theme })),
    })),
    ...ACCENTS.map((accent) => ({
      id: `accent-${accent}`, group: "Theme", label: `Accent: ${accent}`, icon: <i className="d-swatch-dot" data-accent={accent} />,
      keywords: ["color"], onSelect: () => setPrefs((p) => ({ ...p, accent })),
    })),
    ...(["ltr", "rtl"] as const).map((dir) => ({
      id: `dir-${dir}`, group: "Theme", label: `Direction: ${dir === "ltr" ? "left to right" : "right to left"}`, icon: "⇄", keywords: ["rtl", "ltr", "arabic", "hebrew"],
      onSelect: () => setPrefs((p) => ({ ...p, dir })),
    })),
    ...(["comfortable", "compact"] as const).map((density) => ({
      id: `density-${density}`, group: "Theme", label: `Density: ${density}`, icon: "≡", keywords: ["size", "dense", "dashboard"],
      onSelect: () => setPrefs((p) => ({ ...p, density })),
    })),
  ], [current, sections]);

  return (
    <ToastProvider>
      <a className="d-skip amo-label" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      <header className="d-top">
        <a className="d-brand" href="#/" aria-label="AMO/UI home">
          <span className="d-brand-mark" aria-hidden="true"><QuarterMark size={26} /></span>
          <span className="d-brand-name">AMO/UI<br /><span className="amo-micro amo-muted">SYSTEM V.0.1</span></span>
        </a>
        <nav className="d-nav amo-label" aria-label="Pages">
          {PAGES.map((p) => (
            <a key={p.slug} href={`#/${p.slug}`} aria-current={p === current ? "page" : undefined}>{p.num} {p.title}</a>
          ))}
        </nav>
        <div className="d-controls">
          <button type="button" className="amo-btn amo-btn--sm d-search" onClick={() => setPaletteOpen(true)} aria-keyshortcuts="Control+K Meta+K">
            Search <span aria-hidden="true"><Kbd>Ctrl</Kbd> <Kbd>K</Kbd></span>
          </button>
          <Segmented<ThemeMode>
            aria-label="Theme"
            value={prefs.theme}
            onChange={(theme) => setPrefs((p) => ({ ...p, theme }))}
            options={[{ value: "auto", label: "Auto" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]}
          />
          <Segmented<Dir>
            aria-label="Text direction"
            value={prefs.dir}
            onChange={(dir) => setPrefs((p) => ({ ...p, dir }))}
            options={[{ value: "ltr", label: "LTR" }, { value: "rtl", label: "RTL" }]}
          />
          <Segmented<Density>
            aria-label="Density"
            value={prefs.density}
            onChange={(density) => setPrefs((p) => ({ ...p, density }))}
            options={[{ value: "comfortable", label: "Comfy" }, { value: "compact", label: "Compact" }]}
          />
          <Segmented<Accent>
            aria-label="Accent"
            value={prefs.accent}
            onChange={(accent) => setPrefs((p) => ({ ...p, accent }))}
            options={(["acid", "signal", "cobalt"] as const).map((a) => ({
              value: a,
              label: <><i className="d-swatch-dot" data-accent={a} />{a}</>,
            }))}
          />
        </div>
      </header>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} placeholder="Jump to a page or section" />

      <main id="main" tabIndex={-1}>
        <current.Page accent={prefs.accent} setAccent={(accent) => setPrefs((p) => ({ ...p, accent }))} />
      </main>

      <footer className="d-foot amo-inverse">
        <Container className="d-foot-inner">
          <Text variant="display" as="p" className="d-foot-title">AMO/<Hl>UI</Hl></Text>
          <div className="d-foot-meta amo-micro">
            <p>A VISUAL STUDY / {current.title.toUpperCase()}</p>
            <p>MIT LICENSE &nbsp;·&nbsp; <a href="https://amochi.dev">AMOCHI.DEV ↗</a></p>
          </div>
        </Container>
        <Stripes color="var(--amo-accent)" className="d-foot-stripes" />
        <p className="d-foot-ticker amo-label" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => <span key={i}>AMO SYSTEMS</span>)}
        </p>
      </footer>
    </ToastProvider>
  );
}

export interface PageProps {
  accent: Accent;
  setAccent: (a: Accent) => void;
}

/* ---------- shared page chrome ---------- */
export function PageHero({ index, title, lede, toc, page }: {
  index: string; title: ReactNode; lede: ReactNode; page: string; toc: [id: string, label: string][];
}) {
  return (
    <section className="d-page-hero">
      <div>
        <p className="amo-index">INDEX AMO-UI &nbsp;/&nbsp; {index}</p>
        <Text variant="display">{title}</Text>
        <Text variant="lead">{lede}</Text>
        <nav className="d-toc amo-label" aria-label="On this page">
          {toc.map(([id, label]) => <a key={id} href={`#/${page}/${id}`}>{label}</a>)}
        </nav>
      </div>
      <div className="d-page-hero__deco" aria-hidden="true">
        <span className="amo-checker" />
        <span className="amo-stripes" />
      </div>
    </section>
  );
}

export function DocBlock({ id, num, title, intro, children }: {
  id: string; num: string; title: ReactNode; intro: ReactNode; children: ReactNode;
}) {
  return (
    <section className="d-block" id={id} aria-labelledby={`${id}-h`}>
      <div className="d-block__head">
        <div>
          <p className="amo-sec-num">{num}</p>
          <h2 id={`${id}-h`}>{title}</h2>
        </div>
        <p className="amo-body">{intro}</p>
      </div>
      {children}
    </section>
  );
}
