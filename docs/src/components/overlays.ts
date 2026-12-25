import type { ComponentGroup } from "./types";

export const navigation: ComponentGroup = {
  title: "Navigation",
  components: [
    {
      slug: "top-bar",
      name: "TopBar",
      lede: "The header of a site: brand, numbered links and actions. On phones the links fold into a menu.",
      example: { demo: "navigation/TopBarDemo", layout: "block" },
      usage: `import { Button, TopBar } from "amo-ui";

<TopBar
  brand="AMO"
  links={[{ href: "/work", label: "Work", current: true }, { href: "/about", label: "About" }]}
  actions={<Button size="sm" variant="accent">Contact</Button>}
  sticky
/>`,
      parts: `TopBar
  brand
  links
  actions — stay visible on phones`,
      variations: [{ title: "Links at the end", demo: "navigation/TopBarEnd", layout: "block", note: "`navAlign=\"end\"` pushes them next to the actions." }],
      notes: ["On static pages without React, load `enhance()` from `amo-ui/enhance` once and the menu button works. It is about 1 KB and leaves hydrated bars alone."],
      api: ["TopBar", "TopBarLink"],
    },
    {
      slug: "tabs",
      name: "Tabs",
      lede: "Several panels in one place, one visible at a time.",
      example: { demo: "navigation/TabsDemo", layout: "block" },
      usage: `import { Tabs } from "amo-ui";

<Tabs
  aria-label="Member"
  items={[
    { value: "stats", label: "Stats", content: <Stats /> },
    { value: "log", label: "Log", content: <Log /> },
  ]}
/>`,
      parts: `Tabs
  items
    label
    content`,
      variations: [{ title: "Boxed", demo: "navigation/TabsBoxed", layout: "block" }],
      notes: ["Arrow keys move and select, Home and End jump, and disabled tabs are skipped.", "Hidden panels stay mounted by default, so what was typed in them survives."],
      api: ["Tabs", "TabItem"],
    },
    {
      slug: "breadcrumb",
      name: "Breadcrumb",
      lede: "The path to the current page. The last item is the page itself.",
      example: { demo: "navigation/BreadcrumbDemo", layout: "block" },
      usage: `import { Breadcrumb } from "amo-ui";

<Breadcrumb items={[{ label: "Servers", href: "/" }, { label: "Touhou Lounge" }]} />`,
      parts: `Breadcrumb
  items`,
      api: ["Breadcrumb", "BreadcrumbItem"],
    },
    {
      slug: "pagination",
      name: "Pagination",
      lede: "Page numbers with previous and next. Long ranges collapse around the current page.",
      example: { demo: "navigation/PaginationDemo", layout: "block" },
      usage: `import { Pagination } from "amo-ui";

<Pagination page={page} count={24} onPageChange={setPage} />`,
      parts: `Pagination`,
      notes: ["Pass `onPageChange` for buttons, or `getHref` for real links.", "`pageRange()` gives the numbers alone, to draw your own."],
      api: ["Pagination", "pageRange"],
    },
    {
      slug: "navigation-menu",
      name: "NavigationMenu",
      lede: "The links of a site, some of them opening a panel with more.",
      example: { demo: "shell/NavMenuDemo", layout: "block" },
      usage: `import { NavigationMenu } from "amo-ui";

<NavigationMenu
  label="Main"
  items={[
    { label: "Docs", href: "/docs" },
    { label: "Products", links: [{ href: "/rem", label: "Rem", description: "Discord stats" }] },
  ]}
/>`,
      parts: `NavigationMenu
  items
    href — a plain link
    links, or content — a panel`,
      notes: ["Tab walks the links, the arrow keys move between the buttons, Arrow Down opens and enters a panel, Esc closes it."],
      api: ["NavigationMenu", "NavMenuItem", "NavMenuLink"],
    },
    {
      slug: "menubar",
      name: "Menubar",
      lede: "The bar of a desktop app: File, Edit, View.",
      example: { demo: "shell/MenubarDemo", layout: "block" },
      usage: `import { Menubar } from "amo-ui";

<Menubar menus={[{ label: "File", items: [{ label: "New", shortcut: "Ctrl N", onSelect: create }] }]} />`,
      parts: `Menubar
  menus
    items — the same data as for DropdownMenu`,
      notes: ["One tab stop. While a menu is open, the left and right arrows move to the next one."],
      api: ["Menubar", "MenubarMenu"],
    },
    {
      slug: "command-palette",
      name: "CommandPalette",
      lede: "Finds every page and action of an app from the keyboard. Press Ctrl+K on this page to try the one of these docs.",
      example: { demo: "navigation/PaletteDemo" },
      usage: `import { CommandPalette, useCommandPalette } from "amo-ui";

const [open, setOpen] = useCommandPalette(); // binds Ctrl+K and ⌘K

<CommandPalette
  open={open}
  onOpenChange={setOpen}
  commands={[{ id: "new", label: "New project", group: "Create", onSelect: create }]}
/>`,
      parts: `useCommandPalette() — the state and the shortcut
CommandPalette
  commands — in groups`,
      variations: [{ title: "Loading results, recent commands, custom rows", demo: "navigation/PaletteSearchDemo" }],
      notes: [
        "Every word of the search has to match, in any order. Case and accents don't count.",
        "To load results, use `query`, `onQueryChange` and `loading`. Keep the ids stable: the highlight stays on its command when more arrive.",
        "`useRecentCommands(key)` remembers ids. Look them up yourself, so nobody sees a command they lost access to.",
      ],
      api: ["CommandPalette", "Command", "useCommandPalette", "useRecentCommands", "filterCommands"],
    },
    {
      slug: "site-footer",
      name: "SiteFooter",
      lede: "The end of a site: a giant wordmark in the accent, a row of links and a ticker strip.",
      example: { demo: "navigation/SiteFooterDemo", layout: "block" },
      usage: `import { SiteFooter } from "amo-ui";

<SiteFooter wordmark="AMOCHI" items={["© 2026", <a href="/imprint">Imprint</a>]} ticker="Amo systems" />`,
      parts: `SiteFooter
  wordmark — decoration
  items
  ticker — decoration`,
      notes: ["It is always dark, and gets a rule on top when the page is dark too."],
      api: ["SiteFooter"],
    },
  ],
};

