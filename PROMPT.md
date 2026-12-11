# Build prompt — AMO/UI

> Paste everything below the line into a new session opened in this folder.
> Things in `[brackets]` are decisions still open — change them before you start.

---

## Role & goal

You are building **AMO/UI**: an open-source UI library I'll use across my own projects (amochi.dev, Rem bot at rem.amochi.dev, browser extensions, the new-tab page, small web apps). Other people can use it too. It has to feel like one product family. The look is **technical-editorial / "industrial spec sheet"**: Swiss-grid posters crossed with hardware datasheets and system UI.

## Design language (non-negotiable)

**Mood:** a technical manual or product spec sheet for a fictional hardware company. It's confident and loud in the headlines and precise and tiny in the metadata. Use a lot of whitespace, hard edges and a single electric accent color.

**Color.** Neutral ink/paper plus **one** loud accent at a time. Start from these existing amochi.dev tokens and keep them:

```
--acid: #c8ec2c;  --acid-deep: #a9cc12;  --on-acid: #0c0c0e;
light: --paper #ffffff / --paper-2 #efefec / --paper-3 #e3e3df
       --ink #0c0c0e / --ink-2 #3a3a40 / --ink-3 #75757d / --line #d9d9d4
dark:  --paper #0d0d10 / --paper-2 #16161a / --paper-3 #202025
       --ink #f0f0ea / --ink-2 #b9b9c0 / --ink-3 #85858e / --line #2a2a31
inverse block: --inv-bg #0c0c0e / --inv-fg #ffffff / --inv-line #2b2b31
```

