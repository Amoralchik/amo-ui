import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  AutoGrid, Checker, Container, Dots, Grid, GridPaper, GridSpan, Hatch, Hl, KeyValue, Mark, QuarterMark,
  RailLayout, Section, SectionHead, Stack, Stripes, Surface, Text, Theme, VerticalText, ACCENTS, type Accent,
} from "amo-ui";
import tokens from "../../../tokens/tokens.json";
import type { PageProps } from "../App";
import { ApiTable, Demo } from "../Demo";

/* ---------------- color math (live, from computed styles) ---------------- */
type RGB = [number, number, number];
function resolve(cssVar: string, scope: Element): RGB {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;color:var(${cssVar})`;
  scope.append(probe);
  const rgb = getComputedStyle(probe).color.match(/[\d.]+/g)!.map(Number).slice(0, 3) as RGB;
  probe.remove();
  return rgb;
}
const hex = (c: RGB) => "#" + c.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
const lum = (c: RGB) => {
  const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: RGB, b: RGB) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
function Ratio({ value, min }: { value: number; min: number }) {
  const ok = value >= min;
  return (
    <span className={ok ? "d-badge" : "d-badge d-badge--fail"} title={`WCAG minimum ${min}:1`}>
      {value.toFixed(2)} {ok ? (value >= 7 ? "AAA" : "AA") : "FAIL"}
    </span>
  );
}

/** Re-render when theme/accent or OS scheme changes, so computed values stay current. */
function useSchemeTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => requestAnimationFrame(() => setTick((t) => t + 1));
    const mo = new MutationObserver(bump);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-accent"] });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", bump);
    document.fonts?.ready.then(bump);
    addEventListener("resize", bump);
    return () => { mo.disconnect(); mq.removeEventListener("change", bump); removeEventListener("resize", bump); };
  }, []);
  return tick;
}

const NEUTRALS = ["paper", "paper-2", "paper-3", "ink", "ink-2", "ink-3", "line", "line-strong", "ok", "warn", "fault"] as const;
const color = tokens.color as unknown as Record<string, [string, string]>;
const accents = tokens.accent as unknown as Record<Accent, Record<string, string | [string, string]>>;
const tokenCount = Object.entries(tokens as unknown as Record<string, Record<string, unknown>>)
  .filter(([g]) => !g.startsWith("$") && g !== "density")
  .reduce((n, [g, v]) => {
    const group = g === "accent" ? (v[v.$default as string] as Record<string, unknown>) : v;
    return n + Object.keys(group).filter((k) => !k.startsWith("$")).length;
  }, 0);

/* ---------------- page ---------------- */
export function Foundations({ accent, setAccent }: PageProps) {
  const tick = useSchemeTick();
  return (
    <>
      <Hero />
      <div className="d-marquee amo-inverse" aria-hidden="true">
        <div className="d-marquee-track amo-label">
          {[0, 1].map((k) => (
            <span key={k} className="d-marquee-set">
              {["AMO SYSTEMS", "FOUNDATIONS", "COLOR", "TYPE", "SPACE", "PATTERNS"].map((w) => <span key={w}>{w}<i>✕</i></span>)}
            </span>
          ))}
        </div>
      </div>

      <Container>
        <Section id="color" aria-labelledby="color-title">
          <SectionHead split num="01 / Color" titleId="color-title" title={<>Paper, ink,<br />one accent.</>}
            lede={<>Neutrals carry the page. The accent is a <b>fill</b>, never a tint, and only one is live per view. Every value is a <code>light-dark()</code> pair, so a subtree flips with <code>color-scheme</code>. Ratios are measured live.</>} />
          <h3 className="amo-label d-subhead">A / Neutrals &amp; status</h3>
          <Swatches tick={tick} />
          <h3 className="amo-label d-subhead">B / Accent presets <span className="amo-muted">— &lt;Theme accent&gt;</span></h3>
          <Grid cols={3} gap={4}>
            {ACCENTS.map((a) => <AccentCard key={a} name={a} live={a === accent} onUse={() => setAccent(a)} tick={tick} />)}
          </Grid>
          <h3 className="amo-label d-subhead">C / Inverse subtree <span className="amo-muted">— &lt;Theme inverse&gt;</span></h3>
          <Theme inverse className="d-inverse-demo">
            <Text variant="index">PANEL / INVERSE</Text>
            <Text variant="h3" as="p">Same tokens, dark scheme.</Text>
            <Text>Nothing in here is restyled. <code>inverse</code> sets <code>color-scheme: dark</code>, and every token resolves its dark half.</Text>
            <Text variant="label" prompt>Status: <span className="amo-accent-text">stable</span></Text>
          </Theme>
          <h3 className="amo-label d-subhead">D / Chart colors</h3>
          <p className="amo-body">Eight slots in a fixed order, checked for color-blind separation. Give a series a slot, not a rank, so filtering never repaints the others. Past eight, fold the rest into Other or split the chart. In light mode four slots are under 3:1 on white, which is why every chart has a legend and a data table. <code>--amo-ok</code> and <code>--amo-fault</code> are for states, not for series.</p>
          <ApiTable columns={["Token", "Colors"]} rows={[
            { prop: "--amo-chart-1…8", type: "light-dark()", note: "Blue, orange, aqua, yellow, magenta, green, violet, red." },
            { prop: "--amo-chart-ink / accent / base / other", type: "light-dark()", note: "A lone series, a highlight, the rest when one is highlighted, the Other slice." },
            { prop: "--amo-heat-1…5", type: "light-dark()", note: "One blue ramp for heatmaps. Near zero it recedes into the surface." },
          ]} />
        </Section>

        <Section id="type" aria-labelledby="type-title">
          <SectionHead split num="02 / Type" titleId="type-title" title={<>Two<br />voices.</>}
            lede={<><b>Loud:</b> Archivo 800–900, slightly condensed, tight leading, negative tracking. <b>Quiet:</b> JetBrains Mono at 11–12px, uppercase, tracked. Sizes are fluid, so resize the window and watch the px column.</>} />
          <Specimen tick={tick} />
          <h3 className="amo-label d-subhead">Width axis <span className="amo-muted">— Archivo wdth 62–125</span></h3>
          <AxisPlayground />
          <h3 className="amo-label d-subhead">Emphasis</h3>
          <div className="amo-cluster d-emph" style={{ ["--gap" as string]: "32px" }}>
            <Text variant="h2" as="p">Total <Hl>neural</Hl> dominance</Text>
            <Text variant="h4" as="p">Value marked <Mark>0.001ms</Mark> latency</Text>
            <Text variant="label" prompt>Override capacity: 100%</Text>
          </div>
        </Section>

        <Section id="space" aria-labelledby="space-title">
          <SectionHead split num="03 / Space & shape" titleId="space-title" title={<>Hard<br />edges.</>}
            lede={<>A 4px spacing base. <b>Radius is zero</b>; the only curves are quarter-circles and arcs. Elevation is a hard offset shadow, never blur. Hover the card.</>} />
          <Grid cols={12} className="d-space-grid">
            <GridSpan span={7}>
              <h3 className="amo-label d-subhead d-subhead--flush">Spacing scale</h3>
              <div className="d-space">
                {Object.entries(tokens.space).filter(([k]) => !k.startsWith("$") && k !== "0").map(([k, v]) => (
                  <div key={k} className="d-space-row amo-micro">
                    <code>--amo-space-{k}</code><span>{v}</span>
                    <span className="d-space-bar" style={{ width: `var(--amo-space-${k})` }} />
                  </div>
                ))}
              </div>
            </GridSpan>
            <GridSpan span={5}>
              <Stack gap={10}>
                <div>
                  <h3 className="amo-label d-subhead d-subhead--flush">Rules</h3>
                  <Stack gap={4}>
                    {(["hair", "rule", "heavy"] as const).map((b) => (
                      <div key={b} className="d-rule-demo">
                        <span style={{ borderTop: `var(--amo-border-${b}) solid var(--amo-ink)` }} />
                        <code>--amo-border-{b}</code> {tokens.border[b]}
                      </div>
                    ))}
                  </Stack>
                </div>
                <div>
                  <h3 className="amo-label d-subhead d-subhead--flush">Elevation</h3>
                  <Surface as="article" rule="strong" lift className="d-lift-card">
                    <Text variant="index">ENTRY 054</Text>
                    <Text variant="h3" as="p">TRS-933</Text>
                    <Text variant="micro" tone="muted">&lt;Surface lift&gt; → var(--amo-shadow-hard)</Text>
                  </Surface>
                </div>
              </Stack>
            </GridSpan>
          </Grid>
        </Section>

        <Section id="patterns" aria-labelledby="patterns-title">
          <SectionHead split num="04 / Patterns" titleId="patterns-title" title={<>Texture<br />as signal.</>}
            lede={<>Decorative fills, sized like any block. Tune them with <code>color</code>, <code>size</code> and <code>weight</code>. They render <code>aria-hidden</code>.</>} />
          <AutoGrid ruled min={220} className="d-patterns">
            <PatternCell name="<Checker />"><Checker /></PatternCell>
            <PatternCell name="<Stripes />"><Stripes /></PatternCell>
            <PatternCell name='<Stripes color="var(--amo-accent)" />'><Stripes color="var(--amo-accent)" /></PatternCell>
            <PatternCell name="<Hatch />"><Hatch /></PatternCell>
            <PatternCell name="<Dots />"><Dots /></PatternCell>
            <PatternCell name="<Dots size={14} weight={1.6} />"><Dots size={14} weight={1.6} color="var(--amo-accent-text)" /></PatternCell>
            <PatternCell name="<GridPaper />"><GridPaper /></PatternCell>
            <PatternCell name="<QuarterMark size={96} />" center><QuarterMark size={96} /></PatternCell>
          </AutoGrid>
        </Section>

        <Section id="direction" aria-labelledby="direction-title">
          <SectionHead split num="05 / Direction" titleId="direction-title" title={<>Both ways<br />round.</>}
            lede={<>Set <code>dir="rtl"</code> on <code>&lt;html&gt;</code> or any subtree and every component mirrors: layout, arrow keys, popovers, sheets, drags and arrows. Set <code>lang</code> too: Arabic-script text then drops letter tracking and gets taller headings. The LTR / RTL switch in the header turns this whole site.</>} />
          <Demo name="direction/ArabicDemo" layout="block" />
          <ApiTable rows={[
            { prop: "side, position", type: '"start" | "end" | "left" | "right"', note: "start and end follow the direction; left and right never flip. Sheet and toasts default to end." },
            { prop: ".amo-mirror", type: "class", note: "Flips your own icon or glyph in right-to-left text. The built-in arrows have it. Leave it off checks, clocks and play buttons." },
            { prop: "--amo-dir", type: "1 | -1", note: "For your own translations and gradients: translate: calc(4px * var(--amo-dir)) 0." },
            { prop: "Stays left to right", type: "—", note: "Code, keyboard keys, one-time codes, terminals, and the plot area of charts, so time runs the same way everywhere." },
          ]} />
        </Section>

        <Section id="language" aria-labelledby="language-title">
          <SectionHead split num="06 / Language & links" titleId="language-title" title={<>Say it<br />once.</>}
            lede={<>Wrap the app in <code>AmoProvider</code> to translate every word the components show or read out, format numbers and dates, and send links through your router. It is optional: without it you get English and plain links.</>} />
          <Demo name="language/Languages" layout="block" />
          <ApiTable rows={[
            { prop: "locale", type: "string", note: 'For numbers, dates and sorting: "uk", "de-AT". Default "en-US". Set lang on <html> yourself.' },
            { prop: "labels", type: "AmoLabelOverrides", note: "uk and ru ship as amo-ui/locales/uk and amo-ui/locales/ru. Your own set can be partial; the rest stays English." },
            { prop: "renderLink", type: "(props) => ReactNode", note: "Your router's link, for every component with an href. Other sites, new tabs, downloads, mailto: and #anchors stay plain links." },
            { prop: "useAmo()", type: "{ locale, labels, renderLink, formatNumber }", note: "The same settings for your own components." },
            { prop: "Order", type: "prop → provider → English", note: "A prop on a component wins. An inner provider changes only what it sets." },
          ]} />
        </Section>

        <Section id="theme-state" aria-labelledby="theme-state-title">
          <SectionHead split num="07 / Theme state" titleId="theme-state-title" title={<>Picked once,<br />kept.</>}
            lede={<><code>ThemeProvider</code> remembers the theme and accent and applies them to <code>&lt;html&gt;</code>. <code>themeScript()</code> does the same before the first paint, so a reload doesn't flash. Try it: this picker changes the whole site.</>} />
          <Demo name="theme/ThemePicker" />
          <ApiTable rows={[
            { prop: "storageKey", type: "string | null", note: 'localStorage key. Default "amo-theme"; null remembers nothing. Blocked storage never throws.' },
            { prop: "accents / defaultAccent", type: "Record<string, hex> / string", note: "Your presets. Text and focus colors are derived. Default: acid, signal, cobalt." },
            { prop: "defaultTheme", type: '"auto" | "light" | "dark"', note: "Until the user picks one. Default auto." },
            { prop: "surfaces", type: "{ light, dark }", note: "Your text backgrounds, if a skin or your CSS changes them." },
            { prop: "themeColor", type: "[light, dark] | false", note: 'For <meta name="theme-color">. Default: the paper colors.' },
            { prop: "migrate", type: "(stored) => { theme, accent, customAccent }", note: "Runs once when nothing is saved yet, to carry over old keys." },
            { prop: "transition", type: "boolean", note: "Cross-fades themes and presets. Off under reduced motion, and while a custom color is dragged." },
            { prop: "useTheme()", type: "state and setters", note: "theme, resolvedTheme, accent, accents, customAccent, setTheme, setAccent, setCustomAccent, accentVars." },
            { prop: "<AccentPicker>", type: "names?, custom?, onChangeEnd?", note: "The presets as swatches, and one for any color. names is what tooltips and screen readers say. onChangeEnd gets { accent, customAccent }, for saving to a server." },
            { prop: "themeScript(options)", type: "string", note: "From amo-ui/theme-script, for an inline <script> in <head>. Same options as the provider." },
            { prop: "themeScriptHash(options)", type: "Promise<string>", note: "The script's hash for a Content-Security-Policy. shellScriptHash() is the one for AppShell and Sidebar." },
          ]} />
        </Section>

        <Section id="marks" aria-labelledby="marks-title">
          <SectionHead split num="08 / Marks" titleId="marks-title" title={<>Signed,<br />not decorated.</>}
            lede={<>Small identity marks for dashboards. They are drawn with CSS, hidden from screen readers, and follow the theme, the accent and the direction.</>} />
          <Demo name="marks/Brackets" label="Corner brackets" layout="block" />
          <Demo name="marks/SectionTitles" label="SectionTitle" layout="block" />
          <Demo name="marks/Slab" label='Hl variant="slab"' />
          <Demo name="marks/Grounds" label="Ground" layout="block" />
          <Demo name="marks/Everywhere" label="Light, dark, a custom accent, right to left" layout="block" />
          <ApiTable rows={[
            { prop: "frame", type: '"brackets" | "plain"', note: "On Panel, Card, Stat, Empty and Table. The default comes from the skin." },
            { prop: ".amo-brackets", type: "class", note: "The same box for your own element. It must not hide its overflow: put a scrolling box inside. --bracket-size and --bracket-color tune it." },
            { prop: "--amo-bracket-size", type: "14px", note: "Set it in your skin to bracket every panel, card, table and framed empty state. Boxes nested in them and filled ones stay plain." },
            { prop: "SectionTitle", type: "title, count, mark, level", note: 'h2 by default. Numbers in count follow the locale. mark="none" drops the bars.' },
            { prop: "Hl variant", type: '"stroke" | "slab"', note: "One word per headline. Its text stays upright and selectable." },
            { prop: "Ground pattern", type: '"topo" | "dots" | "grid"', note: "Fixed behind the page. Put it once, inside the element that paints the page background." },
            { prop: "Ground color / opacity / size / seed", type: "string / number", note: "Ink at 0.1 by default. size is the tile or cell in pixels." },
            { prop: "Ground contained", type: "boolean", note: "Fills the nearest positioned parent. Give that parent isolation: isolate." },
          ]} />
        </Section>
      </Container>
    </>
  );
}

function PatternCell({ name, center, children }: { name: string; center?: boolean; children: ReactNode }) {
  return (
    <figure className={center ? "d-pattern-center" : undefined}>
      {children}
      <figcaption className="amo-micro">{name}</figcaption>
    </figure>
  );
}

/* ---------------- hero ---------------- */
function Hero() {
  return (
    <RailLayout
      as="section"
      className="d-hero"
      railProps={{ className: "d-hero-rail" }}
      rail={
        <>
          <KeyValue className="d-meta" stack items={[["FIG.", "00 / FOUNDATIONS"], ["REV.", "2026.12"], ["BUILD", "0.7.0"], ["DEPS", "0"]]} />
          <div className="d-rail-words" aria-hidden="true">
            <VerticalText>AMO.SYS</VerticalText>
            <VerticalText className="amo-accent-text">UI KIT</VerticalText>
          </div>
        </>
      }
    >
      <div className="d-hero-cols">
        <div className="d-hero-main">
          <Text variant="index">INDEX AMO-UI &nbsp;/&nbsp; ENTRY 000</Text>
          <div className="d-hero-title-wrap">
            <Text variant="display" className="d-hero-title">AMO/<Hl>UI</Hl></Text>
            <QuarterMark className="d-hero-mark" />
          </div>
          <Text variant="sub" className="d-hero-sub">Huge type. Tiny metadata.<br />One loud accent.</Text>
          <Text className="d-hero-body">
            A technical-editorial React UI library for <b>things that ship</b>: spec-sheet layouts, condensed grotesk
            headlines, mono labels and hard edges. TypeScript, <b>zero runtime dependencies</b>, light and dark, three accents.
          </Text>
          <AutoGrid ruled min={140} className="d-stats">
            {[[String(tokenCount), "Tokens"], ["03", "Accents"], ["02", "Themes"], ["00", "Dependencies"]].map(([n, l]) => (
              <div key={l} className="d-stat"><span className="d-stat-num">{n}</span><span className="amo-micro amo-muted">{l}</span></div>
            ))}
          </AutoGrid>
        </div>
        <div className="d-hero-deco" aria-hidden="true">
          <Checker size={20} className="d-deco-checker" />
          <Stripes className="d-deco-stripes" />
          <Dots size={22} weight={2} className="d-deco-dots" />
          <p className="amo-micro d-deco-cap">SEVERED FROM THE TEMPLATE.<br />ANCHORED TO THE GRID.</p>
        </div>
      </div>
    </RailLayout>
  );
}

/* ---------------- swatches ---------------- */
function Swatches({ tick }: { tick: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vals, setVals] = useState<Record<string, { hex: string; dark: boolean; badge: ReactNode }>>({});
  useLayoutEffect(() => {
    const scope = ref.current;
    if (!scope) return;
    const paper = resolve("--amo-paper", scope);
    const ink = resolve("--amo-ink", scope);
    const next: typeof vals = {};
    for (const k of NEUTRALS) {
      const c = resolve(`--amo-${k}`, scope);
      const isText = k.startsWith("ink") || k === "line-strong" || k === "ok" || k === "warn" || k === "fault";
      next[k] = {
        hex: hex(c),
        dark: lum(c) < 0.18, // where white text starts to read better than ink
        badge: isText
          ? <><span className="amo-micro amo-muted">vs paper</span> <Ratio value={ratio(c, paper)} min={k === "line-strong" ? 3 : 4.5} /></>
          : k.startsWith("paper")
            ? <><span className="amo-micro amo-muted">ink on it</span> <Ratio value={ratio(ink, c)} min={4.5} /></>
            : <span className="amo-micro amo-muted">decorative rule</span>,
      };
    }
    setVals(next);
  }, [tick]);
  return (
    <AutoGrid ruled min={200} ref={ref} className="d-swatches">
      {NEUTRALS.map((k) => (
        <div key={k} className="d-swatch">
          <div className="d-swatch-chip" style={{ background: `var(--amo-${k})` }}>
            <span style={{ color: vals[k]?.dark ? "#f0f0ea" : "#0c0c0e" }}>{vals[k]?.hex}</span>
          </div>
          <div className="d-swatch-info">
            <span className="d-swatch-name">{k}</span>
            <code className="amo-micro">--amo-{k}</code>
            <span className="d-swatch-vals amo-micro"><span>L {color[k]?.[0]}</span><span>D {color[k]?.[1]}</span></span>
            <span>{vals[k]?.badge}</span>
          </div>
        </div>
      ))}
    </AutoGrid>
  );
}

function AccentCard({ name, live, onUse, tick }: { name: Accent; live: boolean; onUse: () => void; tick: number }) {
  const ref = useRef<HTMLElement>(null);
  const [r, setR] = useState<{ on: number; text: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const paper = resolve("--amo-paper", el);
    setR({
      on: ratio(resolve("--amo-on-accent", el), resolve("--amo-accent", el)),
      text: ratio(resolve("--amo-accent-text", el), paper),
    });
  }, [tick]);
  const v = accents[name];
  const fmt = (x: string | [string, string] | undefined) => (Array.isArray(x) ? x.join(" / ") : x);
  return (
    <Theme as="article" accent={name} ref={ref as never} className="d-accent" data-live={live}>
      <div className="d-accent-fill">
        <span className="amo-label">ACCENT / {name.toUpperCase()}</span>
        <span className="amo-display">Aa</span>
        <span className="amo-micro">ON-ACCENT {r && <Ratio value={r.on} min={4.5} />}</span>
      </div>
      <div className="d-accent-body">
        <Text variant="h4" as="p" tone="accent">Accent as text</Text>
        <KeyValue className="amo-micro" items={[
          ["accent", fmt(v.accent)], ["on-accent", fmt(v["on-accent"])], ["accent-text", fmt(v["accent-text"])],
          ["ratio", r ? <>text/paper <Ratio value={r.text} min={4.5} /></> : "…"],
        ]} />
        <button type="button" onClick={onUse} disabled={live}>{live ? "In use" : `Use ${name} →`}</button>
      </div>
    </Theme>
  );
}

/* ---------------- type specimen ---------------- */
const SPECIMEN: [variant: Parameters<typeof Text>[0]["variant"], text: string][] = [
  ["display", "Override"],
  ["h1", "Neural Grid"],
  ["h2", "Operating outside the perimeter"],
  ["h3", "Zero latency between intent and execution"],
  ["h4", "The architecture of autonomy"],
  ["sub", "Severed from the cloud. Anchored to the hardware."],
  ["lead", "The perimeter is the defining feature of the system. Inside it, the rules are local and every decision is visible."],
  ["body", "By removing the uplink we eliminate external vulnerabilities. Data is processed on proprietary silicon, encrypted at the hardware level and stored within a zero-trust perimeter."],
  ["label", "Kernel: ARC-10.8842-generic // build 10.0.4-LTS"],
  ["micro", "Date: 20XX   Time: 18:30   ID: OFF-GRID   Mode: standalone"],
];

function Specimen({ tick }: { tick: number }) {
  return (
    <div className="d-specimen">
      {SPECIMEN.map(([variant, text]) => <SpecimenRow key={variant} variant={variant} text={text} tick={tick} />)}
    </div>
  );
}
function SpecimenRow({ variant, text, tick }: { variant: Parameters<typeof Text>[0]["variant"]; text: string; tick: number }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [m, setM] = useState("");
  useLayoutEffect(() => {
    if (!ref.current) return;
    const cs = getComputedStyle(ref.current);
    const fs = parseFloat(cs.fontSize);
    setM(`${Math.round(fs)}px / ${(parseFloat(cs.lineHeight) / fs || 0).toFixed(2)} · ${cs.fontWeight}`);
  }, [tick]);
  return (
    <div className="d-spec-row">
      <div className="d-spec-meta amo-micro"><b>variant="{variant}"</b><span>{m}</span></div>
      <Text variant={variant} as="p" ref={ref}>{text}</Text>
    </div>
  );
}

function AxisPlayground() {
  const [wdth, setWdth] = useState(96);
  const [wght, setWght] = useState(900);
  return (
    <div className="d-axis amo-rule">
      <p className="d-axis-word" style={{ fontVariationSettings: `"wdth" ${wdth}, "wght" ${wght}`, fontWeight: wght }}>TYPHOON</p>
      <div className="d-axis-controls amo-label">
        <label>wdth <output>{wdth}</output><input className="amo-range" type="range" min={62} max={125} value={wdth}
          style={{ ["--_pct" as string]: `${((wdth - 62) / 63) * 100}%` }} onChange={(e) => setWdth(+e.target.value)} /></label>
        <label>wght <output>{wght}</output><input className="amo-range" type="range" min={100} max={900} step={10} value={wght}
          style={{ ["--_pct" as string]: `${((wght - 100) / 800) * 100}%` }} onChange={(e) => setWght(+e.target.value)} /></label>
      </div>
    </div>
  );
}
