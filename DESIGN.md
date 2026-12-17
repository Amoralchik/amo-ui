---
name: AMO/UI
description: Technical-editorial React UI — huge condensed type, tiny mono metadata, hard edges and one loud accent.
colors:
  paper: "light-dark(#ffffff, #0d0d10)"
  paper-2: "light-dark(#efefec, #16161a)"
  paper-3: "light-dark(#e3e3df, #202025)"
  ink: "light-dark(#0c0c0e, #f0f0ea)"
  ink-2: "light-dark(#3a3a40, #b9b9c0)"
  ink-3: "light-dark(#66666e, #85858e)"
  line: "light-dark(#d9d9d4, #2a2a31)"
  line-strong: "light-dark(#0c0c0e, #f0f0ea)"
  fault: "light-dark(#c4281c, #ff6b5e)"
  ok: "light-dark(#1f7a3a, #5fd38a)"
  warn: "light-dark(#845400, #f2b53a)"
  on-status: "light-dark(#ffffff, #0c0c0e)"
  accent: "#c8ec2c"
  accent-deep: "#a9cc12"
  on-accent: "#0c0c0e"
  accent-text: "light-dark(#566b00, #c8ec2c)"
  focus: "light-dark(#0c0c0e, #c8ec2c)"
typography:
  display:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(58px, 10.4vw, 182px)"
    fontWeight: 900
    lineHeight: 0.8
    letterSpacing: "-0.045em"
    fontVariation: "'wdth' 96"
  h1:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(46px, 7.4vw, 124px)"
    fontWeight: 900
    lineHeight: 0.84
    letterSpacing: "-0.045em"
    fontVariation: "'wdth' 96"
  h2:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(36px, 4vw + 16px, 72px)"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 96"
  h3:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(26px, 2.2vw + 16px, 40px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 96"
  lead:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(17px, 1.2vw + 12px, 20px)"
    fontWeight: 400
    lineHeight: 1.4
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0.06em"
  micro:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "0.06em"
rounded:
  all: "0"
  circle: "50%"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
  "20": "80px"
  "24": "96px"
  "32": "128px"
components:
  button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.all}"
    height: "48px"
    padding: "12px 20px"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.all}"
    height: "48px"
    padding: "12px 20px"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.all}"
    height: "48px"
    padding: "12px 20px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.all}"
    height: "48px"
    padding: "12px 14px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.all}"
  tag:
    backgroundColor: "transparent"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.all}"
    padding: "3px 7px"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.all}"
    padding: "6px 9px"
---

# Design System: AMO/UI

The values above are a summary for readers and tools, with the default `acid`
accent. The source is [`tokens/tokens.json`](tokens/tokens.json); if they
disagree, the JSON is right and this file needs an update.

## Overview

**Creative North Star: "The Spec Sheet"**

Every screen reads like a datasheet for a machine that doesn't exist: a Swiss
poster crossed with a hardware manual. Headlines are enormous, condensed and
certain. Around them sits tiny monospace metadata, such as index numbers,
revisions and states, set as precisely as a part number. Between the two extremes
there is mostly paper.

Structure is drawn, not implied. Rules, frames and visible grids separate things;
corners are square; depth is a hard offset like a misregistered print. One
electric accent lands as solid blocks, and everything else is ink on paper.

The system works at two volumes. **Poster** (landing pages, section openers,
footers) uses the full display scale, patterns and bleed. **Tool** (the app
shell, tables, forms, charts, chat) keeps the same edges, mono labels and accent,
but drops headlines to 22–28px and puts data first.

**What it must never look like:** a default Tailwind or shadcn page. No rounded
cards, pastel tints, glass, soft shadows, gradient fills or emoji icons. (A line chart
can opt in to a fade under its lines. See Data.)

**Key characteristics:**
- Extreme contrast of scale: up to 182px beside 11px, with little in between.
- Radius 0, 1–2px rules, hard offset shadows.
- One accent per view, always a solid fill.
- Two voices: loud Archivo, quiet JetBrains Mono.
- Mechanical motion: short, stepped, no bounce.
- Light and dark are equals, and so are left-to-right and right-to-left.