Make the accent swappable with a single attribute (`data-accent`). Ship three presets: `acid` (default lime), `signal` (orange ~#ff5a1f) and `cobalt` (electric blue ~#1a3cff). Each preset needs a correct `--on-accent` contrast color. Support light and dark via `prefers-color-scheme` plus a `data-theme` override.

**Type.**
- Display: **Archivo** variable (wdth 62–125, wght 300–900). Headlines are 800–900 weight, slightly condensed (`wdth` ~88–96), tight leading (~0.8–0.9) and negative tracking (~-0.045em), often uppercase.
- Labels and metadata: **JetBrains Mono** at 11–12px, uppercase, letter-spaced. Use it for IDs, revisions, coordinates, "FIG. 01 / SEC. 04", "BUILD 10.0.4-LTS // STABLE" and "> STATUS:" lines.
- Body: Archivo at normal width, 15–17px, using `--ink-2` for running text.
- Build a fluid type scale with `clamp()`. Display sizes should go up to about 180px.

**Shape and surface.** Square corners everywhere (radius 0). The only curves are quarter-circle and arc motifs. Use flat fills, no gradients and no soft blur shadows. Elevation is a **hard offset shadow** (`3px 3px 0 var(--ink)`), and buttons lift `translate(-3px,-3px)` on hover. Use hairline 1px rules and visible grid lines.

**Decorative primitives.** These are first-class components, not afterthoughts:
- `Checker`: conic-gradient checkerboard in the accent color.
- `Stripes`: 45° hazard stripes.
- `DotGrid`: radial dot matrix.
- `Barcode`: deterministic bars generated from a string seed.
- `Marquee`: an inverse band with a ticker separated by `✕`.
- `GridPaper`: a visible construction grid behind content.
- `Topo`: a subtle contour-line texture in SVG.
- `QuarterMark`: two quarter-circles, the brand glyph.
- `CircleIcon`: line icons in a circle (`→`, `←`, `↑`, `✱`, `⊗`), drawn as a single stroke weight.
- `RadialChart` / `ArcGauge`: thin-line radar and arc diagrams with callout labels.
- `VerticalText`: rotated 90° mono or display text for side rails.
- `IndexLabel`: "ENTRY 054", "01 / SELECTED ENTRIES", "INDEX AMO-26".
- `CornerMeta`: a block of tiny mono key/value lines (DATE / TIME / ID / MODE).

**Layout.** Use an asymmetric editorial grid with a left meta rail (`--rail`), a fluid gutter (`clamp(16px,3vw,40px)`) and numbered sections. Oversized type may overlap blocks and bleed off the edge. Accent blocks should snap to the grid.

**Motion.** Keep it minimal and mechanical: step and linear easing, marquee scroll, hard-offset hovers and blinking cursors. Everything must respect `prefers-reduced-motion`.

**Don't:** rounded cards, pastel palettes, glassmorphism, drop-shadow blur, emoji icons, more than one accent per view, or generic Tailwind/shadcn looks.

## Components (v0.1 scope)

1. **Foundations:** tokens (CSS custom properties plus a JSON export), reset, type scale, spacing scale, grid utilities and themes.
2. **Primitives:** Button (`accent` / `ink` / `ghost`, plus `sm` and `lg`), IconButton, Link (`→` internal, `↗` external), Tag/Badge (`DISCORD BOT · TYPESCRIPT`), Kbd, Divider.
3. **Form:** Input, Textarea, Select, Checkbox, Radio, Switch and Slider. All are square, use mono labels and show an accent focus ring.
4. **Containers:** Card / SpecCard (title, index label, key/value spec list, barcode footer), Panel (inverse), Section header (`sec-num` + giant title + lede), Stat tile (big number + mono caption).
5. **Navigation:** Top bar with brand mark and numbered nav, Tabs, Breadcrumb ("SEC. 04 / TOPOLOGY") and a Command palette (Ctrl+K, terminal-style).
6. **Feedback:** Toast, Alert (INITIALIZING / STABLE / FAULT states), Progress bar (segmented and dotted), Spinner (stepped), Tooltip, Dialog.
7. **Data:** Table (mono, hairline rules), Terminal block (`$ /stats server`), Code block, Key/value list.
8. **Decorative:** everything in the list above.

## Tech decisions

- **The core is plain CSS and vanilla JS with zero dependencies.** It's a single `amo-ui.css` plus an optional `amo-ui.js` for the interactive parts (marquee, command palette, dialog, barcode). It works on static sites like amochi.dev and in MV3 extensions without a build step.
- `[React wrappers in a later package, `@amo/ui-react` — yes/no?]`
- Class naming: `[short prefix such as `amo-btn`, or unprefixed like the current site.css?]`. Use BEM-ish modifiers (`amo-btn--accent`).
- Tokens come from a single source (`tokens.json`) that compiles to CSS variables. Keep the build small: plain Node scripts or Vite library mode, no heavy toolchain.
- Accessibility: WCAG 2.2 AA contrast in both themes and for every accent preset (verify the lime on paper and use `--acid-deep` or ink text where needed), visible focus, keyboard support for every interactive component and real semantic elements.
- License: `[MIT]`. Package name: `[@amochi/ui or amo-ui]`.

## Deliverables

1. Repo scaffold: `src/tokens`, `src/css`, `src/js`, `docs/`, a `README.md`, `LICENSE` and `CHANGELOG.md`.
2. **A docs site that is itself the showcase.** Build it in the poster style of the references, with one page per component showing live demos, variants, light/dark and accent switchers, and copy-paste HTML snippets.
3. A **kitchen-sink poster page** that recreates the feel of a spec-sheet poster (spec card, radial chart, vertical rail text, marquee, barcode) using only library components. This is the visual acceptance test.
4. Migrate one real surface as proof. Either amochi.dev's `site.css` primitives (`.btn`, `.checker`, `.stripes`, `.dots`, `.barcode`, `.marquee`, `.sec-head`) or the Rem landing page should be able to switch to AMO/UI with no visual regression.

## How to work

- Start with foundations and the docs shell. Show me the token sheet and type specimen in the browser before you build components.
- After each component group, screenshot it in light and dark with all three accents, and check contrast.
- Keep the CSS readable and well commented. Other people will read it.
- Ask me before adding any runtime dependency.

## Reference notes

The four reference images share these traits: a lime, orange or cobalt accent on white or light gray; huge condensed grotesk headlines; tiny mono technical metadata in the corners; checker, stripe and dot patterns; barcodes; circled line icons; topographic textures; vertical rotated text; radial and arc line diagrams; a repeating footer ticker ("ARC SYSTEMS ARC SYSTEMS…"); and fictional product IDs (TRS-933, XRT-2307, ARC-10). Capture that *language*. Don't copy any specific poster, logo or brand name from them.
