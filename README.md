# AMO/UI

A technical-editorial **React UI library**. Huge type. Tiny metadata. One loud accent.
It's written in TypeScript with zero runtime dependencies (React is a peer). It supports light and dark and ships three accents.

> Status: **0.7.0**. Until 1.0, a minor version may change props or class names; the [changelog](CHANGELOG.md) says which.

## Install & use

```sh
# peer: react >= 19
npm i https://github.com/Amoralchik/amo-ui/releases/download/v0.7.0/amo-ui-0.7.0.tgz
```

It isn't on the npm registry yet, so install the file attached to the [release](https://github.com/Amoralchik/amo-ui/releases).

```tsx
import "amo-ui/styles.css";
import "amo-ui/fonts.css"; // optional: Archivo + JetBrains Mono from Google Fonts
import { Button, Field, Input, Theme } from "amo-ui";

export function Example() {
  return (
    <Theme accent="signal">
      <Field label="Call sign" hint="3–12 characters">
        <Input placeholder="TRS-933" />
      </Field>
      <Button variant="accent" arrow>Deploy</Button>
    </Theme>
  );
}
```

The CSS works on its own too. Every component is a thin typed wrapper over `amo-*` classes, so plain HTML can use `amo-ui/styles.css` directly.

### Adding it to an existing app