This file describes `editorial`, the default skin. An app may change the tokens
in [`tokens/contract.json`](tokens/contract.json), and the shipped `workspace`
skin does so for dashboards. What no skin changes: square corners, no blur, the
two voices, one accent, and the contrast floor.

## Colors

Near-black ink on white paper, warm gray steps, and one color at full volume.

### Accent
Three presets ship, and any hex works through `<Theme accent="#…">`, which
derives AA-safe text and focus shades.

| Preset           | Fill      | Text on it | As text: light / dark   |
| ---------------- | --------- | ---------- | ----------------------- |
| `acid` (default) | `#c8ec2c` | `#0c0c0e`  | `#566b00` / `#c8ec2c`   |
| `signal`         | `#ff5a1f` | `#0c0c0e`  | `#b83a0a` / `#ff5a1f`   |
| `cobalt`         | `#1a3cff` | `#ffffff`  | `#1a3cff` / `#7d93ff`   |

- `--amo-accent`: fills and blocks.
- `--amo-on-accent`: anything on top of that fill.
- `--amo-accent-text`: the accent as small text on paper. Raw acid on white is
  1.4:1, so it never carries small text.
- `--amo-focus`: the focus ring.

### Neutral
- **Paper** (`paper`, `paper-2`, `paper-3`): page, then header bars and hovers,
  then the deepest step. Surfaces step by tone, not by shadow.
- **Ink** (`ink`, `ink-2`, `ink-3`): headlines and controls, running text, then
  labels and hints. On `paper-3`, `ink-3` is only for large text or UI parts.
- **Line** (`line`, `line-strong`): hairlines inside a surface; full-ink strokes
  around controls, panels and floating layers.

### Status
- **Fault**, **Warn** and **OK** report state and nothing else. They always come with a
  word or a glyph. On a solid status fill, text is
  `--amo-on-status`: white on the dark-theme fault red is only 2.8:1.

### Data
Charts have their own eight-color order (`--amo-chart-1…8`) and a blue heat ramp
(`--amo-heat-1…5`), both in `chart-colors.css`. A single series is drawn in ink, and the
accent marks the one thing to look at. A heatmap or a ranked bar can step down the
accent instead (`ramp="accent"`): mixes of `--amo-accent-text` with the surface. An
earlier period is a dashed line. Lines are straight with an even wash by default;
`curve="smooth"` and `area="gradient"` are there for dense daily data, and only in charts. Two scales need a label each. Some light-mode series colors sit under
3:1 on white, so every chart also has a legend or labels and a data table. Text
never wears a series color.

### Named Rules
**The One Accent Rule.** One accent per view. A second accent belongs only to a
self-contained subtree, such as an index row with its own color.
**The Fill-Not-Tint Rule.** The accent is solid: a block, a bar, a highlighted
word. No pale washes, no accent gradients. The one exception is the selected
table row, mixed at 18% so the data stays readable.
**The One Theme Rule.** Every theme color is a `light-dark()` pair. Flip a
subtree with `<Theme inverse>` or `data-theme`; never write a second dark rule.
**Contrast floor.** 4.5:1 for text, 3:1 for large text and UI parts, in both
themes and all accents. `npm run contrast` enforces it for the tokens.

## Typography

**Loud voice:** Archivo, variable width and weight
**Quiet voice:** JetBrains Mono
**Running text:** Archivo at normal width

**Character:** the pairing is the identity. Archivo at 800–900, slightly
condensed and tightly set, does the shouting. JetBrains Mono, small, uppercase
and tracked, does the annotating. Neither does the other's job.

### Hierarchy
- **Display** (900, 58–182px, uppercase): one per page, on posters and heroes.
- **H1 / section title** (900, 46–124px): opens a numbered section.
- **H2** (900, 36–72px) and **H3** (800, 26–40px): blocks inside a section.
- **H4** (800, 20–26px): the smallest heading.
- **Tool title** (700, 22–28px): `PageHeader` in app screens. A quiet heading,
  not a poster. `variant="display"` (36–76px over a skewed accent bar) is for the one
  page that opens an app.
