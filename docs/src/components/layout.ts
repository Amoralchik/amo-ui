import type { ComponentGroup } from "./types";

export const theming: ComponentGroup = {
  title: "Theming",
  components: [
    {
      slug: "theme",
      name: "Theme",
      lede: "Changes the theme, accent, skin or density of everything inside it. Scopes nest, and nothing inside needs to know.",
      example: { demo: "theme/ThemeScopes", layout: "block" },
      usage: `import { Button, Surface, Theme } from "amo-ui";

<Theme inverse accent="signal">
  <Surface>
    <Button variant="accent">Deploy</Button>
  </Surface>
</Theme>`,
      parts: `Theme — sets tokens, draws nothing
  Surface — paints the background of the new theme
    your content`,
      notes: [
        "`accent` takes `acid`, `signal`, `cobalt` or any hex color. Text and focus colors for it are worked out so that they pass WCAG AA.",
        "`skin` sets tokens only. Put a [Surface](#/components/surface) inside to paint the background.",
        "For the whole app, use [ThemeProvider](#/components/theme-provider), or set `data-theme`, `data-accent`, `data-amo-skin` and `data-density` on `<html>`.",
      ],
      api: ["Theme", "accentStyle", "useRootTheme"],
    },
    {
      slug: "theme-provider",
      name: "ThemeProvider",
      lede: "Remembers the user's theme and accent and applies them to the page. Put it around the app once.",
      example: { demo: "theme/ThemePicker" },
      usage: `import { ThemeProvider, useTheme } from "amo-ui";

<ThemeProvider storageKey="my-app-theme" defaultAccent="cobalt">
  <App />
</ThemeProvider>

// anywhere inside
const { theme, setTheme, setAccent } = useTheme();`,
      parts: `ThemeProvider — once, around the app
  your app
    useTheme() — reads and changes the choice`,
      notes: [
        "Add `themeScript()` from `amo-ui/theme-script` to `<head>`, with the same options. It paints the saved choice before the first render, so a reload doesn't flash.",
        "It keeps other tabs and `<meta name=\"theme-color\">` in step. Blocked storage never throws.",
      ],
      api: ["ThemeProvider", "useTheme", "ThemeControls", "ThemeState"],
    },
    {
      slug: "accent-picker",
      name: "AccentPicker",
      lede: "The accents of the ThemeProvider as swatches, and one more for any color the user likes.",
      example: { demo: "theme/AccentPickerDemo" },
      usage: `import { AccentPicker } from "amo-ui";

<AccentPicker names={{ acid: "Acid green", signal: "Signal orange", cobalt: "Cobalt blue" }} />`,
      parts: `ThemeProvider
  AccentPicker`,
      notes: ["Needs a [ThemeProvider](#/components/theme-provider) above it. For a picker of your own design, `useTheme()` gives `accents` and `accentVars()`."],
      api: ["AccentPicker"],
    },
    {
      slug: "amo-provider",
      name: "AmoProvider",
      lede: "Sets the language, the number formats and your router's link for every component. Optional: without it you get English and plain links.",
      example: { demo: "language/Languages", layout: "block" },
      usage: `import { AmoProvider } from "amo-ui";
import { uk } from "amo-ui/locales/uk";
import { Link } from "react-router";

<AmoProvider locale="uk" labels={uk} renderLink={({ href, ...rest }) => <Link to={href} {...rest} />}>
  <App />
</AmoProvider>`,
      parts: `AmoProvider — once, around the app
  ThemeProvider
    ToastProvider
      your app`,
      notes: [
        "Ukrainian and Russian ship as `amo-ui/locales/uk` and `amo-ui/locales/ru`. A set of your own can be partial; the rest stays English.",
        "A prop on a component wins over the provider. An inner provider changes only what it sets.",
        "Links to other sites, new tabs, downloads, `mailto:` and `#anchors` stay plain links.",
      ],
      api: ["AmoProvider", "useAmo"],
    },
  ],
};