export const overlays: ComponentGroup = {
  title: "Overlays",
  components: [
    {
      slug: "dialog",
      name: "Dialog",
      lede: "A window over the page for a short task. The rest of the page waits until it closes.",
      example: { demo: "feedback/DialogDemo" },
      usage: `import { Button, Dialog } from "amo-ui";

const [open, setOpen] = useState(false);

<Button onClick={() => setOpen(true)}>Rename</Button>
<Dialog
  open={open}
  onOpenChange={setOpen}
  title="Rename node"
  footer={<Button variant="accent" onClick={save}>Save</Button>}
>
  …
</Dialog>`,
      parts: `Dialog
  label — mono text in the bar
  title
  description — or a header of your own in place of both
  children
  footer — Button`,
      notes: [
        "`header` replaces the title and description with your own content, such as a title with a button beside it. `title` and `description` stay for screen readers and still name and describe the dialog. `hideTitle` and `hideDescription` keep them for screen readers only, and `label={false}` leaves the bar without text; the ✕ stays.",
        "Built on the native `<dialog>`, so focus stays inside, Esc closes it and focus returns to the button.",
        "`dismissible={false}` ignores Esc and clicks outside. To confirm something, use [AlertDialog](#/components/alert-dialog).",
        "`onOpenChange` gets a second argument: `details.reason` says what closed it (`\"escape\"`, `\"outside\"`, `\"close-button\"`). It stays open until you set `open` to false, so to keep unsaved work, don't. Esc no longer closes it behind your back.",
      ],
      api: ["Dialog", "OpenChangeDetails"],
    },
    {
      slug: "alert-dialog",
      name: "AlertDialog",
      lede: "Asks before something that can't be undone. The user has to answer.",
      example: { demo: "overlays/AlertDemo" },
      usage: `import { AlertDialog } from "amo-ui";

<AlertDialog
  open={open}
  onOpenChange={setOpen}
  title="Delete this server?"
  description="Its messages are deleted too."
  confirmLabel="Delete"
  busy={deleting}
  onConfirm={remove}
/>`,
      parts: `AlertDialog
  title
  description
  children
  cancel, confirm — brings both buttons`,
      notes: ["Cancel has the focus first and Esc means Cancel, so the safe answer is the easy one.", "`busy` locks it while the action runs. Close it yourself when it is done.", "`label={false}` leaves the bar without text."],
      api: ["AlertDialog"],
    },
    {
      slug: "sheet",
      name: "Sheet",
      lede: "A panel that slides in from an edge, for details, filters and longer forms.",
      example: { demo: "overlays/SheetDemo" },
      usage: `import { Button, Sheet } from "amo-ui";

<Sheet
  open={open}
  onOpenChange={setOpen}
  title="Marisa"
  footer={<Button variant="accent" onClick={save}>Save</Button>}
>
  …
</Sheet>`,
      parts: `Sheet
  label
  title
  description
  children — scrolls
  footer — stays in view`,
      variations: [{ title: "Drawer", demo: "overlays/DrawerDemo", note: "From the bottom, with a grab handle." }],
      notes: ["`header`, `hideTitle`, `hideDescription` and `label={false}` work as in a [Dialog](#/components/dialog)."],
      api: ["Sheet", "Drawer"],
    },
    {
      slug: "popover",
      name: "Popover",
      lede: "A small panel beside its button. The page behind it stays usable.",
      example: { demo: "overlays/PopoverDemo" },
      usage: `import { Button, Popover } from "amo-ui";

<Popover trigger={<Button>Filters</Button>} title="Filters">
  …
</Popover>`,
      parts: `Popover
  trigger — one element, usually a Button
  title
  children`,
      notes: [
        "A click outside or Esc closes it. It flips to the other side when there is no room, and with little room on either side it gets shorter and scrolls.",
        "On the panel, `data-side` says where it ended up, and `--amo-available-height`, `--amo-anchor-width` and `--amo-transform-origin` are there for your CSS: `className` with `transform-origin: var(--amo-transform-origin)` grows it from the trigger.",
        "`onOpenChange(open, details)` says why: `details.reason` is `\"trigger\"`, `\"outside\"` or `\"escape\"`. Call `details.cancel()` to keep it as it is, also when you don't control `open`.",
        "`matchWidth` makes the panel at least as wide as its trigger. `offset` is the gap to the trigger, 6px by default.",
        "For a list of actions, use [DropdownMenu](#/components/dropdown-menu). For a list to search, put a [SearchList](#/components/search-list) in it.",
      ],
      api: ["Popover", "OpenChangeDetails"],
    },
    {
      slug: "search-list",
      name: "SearchList",
      lede: "A search field over a list, inside a Popover. For picking from hundreds of options, from a server, or as an action such as \"Add member\".",
      example: { demo: "overlays/SearchListDemo" },
      usage: `import { Button, Popover, SearchList } from "amo-ui";

<Popover flush label="Add member" trigger={<Button>Add member</Button>} open={open} onOpenChange={setOpen}>
  <SearchList
    label="Search members"
    options={members.map((m) => ({ value: m.id, label: m.name }))}
    onPick={(id) => { add(id); setOpen(false); }}
  />
</Popover>`,
      parts: `Popover — with flush and label
  trigger — a Button
  SearchList
    options
      group — a heading and its options
      separator
    empty — text, or an error with a button`,
      variations: [
        { title: "Results from a server", demo: "overlays/SearchListServerDemo", note: "Load on `onQueryChange`, set `loading` meanwhile, and turn off the built-in matching with `filter={false}`. Keep each `value` stable: the highlight stays on its option when more arrive." },
        { title: "Free text as a choice", demo: "overlays/SearchListFreeDemo", note: "Filter yourself, and add an option made from the query." },
      ],
      notes: [
        "Which one: [SelectMenu](#/components/select-menu) for a short list in a form. [Combobox](#/components/combobox) for a form field with a long list, where the field itself takes the typing. [SearchList](#/components/search-list) in a Popover behind a button, for a long list that is loaded or grouped, or where a pick runs an action.",
        "Up and Down move, Enter picks, Esc closes the Popover. Enter never submits a form around it.",
        "A pick doesn't close the Popover by itself: do it in `onPick`, or leave it open to pick several. When it closes, focus goes back to the button.",
        "With `value`, that option has the ✓ and the highlight starts on it. Without it, a pick is an action.",
        "The search text starts empty each time the Popover opens. If you control `query`, clear it yourself.",
        "`empty` can hold a button, such as \"Retry\" after an error. It is outside the list, so Tab reaches it.",
        "It is as wide as the Popover. Set the width there: `<Popover style={{ width: 360 }}>`.",
      ],
      api: ["SearchList", "ListOption", "ListGroup", "ListSeparator"],
    },
    {
      slug: "dropdown-menu",
      name: "DropdownMenu",
      lede: "Actions and choices behind a button. Items are data, not components.",
      example: { demo: "overlays/MenuDemo" },
      usage: `import { Button, DropdownMenu } from "amo-ui";

<DropdownMenu
  trigger={<Button>Actions</Button>}
  items={[
    { label: "Rename", onSelect: rename },
    { type: "separator" },
    { label: "Delete", tone: "danger", onSelect: remove },
  ]}
/>`,
      parts: `DropdownMenu
  trigger — one element
  items
    action, or link with href
    checkbox
    radio
    label
    separator`,
      notes: ["Arrow keys move, Home and End jump, typing a letter goes to the next match, Esc closes.", "Checkboxes keep the menu open.", "`offset` is the gap to the trigger, 6px by default."],
      api: ["DropdownMenu", "MenuActionItem", "MenuCheckboxItem", "MenuRadioItem"],
    },
    {
      slug: "context-menu",
      name: "ContextMenu",
      lede: "The same menu, opened by a right click on an area.",
      example: { demo: "overlays/ContextDemo", layout: "block" },
      usage: `import { ContextMenu } from "amo-ui";

<ContextMenu items={[{ label: "Copy ID", onSelect: copy }]}>
  <div tabIndex={0}>Right-click here</div>
</ContextMenu>`,
      parts: `ContextMenu
  items — the same data as for DropdownMenu
  children — the area`,
      notes: ["Shift+F10 and the Menu key open it for anything focused inside.", "Touch users may not find it: offer the same actions somewhere visible."],
      api: ["ContextMenu"],
    },
    {
      slug: "hover-card",
      name: "HoverCard",
      lede: "A preview of what a link leads to, on hover or keyboard focus.",
      example: { demo: "overlays/HoverDemo" },
      usage: `import { HoverCard, Link } from "amo-ui";

<HoverCard trigger={<Link href="/members/42">Marisa</Link>}>
  Level 14, 1,284 messages
</HoverCard>`,
      parts: `HoverCard
  trigger — a link
  children`,
      notes: ["Touch has no hover. Treat it as a bonus: the same details should be one click away."],
      api: ["HoverCard"],
    },
    {
      slug: "tooltip",
      name: "Tooltip",
      lede: "A short hint on hover, focus or tap.",
      example: { demo: "feedback/Tooltips" },
      usage: `import { Button, Tooltip } from "amo-ui";

<Tooltip content="Runs on every node" shortcut="Ctrl D">
  <Button>Deploy</Button>
</Tooltip>`,
      parts: `Tooltip
  children — one element that takes ref and event props`,
      notes: ["Don't put anything in it that the user can't do without.", "Empty `content` renders the child as it is, so you don't need a condition."],
      api: ["Tooltip"],
    },
  ],
};