- **Section title** (800, 18–22px): blocks on a dashboard, after three slanted bars.
- **Lead** (17–20px) and **body** (16px): `ink-2`, at most 62ch wide.
- **Small** (14px): tables, card text, dense tool screens.
- **Label** (mono, 12px) and **micro** (mono, 11px): uppercase metadata, field
  labels, panel headers, table headers, axis ticks.

### Named Rules
**The Two Voices Rule.** If it names, numbers or measures something, it is mono.
If it makes a statement, it is Archivo.
**The No-Middle Rule.** Make the headline bigger or the metadata smaller. Several
similar sizes side by side flatten the page.
**The Short Caps Rule.** Uppercase is for headlines, buttons and labels. Never
set a sentence someone has to read in caps.
**The Highlight Rule.** Emphasis in a headline is one word in `Hl`; in running
text it is a `Mark`. One per headline. `Hl variant="slab"` puts the word on a skewed
accent block: for tool screens, or where the outlined letters get too small.

Numbers in tables, stats and charts use tabular figures. Arabic-script text
(by `lang`) drops tracking and gets taller line heights automatically.

## Layout

A 12-column grid inside a 1440px container, with a fluid 16–40px gutter. The
composition is asymmetric: a narrow meta rail at the start, content after it.
Sections are numbered ("01 / COLOR"), open with a giant title and a short lede,
and sit 96px from their edges with a hairline between them. On posters, type and
accent blocks may bleed off the edge.

Spacing uses the 4px-based scale in the tokens. Inside a component, 4–16px;
between blocks, 16–32px; between sections, 64px and up.

App screens use `AppShell`: a 248px sidebar that folds to a 60px rail, a 56px
sticky header, and one content column. The folded rail should not scroll: pin the
five to eight links people use most, and leave the rest to its "More" menu.

**Responsive:** 760px is the main breakpoint, where grids collapse to one column,
the meta rail moves on top and the top bar folds into a menu. The app sidebar
becomes a drawer below 900px. Wide things (tables, tabs, code) scroll inside
their own frame; the page itself never scrolls sideways.

**Density:** tool screens can set `data-density="compact"`: 36px controls, 14px
body, tighter cards and cells. Posters stay comfortable. Touch targets never go
under 44px in compact.

**Both directions:** layouts mirror under `dir="rtl"`. Code, terminals, one-time
codes and chart plots stay left to right.

## Elevation & Depth

Flat by default. Depth is a solid offset copy of the shape, with no blur.

- **Lift** (3px): buttons and link cards on hover. The element moves up and back
  by 3px and lands on its shadow; pressing it drops it flat.
- **Hard** (`3px 3px 0 ink`): popovers, menus, toasts, chart tips.
- **Hard large** (`6px 6px 0 ink`): dialogs and the command palette.
- **Backdrop:** a dark scrim with fine diagonal hatching.

The shadow is drawn in ink, so in dark mode it is light. Ink buttons and tooltips
cast an accent shadow instead.

### Named Rules
**The Misprint Rule.** A shadow is a second impression of the shape. If it has
blur, it is wrong.
**The Earned Lift Rule.** Only things you can press lift. Static cards and panels
stay flat. A skin may trade the lift for swapped colors or no hover at all.

Two small exceptions exist and shouldn't spread: the sticky app header has a 6px
backdrop blur so content can pass under it, and scroll areas fade at their edges.

## Shapes

**Radius is 0**, for everything from dialogs to badges. The only curves are
circles and quarter-circles with a job: radio buttons, round icon buttons, round
avatars, progress dots, gauges, donut charts, a line chart's `curve="smooth"` and the brand's `QuarterMark`. There
is no "slightly rounded".

**Strokes:** 1px for structure, 2px for buttons and floating layers, 3px for
rare heavy accents.

**Patterns** are the texture of the system: checker, 45° stripes, hatch, dots,
grid paper, contour lines, barcodes. They fill whole blocks snapped to the grid
and are always hidden from screen readers. Hatching also carries meaning:
**disabled**.

**Brackets** frame tool surfaces: a hairline box with four ink corners just off it.
Bracket the outer frame only, never a box inside another. **Ground** is one faint
pattern behind a whole page, at 10% ink, covered by opaque panels.

**The Slant** belongs to small accents: the slab, the hatch mark, the title bar.
The text on them stays upright, and frames and controls never lean.

## Motion

