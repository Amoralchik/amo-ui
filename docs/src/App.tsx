import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import {
  ACCENTS, AccentPicker, CommandPalette, ToastProvider, Container, Hl, Kbd, QuarterMark, Segmented, Stripes, Text, useCommandPalette, useTheme,
  type Accent, type Command, type Density, type ThemeMode,
} from "amo-ui";
import { COMPONENTS, GROUPS, type ComponentDoc } from "./components";
import { ComponentPage } from "./ComponentPage";
import { Foundations } from "./pages/Foundations";
import { Components } from "./pages/Components";
import { Poster } from "./pages/Poster";
import { Skins } from "./pages/Skins";

const PAGES = [
  { slug: "", title: "Foundations", Page: Foundations },
  { slug: "components", title: "Components", Page: Components },
  { slug: "skins", title: "Skins", Page: Skins },
  { slug: "poster", title: "Poster", Page: Poster },
] as const;

/* ---------- hash routing: #/components/button/usage, #/skins/hover ---------- */
function parseHash(): { page: string; doc?: ComponentDoc; anchor?: string } {
  const [, page = "", item, rest] = location.hash.replace(/^#/, "").split("/");
  const isPage = page === "foundations" || PAGES.some((p) => p.slug === page);
  if (isPage && page !== "components") return { page, anchor: item };
  // Before 0.5 components were parts of group pages: #/forms/field.
  const doc = COMPONENTS.find((c) => c.slug === item);
  return { page: "components", doc, anchor: rest };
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

/* ---------- direction and density, shared with the inline script in index.html. ThemeProvider has the rest. ---------- */
const STORE = "amo-docs";
type Dir = "ltr" | "rtl";
function readStore(): { dir: Dir; density: Density } {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? "{}");
    return { dir: s.dir === "rtl" ? "rtl" : "ltr", density: s.density === "compact" ? "compact" : "comfortable" };
  } catch {
    return { dir: "ltr", density: "comfortable" };
  }
}

export function App() {
  const [prefs, setPrefs] = useState(readStore);
  const { theme, setTheme, accent, setAccent } = useTheme();
  useLayoutEffect(() => { document.documentElement.dir = prefs.dir; }, [prefs.dir]);
  useLayoutEffect(() => { document.documentElement.dataset.density = prefs.density; }, [prefs.density]);
  useEffect(() => localStorage.setItem(STORE, JSON.stringify(prefs)), [prefs]);

  const { page, doc } = useRoute();
  const current = PAGES.find((p) => p.slug === page) ?? PAGES[0];
  const title = doc?.name ?? current.title;
  const path = doc ? `#/components/${doc.slug}` : `#/${current.slug || "foundations"}`;
  useEffect(() => { document.title = `${title} — AMO/UI`; }, [title]);

  /* Ctrl+K palette: every page and component, the sections of the current page, theme and accent. */
  const [paletteOpen, setPaletteOpen] = useCommandPalette();
  const [sections, setSections] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    if (!paletteOpen) return;
    setSections([...document.querySelectorAll<HTMLElement>("#main :is(.d-block, .amo-section, .d-part, .d-variation)[id]")].map((el) => ({
      id: el.id,
      title: el.querySelector("h2, h3")?.textContent ?? el.getAttribute("aria-label") ?? el.id,
    })));
  }, [paletteOpen, path]);
  const commands = useMemo<Command[]>(() => [
    ...PAGES.map((p) => ({
      id: `page-${p.slug}`, group: "Pages", label: p.title, icon: "■", hint: "Page", checked: (p === current && !doc) || undefined,
      onSelect: () => { location.hash = `#/${p.slug}`; },
    })),
    ...sections.map((s) => ({
      id: `sec-${s.id}`, group: `On this page / ${title}`, label: s.title, icon: "#", onSelect: () => { location.hash = `${path}/${s.id}`; },
    })),
    ...GROUPS.flatMap((g) => g.components.map((c) => ({
      id: `component-${c.slug}`, group: g.title, label: c.name, icon: "□", keywords: [c.slug, ...c.api], checked: c === doc || undefined,
      onSelect: () => { location.hash = `#/components/${c.slug}`; },
    }))),
    ...(["light", "dark", "auto"] as const).map((mode) => ({
      id: `theme-${mode}`, group: "Theme", label: `Theme: ${mode}`, icon: "◐", checked: mode === theme, keywords: ["mode", "scheme"],
      onSelect: () => setTheme(mode),
    })),
    ...ACCENTS.map((name) => ({
      id: `accent-${name}`, group: "Theme", label: `Accent: ${name}`, icon: <i className="d-swatch-dot" data-accent={name} />,
      checked: name === accent, keywords: ["color"], onSelect: () => setAccent(name),
    })),
    ...(["ltr", "rtl"] as const).map((dir) => ({
      id: `dir-${dir}`, group: "Theme", label: `Direction: ${dir === "ltr" ? "left to right" : "right to left"}`, icon: "⇄", checked: dir === prefs.dir, keywords: ["rtl", "ltr", "arabic", "hebrew"],
      onSelect: () => setPrefs((p) => ({ ...p, dir })),
    })),
    ...(["comfortable", "compact"] as const).map((density) => ({
      id: `density-${density}`, group: "Theme", label: `Density: ${density}`, icon: "≡", checked: density === prefs.density, keywords: ["size", "dense", "dashboard"],
      onSelect: () => setPrefs((p) => ({ ...p, density })),
    })),
  ], [current, doc, title, path, sections, theme, setTheme, accent, setAccent, prefs]);

  return (
    <ToastProvider>
      <a className="d-skip amo-label" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      <header className="d-top">
        <a className="d-brand" href="#/" aria-label="AMO/UI home">
          <span className="d-brand-mark" aria-hidden="true"><QuarterMark size={26} /></span>
          <span className="d-brand-name">AMO/UI<br /><span className="amo-micro amo-muted">SYSTEM V.0.6</span></span>
        </a>
        <nav className="d-nav amo-label" aria-label="Pages">
          {PAGES.map((p) => (
            <a key={p.slug} href={`#/${p.slug}`} aria-current={p === current ? (doc ? "true" : "page") : undefined}>{p.title}</a>
          ))}
        </nav>
        <div className="d-controls">
          <button type="button" className="amo-btn amo-btn--sm d-search" onClick={() => setPaletteOpen(true)} aria-keyshortcuts="Control+K Meta+K">
            Search <span aria-hidden="true"><Kbd>Ctrl</Kbd> <Kbd>K</Kbd></span>
          </button>
          <Segmented<ThemeMode>
            aria-label="Theme"
            value={theme}
            onChange={setTheme}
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
          <AccentPicker names={{ acid: "Acid", signal: "Signal", cobalt: "Cobalt" }} />
        </div>
      </header>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} placeholder="Find a component or section" />

      <main id="main" tabIndex={-1}>
        {doc ? <ComponentPage key={doc.slug} doc={doc} /> : <current.Page accent={accent as Accent} setAccent={setAccent} />}
      </main>

      <footer className="d-foot amo-inverse">
        <Container className="d-foot-inner">
          <Text variant="display" as="p" className="d-foot-title">AMO/<Hl>UI</Hl></Text>
          <div className="d-foot-meta amo-micro">
            <p>A VISUAL STUDY / {title.toUpperCase()}</p>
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