export const feedback: ComponentGroup = {
  title: "Feedback",
  components: [
    {
      slug: "alert",
      name: "Alert",
      lede: "A message in the page, with a state: stable, caution, fault and others.",
      example: { demo: "feedback/Alerts", layout: "block" },
      usage: `import { Alert } from "amo-ui";

<Alert tone="fault" title="Core offline">Digests are queued and will send when it's back.</Alert>`,
      parts: `Alert
  state — a word for the tone
  title
  children
  actions — Button`,
      notes: ["Fault alerts interrupt screen readers, the others wait for a pause.", "For the result of an action, use a [Toast](#/components/toast)."],
      api: ["Alert"],
    },
    {
      slug: "toast",
      name: "Toast",
      lede: "A short message about what just happened. Call `toast()` from anywhere, also outside React.",
      example: { demo: "feedback/Toasts" },
      usage: `import { ToastProvider, toast } from "amo-ui";

// once, around the app
<ToastProvider><App /></ToastProvider>

// anywhere
toast.ok("Digest sent", { description: "63 members" });

const id = toast.busy("Uploading…");
toast.ok("Uploaded", { id }); // replaces it`,
      parts: `ToastProvider — once, around the app
  your app
    toast()`,
      notes: [
        "Faults and busy toasts stay until they are dismissed or replaced. The others leave after 5 seconds; hover and focus pause them.",
        "They show above open dialogs and stay clickable there.",
        "On the server `toast()` does nothing.",
      ],
      api: ["ToastOptions", "ToastProvider", "useToast"],
    },
    {
      slug: "progress",
      name: "Progress",
      lede: "How far something is: a bar, segments or dots.",
      example: { demo: "feedback/ProgressDemo", layout: "block" },
      usage: `import { Progress } from "amo-ui";

<Progress label="Importing" value={42} showValue />`,
      parts: `Progress
  label`,
      notes: ["Without `value` it shows that something runs, not how far it is."],
      api: ["Progress"],
    },
    {
      slug: "spinner",
      name: "Spinner",
      lede: "Four blocks stepping round, or three dots in a row, while something loads.",
      example: { demo: "feedback/Spinners" },
      usage: `import { Spinner } from "amo-ui";

<Spinner label="Loading stats" />`,
      parts: `Spinner
SpinnerText — for inside a line of text`,
      variations: [{ title: "Dots", demo: "feedback/SpinnerDots", note: "`variant=\"dots\"` says someone is writing, or an answer is on its way." }],
      notes: ["Pass `label={null}` when the text beside it already says what is loading."],
      api: ["Spinner", "SpinnerText"],
    },
    {
      slug: "skeleton",
      name: "Skeleton",
      lede: "A hatched placeholder in the shape of what is loading.",
      example: { demo: "display/SkeletonDemo", layout: "block" },
      usage: `import { Skeleton } from "amo-ui";

<div aria-busy="true">
  <Skeleton shape="circle" />
  <Skeleton shape="text" lines={2} />
</div>`,
      parts: `a region with aria-busy
  Skeleton
  Skeleton`,
      notes: ["Screen readers skip it. Mark the region `aria-busy` and keep a status in text."],
      api: ["Skeleton"],
    },
    {
      slug: "empty",
      name: "Empty",
      lede: "Says what is missing, why, and what to do next.",
      example: { demo: "display/EmptyDemo", layout: "grid" },
      usage: `import { Button, Empty } from "amo-ui";

<Empty
  title="No members yet"
  description="Invite Rem to a server to see them here."
  actions={<Button variant="accent">Invite</Button>}
/>`,
      parts: `Empty
  icon
  label
  title
  description
  actions — one primary Button at most`,
      api: ["Empty"],
    },
    {
      slug: "data-state",
      name: "DataState",
      lede: "Shows loading, an error, an empty state or the content: the part every page with data repeats.",
      example: { demo: "display/DataStateDemo", layout: "block" },
      usage: `import { DataState, Empty, Skeleton } from "amo-ui";

<DataState
  status={query.status}
  data={query.data}
  error={query.error}
  onRetry={query.refetch}
  loading={<Skeleton height={120} />}
  empty={<Empty title="No members" />}
>
  {(members) => <Members rows={members} />}
</DataState>`,
      parts: `DataState
  loading — Skeleton
  error — brings its own message
  empty — Empty
  children — the content`,
      notes: ["It knows no data library. The fields of a query fit as they are.", "With `data`, a reload that fails leaves what is on screen alone."],
      api: ["DataState"],
    },
  ],
};