export const layout: ComponentGroup = {
  title: "Layout",
  components: [
    {
      slug: "app-shell",
      name: "AppShell",
      lede: "The frame of a dashboard: a sidebar that folds to an icon rail and becomes a drawer on phones, a sticky header and the page.",
      example: { demo: "shell/ShellDemo", layout: "block" },
      usage: `import { AppShell, Sidebar, SidebarTrigger } from "amo-ui";

<AppShell
  sidebar={<Sidebar groups={groups} currentHref={pathname} />}
  header={<SidebarTrigger />}
>
  {children}
</AppShell>`,
      parts: `AppShell
  sidebar
    Sidebar
  header
    SidebarTrigger — folds the sidebar, or opens the drawer
    Breadcrumb, buttons…
  children
    PageHeader
    the page`,
      notes: [
        "Fold it with the trigger or Ctrl+B (⌘B). The choice is remembered. The shortcut rests while the user types.",
        "Below 900px the sidebar is a drawer, and closes when a link is followed.",
        "Set `--shell-side`, `--shell-rail` and `--shell-h` on the shell or around it: 248px, 60px and 100dvh.",
        "A strict Content-Security-Policy needs `nonce`, or `shellScriptHash()` from `amo-ui/theme-script`.",
      ],
      api: ["AppShell", "SidebarTrigger", "useSidebar", "SidebarState"],
    },
    {
      slug: "sidebar",
      name: "Sidebar",
      lede: "Groups of links for the side of an app, with one level of sub-links, badges and groups that fold.",
      example: { demo: "shell/SidebarDemo", layout: "block" },
      usage: `import { Sidebar } from "amo-ui";

<Sidebar
  currentHref="/members/42"
  groups={[
    { id: "main", items: [{ href: "/inbox", label: "Inbox", icon: "✉", badge: 3 }] },
    { id: "team", label: "Team", foldable: true, items: [{ href: "/members", label: "Members", icon: "☰" }] },
  ]}
/>`,
      parts: `AppShell
  sidebar
    Sidebar
      header — brand
      groups
        links
          sub-links
      footer — account`,
      notes: [
        "The link that fits `currentHref` best is current: \"/members\" on \"/members/42\". `match` names other pages a link stands for.",
        "Mark important links `pinned`. The folded rail keeps those and the current page; the rest go into one \"More\" menu.",
        "With `storageKey` it remembers the folded groups. Arriving on a page in a folded group opens it.",
        "`useChords({ \"g 1\": … })` adds shortcuts of several keys. Show them with `shortcut` on the link.",
      ],
      api: ["Sidebar", "SidebarGroup", "SidebarLink", "useChords", "ChordOptions"],
    },
    {
      slug: "page-header",
      name: "PageHeader",
      lede: "The title row of a page, with a breadcrumb above, buttons beside and filters below.",
      example: { demo: "shell/PageHeaderDemo", layout: "block" },
      usage: `import { Button, PageHeader } from "amo-ui";

<PageHeader
  title="Members"
  description="Everyone who posted this week."
  actions={<Button size="sm" variant="accent">Invite</Button>}
/>`,
      parts: `PageHeader
  eyebrow — Breadcrumb
  icon, title — h1
  description
  actions — Button
  meta — filters, status`,
      variations: [{ title: "Display", demo: "shell/PageHeaderDisplay", layout: "block", note: "`variant=\"display\"` is the loud one, for a page that opens with a statement." }],
      notes: ["Use `level={2}` inside a section: a page has one `h1`.", "`documentTitle` sets the title of the browser tab while the header is mounted."],
      api: ["PageHeader"],
    },
    {
      slug: "container",
      name: "Container",
      lede: "Centers the page, limits its width and adds the gutter.",
      example: { demo: "layout/ContainerDemo", layout: "block" },
      usage: `import { Container } from "amo-ui";

<Container as="main">…</Container>`,
      parts: `Container
  the page`,
      api: ["Container"],
    },
    {
      slug: "grid",
      name: "Grid",
      lede: "A grid with a fixed number of columns, 12 by default. Use it when you decide what goes where.",
      example: { demo: "layout/GridDemo", layout: "block" },
      usage: `import { Grid, GridSpan } from "amo-ui";

<Grid gap={4}>
  <GridSpan span={8}>…</GridSpan>
  <GridSpan span={4}>…</GridSpan>
</Grid>`,
      parts: `Grid
  GridSpan
  GridSpan`,
      notes: ["Below 760px it is one column, unless you set `colsSm`.", "When every cell is equal, [AutoGrid](#/components/auto-grid) needs no numbers."],
      api: ["Grid", "GridSpan"],
    },
    {
      slug: "auto-grid",
      name: "AutoGrid",
      lede: "Equal cells, as many per row as fit. For cards and stats.",
      example: { demo: "layout/AutoGridDemo", layout: "block" },
      usage: `import { AutoGrid, Stat } from "amo-ui";

<AutoGrid min={180} ruled>
  <Stat label="Members" value="1,284" />
  <Stat label="Messages" value="48,210" />
</AutoGrid>`,
      parts: `AutoGrid
  Card, Stat, Panel…`,
      variations: [
        { title: "Ruled", demo: "containers/RuleGridStrong", layout: "block", note: "`ruled` puts lines between the cells instead of gaps. `\"strong\"` draws 2px ink rules." },
      ],
      notes: ["`cols={{ base: 1, md: 2, lg: 4 }}` sets a fixed number per screen size instead."],
      api: ["AutoGrid"],
    },
    {
      slug: "stack",
      name: "Stack",
      lede: "Things below each other, or in a wrapping row with Cluster, with one gap between them.",
      example: { demo: "layout/StackDemo" },
      usage: `import { Button, Cluster, Stack, Text } from "amo-ui";

<Stack gap={4}>
  <Text>Save your changes?</Text>
  <Cluster gap={2}>
    <Button variant="accent">Save</Button>
    <Button variant="ghost">Cancel</Button>
  </Cluster>
</Stack>`,
      parts: `Stack — a column
  anything
  Cluster — a row that wraps
    anything`,
      notes: ["`gap` takes a step of the space scale (`4` is 16px) or any CSS length."],
      api: ["Stack", "Cluster"],
    },
    {
      slug: "split",
      name: "Split",
      lede: "Pushes two things to opposite ends of a row.",
      example: { demo: "layout/SplitDemo", layout: "block" },
      usage: `import { Button, Split, Text } from "amo-ui";

<Split align="center">
  <Text variant="h4" as="h2">Members</Text>
  <Button size="sm">Invite</Button>
</Split>`,
      parts: `Split
  start
  end`,
      api: ["Split"],
    },
    {
      slug: "rail-layout",
      name: "RailLayout",
      lede: "A narrow rail with details at the start and the content beside it, like the edge of a data sheet.",
      example: { demo: "layout/RailDemo", layout: "block" },
      usage: `import { KeyValue, RailLayout } from "amo-ui";

<RailLayout rail={<KeyValue stack items={{ Rev: "2026.12" }} />}>
  <h1>Off-grid node</h1>
</RailLayout>`,
      parts: `RailLayout
  rail
    KeyValue, VerticalText
  children`,
      api: ["RailLayout", "VerticalText"],
    },
    {
      slug: "section",
      name: "Section",
      lede: "A part of a page with a numbered heading, or a small title with bars for dashboards.",
      example: { demo: "layout/SectionDemo", layout: "block" },
      usage: `import { Section, SectionHead } from "amo-ui";

<Section aria-labelledby="work">
  <SectionHead num="01 / Work" titleId="work" title="Selected entries" lede="Newest first." split />
  …
</Section>`,
      parts: `Section
  SectionHead — or SectionTitle
  content`,
      variations: [{ title: "SectionTitle", demo: "marks/SectionTitles", layout: "block", note: "The quiet one, with a count. `mark=\"none\"` drops the bars." }],
      api: ["Section", "SectionHead", "SectionTitle"],
    },
    {
      slug: "surface",
      name: "Surface",
      lede: "A plain block with a background, a border or a shadow. Text and controls inside adapt to its tone.",
      example: { demo: "layout/SurfaceDemo", layout: "block" },
      usage: `import { Surface } from "amo-ui";

<Surface tone="accent" rule="strong">…</Surface>`,
      parts: `Surface
  anything`,
      notes: ["It has no padding of its own. For a box with a header, use [Panel](#/components/panel)."],
      api: ["Surface"],
    },
    {
      slug: "resizable",
      name: "Resizable",
      lede: "Panes with a divider between them that the user can drag. Groups nest.",
      example: { demo: "shell/ResizableDemo", layout: "block" },
      usage: `import { ResizableGroup, ResizablePanel } from "amo-ui";

<ResizableGroup storageKey="inbox-panes">
  <ResizablePanel defaultSize={30} minSize={20}>List</ResizablePanel>
  <ResizablePanel>Message</ResizablePanel>
</ResizableGroup>`,
      parts: `ResizableGroup
  ResizablePanel
  ResizablePanel
    ResizableGroup — nested, the other way
      ResizablePanel`,
      notes: ["Focus a divider and use the arrow keys, with Shift for bigger steps. Home and End go to the limits, Enter or a double click resets.", "Sizes are percentages."],
      api: ["ResizableGroup", "ResizablePanel"],
    },
    {
      slug: "scroll-area",
      name: "ScrollArea",
      lede: "A box that scrolls, with thin scrollbars and a shade where there is more to see.",
      example: { demo: "display/ScrollDemo", layout: "block" },
      usage: `import { ScrollArea } from "amo-ui";

<ScrollArea label="Audit log" maxHeight={240}>…</ScrollArea>`,
      parts: `ScrollArea
  long content`,
      notes: ["It can be focused, so keyboard users can scroll it. That is why `label` is required."],
      api: ["ScrollArea"],
    },
    {
      slug: "aspect-ratio",
      name: "AspectRatio",
      lede: "A box that keeps its shape. An image, video or iframe inside fills it.",
      example: { demo: "display/RatioDemo", layout: "block" },
      usage: `import { AspectRatio } from "amo-ui";

<AspectRatio ratio={16 / 9}>
  <img src="/cover.jpg" alt="Cover" />
</AspectRatio>`,
      parts: `AspectRatio
  img, video, iframe or svg`,
      api: ["AspectRatio"],
    },
    {
      slug: "divider",
      name: "Divider",
      lede: "A line between two things: a hairline, an ink rule, a hazard strip, or one with a label in it.",
      example: { demo: "primitives/Dividers", layout: "block" },
      usage: `import { Divider } from "amo-ui";

<Divider label="Sec. 04 / Topology" space={6} />`,
      parts: `Divider
  label — optional`,
      api: ["Divider"],
    },
  ],
};