Mechanical and short: 90ms for hovers, 140ms for anything that appears, 240ms for
sheets. Popovers, dialogs, the palette and toasts share one entrance: a fade with
a few pixels of travel on one sharp curve. Nothing bounces, springs or drifts.
Everything respects `prefers-reduced-motion`.

**The Steps Are for Machines Rule.** Stepped timing belongs to status: blinking
cursors, spinners, progress, skeletons. Never use it to open a surface the user
is waiting for. It reads as dropped frames.

## Components

Square, framed and explicit. A control looks like a control before you touch it.

### Buttons
- 48px tall (28px `xs`, 36px `sm`, 60px `lg`), 2px border, bold 13px mono caps.
- **Default** is outlined. **Accent** is the main action, at most one per view.
  **Ink** is a strong alternative. **Ghost** shows its border on hover.
  **Danger** is fault-colored.
- Hover lifts, press drops. Disabled is hatched and still. Busy adds a blinking
  block cursor.

### Forms
- 48px fields (36px `sm`) with a 1px ink border, square, on paper.
- Mono label above, hint or error below; errors start with ✕.
- Checked states fill with the accent. Switches and sliders are square too.
- Hover thickens the border; it doesn't change its color.

### Focus
One style everywhere: a 2px ring in `--amo-focus`, 2px off the edge. Inset it
only where the ring would be clipped. In menus and listboxes the active row is
filled with the accent instead.

### Cards, panels and stats
- **Card:** hairline frame, condensed title, optional mono footer. Lifts only
  when it is a link.
- **SpecCard:** the signature. Huge product code, key/value specs, barcode.
- **Panel:** ink frame with a 36px mono header bar.
- **Stat:** mono label, then a 36–60px tabular number (26–36px in compact), then a delta
  with ▲ or ▼. While loading, hatched blocks hold every line at its final height.
- **Terminal:** always dark, accent prompt and cursor.

### Navigation
- Current items are marked in ink: an underline in the top bar, a filled row in
  the sidebar, a filled cell in pagination. The accent only supports it.
- The command palette opens on Ctrl/⌘+K and starts with a `>` prompt.

### Tables
- Ink frame, hairline rows, sticky mono header, tabular numbers, hover on
  `paper-2`. Align comparable numbers to the end.
- Striping is an option, not the default.
- A 12px ink shade marks the side where columns are out of view. On phones a data table
  can turn its rows into cards.

### Feedback
- States read like a system log: INITIALIZING, STABLE, FAULT.
- Alerts and toasts carry a solid 6px bar in their tone, on plain paper. Busy ones have
  a striped bar.
- A toast may leave out its state label. Its title then says how it went.
- Skeletons and indeterminate progress march in steps; spinners are four blinking
  squares.

### Conversation
- The user's turns are bubbles aligned to the end. Answers are plain text at full
  width, with no bubble.

## Voice

Metadata borrows the language of equipment: `ENTRY 054`, `SEC. 04 / TOPOLOGY`,
`BUILD 0.1.0 // STABLE`, `> STATUS:`. Keep it to decoration and labels. Anything
a person has to act on, such as errors, hints and button text, is written
plainly: say what happened and what to do next.

Product codes and coordinates in demos are invented. Don't use real brands.

## Do's and Don'ts

### Do:
- **Do** use tokens for color, type, space, strokes and motion.
- **Do** put the accent on one solid thing, and let ink do the rest.
- **Do** pair one very large element with very small metadata.
- **Do** leave paper empty. White space is what makes the type loud.
- **Do** check light, dark, all three accents and RTL before calling it done.
- **Do** use the tool volume for dashboards: small titles, dense rows, no
  ornament competing with data.

### Don't:
- **Don't** round corners, blur shadows or fade fills.
- **Don't** use raw `--amo-accent` for small text on paper; use
  `--amo-accent-text`.
- **Don't** hardcode `#fff` on a fill whose color changes with the theme.
- **Don't** signal state by color alone.
- **Don't** write a new hover, focus or shadow style for one component.
- **Don't** use emoji as icons. Use mono glyphs (→ ↗ ✕ ✱) or single-weight line
  SVGs.
- **Don't** scatter patterns as filler. One or two blocks per view.
