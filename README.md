# AMO/UI

A technical-editorial **React UI library**. Huge type. Tiny metadata. One loud accent.
It's written in TypeScript with zero runtime dependencies (React is a peer). It supports light and dark and ships three accents.

> Status: **0.1.0**, the first release. Until 1.0, a minor version may change props or class names; the [changelog](CHANGELOG.md) says which.

## Install & use

```sh
# peer: react >= 19
npm i https://github.com/Amoralchik/amo-ui/releases/download/v0.1.0/amo-ui-0.1.0.tgz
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

Both put every rule in a cascade layer named `amo`, so your unlayered CSS always wins, whatever its specificity. If your own CSS uses layers, say where `amo` goes **before** importing anything. With Tailwind 4:

```css
@layer theme, base, amo, components, utilities;
@import "tailwindcss";
@import "amo-ui/core.css";
```

Now `className="px-2"` on a component wins over its own padding, and Tailwind's reset doesn't touch it. Without that first line the order depends on which file loads first.

- An **unlayered** reset such as `* { margin: 0; padding: 0 }` also beats the components. Put it in a layer before `amo`: `@layer reset, amo;`.
- `core.css` doesn't set a page font. Text inside components that has no font of its own uses yours; for the AMO look, add `body { font-family: var(--amo-font-body) }`.
- The page follows the OS light or dark setting. For a fixed scheme, set `data-theme` or `color-scheme` on `<html>`.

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
| `useRootTheme(theme, accent)` | Sets `data-theme` / `data-accent` on `<html>` for the whole app |
| `<Theme theme="dark">` | Forces a scheme on a subtree |
| `<Theme inverse>` | A dark panel inside a light page |
| `<Theme accent="acid" \| "signal" \| "cobalt">` | Swaps the accent for a subtree |
| `<Theme accent="#ff2f8e">` / `accentStyle("#ff2f8e")` | Any hex color; text and focus shades are derived to pass AA |

Every theme color is a `light-dark()` pair, so scopes nest without duplicate rules.

Accent tokens:

| Token | Use |
|---|---|
| `--amo-accent` | Fills and blocks |
| `--amo-on-accent` | Text on an accent fill |
| `--amo-accent-text` | Accent used as text on paper (AA-safe in each theme) |
| `--amo-focus` | Focus ring |

## Right to left

Set `dir="rtl"` on `<html>` or any subtree and every component mirrors, arrow keys included. Set `lang` too: Arabic-script text drops letter tracking and gets taller headings. `side` and `position` props take `start` / `end`; `left` / `right` never flip. Add the `amo-mirror` class to your own arrow icons.

## Components

| Group | Components |
|---|---|
| **Layout** | `Container` `Grid` `GridSpan` `AutoGrid` `Stack` `Cluster` `Split` `RailLayout` `Section` `SectionHead` `Surface` `VerticalText` `Theme` |
| **Type** | `Text` (display → micro) `Heading` `Hl` `Mark` |
| **Patterns** | `Checker` `Stripes` `Hatch` `Dots` `GridPaper` `QuarterMark` `Block` |
| **Primitives** | `Button` `IconButton` `ButtonGroup` `Link` `Tag` `Dot` `Status` `Meta` `KeyValue` `Kbd` `Divider` `Steps` |
| **Forms** | `Field` `Fieldset` `Input` `InputGroup` `InputAddon` `Textarea` `Select` `Checkbox` `Radio` `Switch` `Range` `Segmented` |
| **Containers** | `Card` `SpecCard` `Panel` `Stat` `Terminal` `TerminalComment` `TerminalGlyph` `CodeBlock` `Barcode` |
| **Navigation** | `TopBar` `Tabs` `Breadcrumb` `Pagination` `CommandPalette` + `useCommandPalette()` `SiteFooter` |
| **Overlays** | `Popover` `HoverCard` `DropdownMenu` `ContextMenu` `SelectMenu` `Combobox` `Sheet` `Drawer` `AlertDialog` + `place()` |
| **Display** | `Accordion` `Collapsible` `Avatar` `AvatarGroup` `Badge` `Skeleton` `Empty` `Item` `ItemGroup` `AspectRatio` `ScrollArea` `Toggle` `ToggleGroup` |
| **Shell** | `AppShell` `Sidebar` `SidebarTrigger` `useSidebar` `PageHeader` `ResizableGroup` `ResizablePanel` `NavigationMenu` `Menubar` |
| **Data table** | `DataTable` (search, filters, columns menu, selection, paging, CSV, server mode) `toCSV` |
| **Carousel** | `Carousel` (native scroll-snap, optional autoplay) |
| **Conversation** | `Message` `Bubble` `MessageText` (safe markdown subset) `MessageScroller` `Suggestions` `Trace` `Attachment` `Composer` `Questionnaire` |
| **Dates** | `Calendar` `DatePicker` `RangePicker` `InputOTP` and date helpers (`toISODate`, `formatRange`, …) |
| **Charts** | `LineChart` `BarChart` `Histogram` `BarList` `Sparkline` `DonutChart` `SegmentedBar` `Heatmap` `ChartLegend` (plain SVG/HTML, no chart library) |
| **Feedback** | `Alert` `Progress` `Spinner` `SpinnerText` `Tooltip` `Dialog` `ToastProvider` + `useToast()` |
| **Data & ornament** | `Table` `ArcGauge` `Marquee` `Topo` `CircleIcon` `CornerMeta` `IndexList` `IndexRow` |

Links in `TopBar`, `Breadcrumb` and `Pagination` render through an optional `renderLink`, so they work with any router.

`Field` wires its label, hint and error to the control inside it: `id`, `aria-describedby` and `aria-invalid` are set for you.

## Develop

```sh
npm run dev        # docs site on :5318 (Vite, imports the library source)
npm run typecheck  # tsc over src, docs and tests
npm run contrast   # WCAG check for every theme × accent pair (exits 1 on failure)
npm test           # component tests; server-renders, hydrates and axe-checks every docs example
npm run test:visual # Poster screenshots and on-screen contrast, in Docker
npm run build      # dist/: index.js, .d.ts, styles.css, core.css, fonts.css
```

To change a token, edit `tokens/tokens.json`. `src/styles/tokens.css` is generated from it.

```
tokens/tokens.json      single source of truth
src/styles/             tokens (generated), reset, base, type, layout, patterns, components/*.css;
                        index.css sets their order and cascade layers
src/components/         React components (.tsx)
src/index.ts            public API
docs/                   docs site; every demo in docs/src/examples is rendered and shown as source;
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