| File | Contains |
|---|---|
| `amo-ui/styles.css` | Everything, including a reset and styles for bare `h1`–`h4`, `a`, `code`… Use it when AMO/UI owns the page. |
| `amo-ui/core.css` | Tokens and components only. Your own elements keep their look. |
| `amo-ui/skins/*.css` | Optional looks, loaded after one of the two above. See [Skins](#skins). |
| `amo-ui/tailwind.css` | The tokens as Tailwind 4 utilities: `bg-paper`, `text-ink`, `border-line`, `bg-amo-accent`. |

The [setup guides](docs/guides/README.md) go step by step from an empty project: [Vite and Tailwind 4](docs/guides/vite-tailwind.md), [Next.js](docs/guides/nextjs.md), [plain HTML](docs/guides/plain-html.md), [your own colors or a `.dark` class](docs/guides/own-tokens.md), [React 18](docs/guides/react-18.md), [self-hosted fonts](docs/guides/fonts.md) and [asking before unsaved changes are lost](docs/guides/unsaved-changes.md).

`styles.css` and `core.css` put every rule in a cascade layer named `amo`, so your unlayered CSS always wins, whatever its specificity. If your own CSS uses layers, say where `amo` goes **before** importing anything. With Tailwind 4:

```css
@layer theme, base, amo, components, utilities;
@import "tailwindcss";
@import "amo-ui/core.css";
@import "amo-ui/tailwind.css";
```

Now `className="px-2"` on a component wins over its own padding, and Tailwind's reset doesn't touch it. Without that first line the order depends on which file loads first.

- An **unlayered** reset such as `* { margin: 0; padding: 0 }` also beats the components. Put it in a layer before `amo`: `@layer reset, amo;`.
- `core.css` doesn't set a page font. Text inside components that has no font of its own uses yours; for the AMO look, add `body { font-family: var(--amo-font-body) }`.
- The page follows the OS light or dark setting. For a fixed scheme, set `data-theme` or `color-scheme` on `<html>`.

**Set the browsers your build targets**, with or without Tailwind:

```ts
// Vite: vite.config.ts
build: { cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5", "ios17.5"] }
```

```json
// Next.js: package.json
"browserslist": ["chrome >= 123", "edge >= 123", "firefox >= 120", "safari >= 17.5", "ios_saf >= 17.5"]
```

By default both rewrite `light-dark()` for older browsers in a way that only works for the whole page. `<Theme inverse>`, `<Theme theme="dark">` and terminals then keep the page's colors. With Vite it happens only in production builds, not in `vite dev`. The versions above are the first with `light-dark()`, and the oldest the library supports.

### Static sites

The components render on the server (`renderToStaticMarkup` works). If you ship no React to the browser, load the small vanilla script so the parts that need JavaScript still work (today: the TopBar menu):

```js
import { enhance } from "amo-ui/enhance"; // no dependencies, ~2 KB
enhance();
```

### Testing your app

jsdom can't open a `<dialog>` or a popover, so a test that opens a `Dialog`, `Sheet`, menu or `CommandPalette` fails there. Load the stand-ins once, and they open, close on Esc and return focus like in a browser:

```ts
// vitest.config.ts
test: { environment: "jsdom", setupFiles: ["amo-ui/test-setup"] }
```

It also adds `ResizeObserver` and scrolling methods, and leaves alone anything your environment already has.

## Theming

| API | Effect |
|---|---|
| *(nothing)* | Follows the OS light/dark setting |
| `<ThemeProvider>` + `useTheme()` | Remembers the theme and accent of the whole app: see [Theme state](#theme-state) |
| `useRootTheme(theme, accent)` | Without storage: sets `data-theme` / `data-accent` on `<html>` for the whole app |
| `<Theme theme="dark">` | Forces a scheme on a subtree |
| `<Theme inverse>` | A dark panel inside a light page |
| `<Theme accent="acid" \| "signal" \| "cobalt">` | Swaps the accent for a subtree |
| `<Theme skin="workspace">` / `data-amo-skin` | Changes the look of a subtree, or of the whole app on `<html>` |
| `<Theme hover="lift" \| "invert" \| "none">` / `data-amo-hover` | What buttons and link cards do on hover |
| `<Theme density="compact">` / `data-density` | Smaller controls, tables and text, for dashboards |
| `<Theme accent="#ff2f8e">` / `accentStyle("#ff2f8e")` | Any hex color; text and focus shades are derived to pass AA |

Every theme color is a `light-dark()` pair, so scopes nest without duplicate rules.

Accent tokens:

| Token | Use |
|---|---|
| `--amo-accent` | Fills and blocks |
| `--amo-on-accent` | Text on an accent fill |
| `--amo-accent-text` | Accent used as text on paper (AA-safe in each theme) |
| `--amo-focus` | Focus ring |

### Theme state

`ThemeProvider` saves the theme and accent, applies them to `<html>`, keeps `<meta name="theme-color">` and other tabs in step, and cross-fades the change. `themeScript()` paints the saved choice before anything renders. Give both the same options:

```tsx
// theme.ts
import type { ThemeOptions } from "amo-ui";

export const themeOptions: ThemeOptions = {
  storageKey: "app-theme",
  accents: { lime: "#c4ff00", blue: "#1463ff" },
  defaultAccent: "lime",
};

// the app
<ThemeProvider {...themeOptions}><App /></ThemeProvider>

// anywhere inside
const { theme, setTheme, accent, setAccent, accents, customAccent, setCustomAccent } = useTheme();
```

The script goes in `<head>`, anywhere after `<meta charset>`. With Next.js or any server or prerender step:

```tsx
import { themeScript } from "amo-ui/theme-script";

<html lang="en" suppressHydrationWarning>
  <head><script dangerouslySetInnerHTML={{ __html: themeScript(themeOptions) }} /></head>
```

With a static `index.html` and Vite, let `vite.config.ts` write it in:

```ts
import { themeScript } from "amo-ui/theme-script";

plugins: [react(), {
  name: "theme-script",
  transformIndexHtml: () => [{ tag: "script", children: themeScript(themeOptions), injectTo: "head" }],
}]
```

- **Content-Security-Policy:** `await themeScriptHash(themeOptions)` gives the value for `script-src`. It changes only with the options or the library version. `AppShell` and `Sidebar` add a small script of their own on server-rendered pages: give `AppShell` a `nonce`, or add `await shellScriptHash()`.
- **Custom colors:** `setCustomAccent("#ff2f8e")` uses and remembers any hex color, and `setAccent("custom")` goes back to it after a preset. Anything but a hex color throws.
- **Old storage keys:** `migrate={(stored) => ({ theme: …, accent: …, customAccent: … })}` runs once, when nothing is saved yet. The script can't run it, so that one visit may flash.
- Server rendering uses the defaults, and `useTheme()` has the saved choice right after hydration.

### Skins

The library owns structure, behavior and accessibility; the look is a short list of tokens your app may set. Two skins ship: `editorial`, the default, and `workspace`, for dashboards (tinted page, white surfaces, 1px borders, no lift).

```tsx
import "amo-ui/styles.css";
import "amo-ui/skins/workspace.css"; // then <html data-amo-skin="workspace">
```

To make your own, copy [`workspace.css`](src/styles/skins/workspace.css) and change the values, or set single tokens in your CSS:

```css
:root { --amo-control-border: 1px; --amo-heading-style: italic; }
```

[`contract.json`](tokens/contract.json) lists every token a skin may set, and the Skins page of the docs explains them. Those names stay stable. Any other `--amo-*` token is private and may change in a minor version. Corners stay square in every skin.

### Accents on your own surfaces

Custom accents are checked against the library's own backgrounds. If your app or skin uses others, pass them, and text reaches 4.5:1 and the focus ring 3:1 on each:

```tsx
<body style={accentStyle("#7d97ff", {}, { light: ["#f6f6f4", "#ffffff"], dark: ["#0a0a0b", "#101113"] })}>
```

`accentTokens()` takes the same third argument. In a clone of this repository, `npm run contrast -- --light "#f6f6f4,#ffffff" --dark "#0a0a0b,#101113"` checks the built-in text colors and accents on them too.

### Density

`data-density="compact"` on `<html>` or any subtree makes controls, tables, menus, cards and body text smaller together, so you don't pass `size` everywhere. It works with every skin.

| | `xs` (buttons) | `sm` | `md` | `lg` | Body |
|---|---|---|---|---|---|
| `comfortable` (default) | 28px | 36px | 48px | 60px | 16px |
| `compact` | 24px | 32px | 36px | 40px | 14px |

On touch screens, compact controls are at least 44px tall and fields keep 16px text, so iOS doesn't zoom in. The attribute never changes the root font size, so your `rem` values stay put; with `core.css`, set your own body size.

## Right to left

Set `dir="rtl"` on `<html>` or any subtree and every component mirrors, arrow keys included. Set `lang` too: Arabic-script text drops letter tracking and gets taller headings. `side` and `position` props take `start` / `end`; `left` / `right` never flip. Add the `amo-mirror` class to your own arrow icons.

## Languages and links

Without any setup the components speak English and render plain `<a>` links. `AmoProvider` changes both for the whole app:

```tsx
import { AmoProvider, type RenderLink } from "amo-ui";
import { uk } from "amo-ui/locales/uk"; // or ru from "amo-ui/locales/ru"
import { Link } from "react-router";

const renderLink: RenderLink = ({ href, ...rest }) => <Link to={href} {...rest} />;

<AmoProvider locale="uk" labels={uk} renderLink={renderLink}>
  <App />
</AmoProvider>
```

- **`labels`** holds every word the components show or read to screen readers, grouped by component. A set can be partial. Strings with numbers are functions, so each language handles its own plurals: `rows: (n, format) => …`. The type is `AmoLabels`, and `en` is the default set.
- **`locale`** formats numbers and dates, and sorts table text. Set `lang` on `<html>` yourself.
- **`renderLink`** is used by every component that takes an `href`. Links to other sites, new tabs, downloads, `mailto:` and `#anchors` stay plain `<a>`.
- A prop on a component wins over the provider, and an inner provider changes only what it sets.
- `useAmo()` gives your own components the same `locale`, `labels`, `renderLink` and a `formatNumber()`.

Create `labels` and `renderLink` outside your component, or every render updates the whole app. In Next.js, put the provider in a file with `"use client"`: functions can't be passed from server components.

## Components

Run the docs with `npm run dev`: every component has a page with an example, its code, what goes inside what, and every prop. **Copy prompt** on a page gives all of that to an AI agent. `npm run build:docs` also writes each page as Markdown, and an `llms.txt`.

| Group | Components |
|---|---|
| **Layout** | `Container` `Grid` `GridSpan` `AutoGrid` `Stack` `Cluster` `Split` `RailLayout` `Section` `SectionHead` `SectionTitle` `Surface` `VerticalText` `Theme` `ThemeProvider` + `useTheme()` `AccentPicker` `AmoProvider` + `useAmo()` |
| **Type** | `Text` (display → micro) `Heading` `Hl` `Mark` |
| **Patterns** | `Checker` `Stripes` `Hatch` `Dots` `GridPaper` `QuarterMark` `Block` `Ground` |
| **Primitives** | `Button` `IconButton` `ButtonGroup` `Link` `Tag` `Chip` `Dot` `Status` `Meta` `KeyValue` `Kbd` `Divider` `Steps` |
| **Forms** | `Form` `Field` `Fieldset` `Input` `InputGroup` `InputAddon` `Textarea` `Select` `Checkbox` `Radio` `Switch` `Range` `Segmented` `ColorPicker` `ColorEditor` `Swatch` `SaveBar` `UnsavedChanges` + `useDirtySection()` `useDraft()` `useUnsavedGuard()` |
| **Containers** | `Card` `SpecCard` `Panel` `Stat` `Terminal` `TerminalComment` `TerminalGlyph` `CodeBlock` `Barcode` |
| **Navigation** | `TopBar` `Tabs` `Breadcrumb` `Pagination` `CommandPalette` + `useCommandPalette()` `useRecentCommands()` `SiteFooter` |
| **Overlays** | `Popover` `HoverCard` `DropdownMenu` `ContextMenu` `SelectMenu` `Combobox` `SearchList` `Sheet` `Drawer` `AlertDialog` + `place()` |
| **Display** | `Accordion` `Collapsible` `Avatar` `AvatarGroup` `Badge` `Skeleton` `Empty` `DataState` `Item` `ItemGroup` `AspectRatio` `ScrollArea` `Toggle` `ToggleGroup` |
| **Shell** | `AppShell` `Sidebar` `SidebarTrigger` `useSidebar` `useChords` `PageHeader` `ResizableGroup` `ResizablePanel` `NavigationMenu` `Menubar` |
| **Data table** | `DataTable` (search, filters, columns menu, selection, paging, CSV, cards on phones, server mode) `toCSV` `readTableParams` `writeTableParams` |
| **Carousel** | `Carousel` (native scroll-snap, optional autoplay) |
| **Conversation** | `Message` `Bubble` `MessageText` (safe markdown subset) `MessageScroller` `Suggestions` `Trace` `Attachment` `Composer` `Questionnaire` |
| **Dates** | `Calendar` `DatePicker` `RangePicker` `InputOTP` and date helpers (`toISODate`, `formatRange`, …) |
| **Charts** | `LineChart` `BarChart` `ComboChart` `Histogram` `BarList` `Sparkline` `DonutChart` `SegmentedBar` `Heatmap` `ChartLegend` (plain SVG/HTML, no chart library) |
| **Feedback** | `Alert` `Progress` `Spinner` `SpinnerText` `Tooltip` `Truncate` `Dialog` `ToastProvider` + `toast()` `useToast()` |
| **Data & ornament** | `Table` `ArcGauge` `Marquee` `Topo` `CircleIcon` `CornerMeta` `IndexList` `IndexRow` |

Every link can render through your router: see [Languages and links](#languages-and-links).

`Field` wires its label, hint and error to the control inside it: `id`, `aria-describedby` and `aria-invalid` are set for you.

## Develop

```sh
npm run dev        # docs site on :5318 (Vite, imports the library source)
npm run typecheck  # tsc over src, docs and tests
npm run contrast   # WCAG check for every skin × theme × accent (exits 1 on failure)
npm test           # component tests; server-renders, hydrates and axe-checks every docs example
npm run test:visual # Poster screenshots and on-screen contrast, in Docker
npm run build      # dist/: index.js and one .js per module, .d.ts, styles.css, core.css, fonts.css
```

To change a token, edit `tokens/tokens.json`. `src/styles/tokens.css` and `skins/editorial.css` are generated from it.

```
tokens/tokens.json      single source of truth
tokens/contract.json    the tokens a skin may set
src/styles/             tokens (generated), reset, base, type, layout, patterns, components/*.css;
                        index.css sets their order and cascade layers
src/components/         React components (.tsx)
src/index.ts            public API
docs/                   docs site: a page per component, from docs/src/components, docs/src/examples and src;
                        #/poster is a kitchen-sink page that doubles as a visual regression check
scripts/                css build, contrast check
```

## Rules of the system

- Radius is **0**. The only curves are quarter-circles and arcs.
- Elevation is a **hard offset shadow**, never blur.
- **One accent per view.** It's a fill, never a tint.
- Headlines use Archivo 800–900, slightly condensed, with tight leading. Metadata uses JetBrains Mono at 11–12px, uppercase.
- Patterns are decorative and render `aria-hidden`.

MIT © Vitalii Piven — [amochi.dev](https://amochi.dev)
