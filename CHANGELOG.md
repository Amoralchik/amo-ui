# Changelog

## 0.7.0 — 2026-12-25

A searchable list for the pickers that sit behind a button.

### New

- **`SearchList`: a search field over a list, for a `<Popover flush>` behind a button.** For time zones, a model catalog or "Add member", where `Combobox` doesn't fit. It takes groups and separators like `SelectMenu`, filters by itself or leaves that to you (`filter={false}`), shows `loading` without moving the highlight, and `empty` can hold a "Retry" button. The docs say when to use `SelectMenu`, `Combobox` or `SearchList`.

### Fixed

- An `xs` `IconButton` is square: 28px, or 24px at compact density. It was as tall as the default size.
- The highlighted option of `SelectMenu` and `Combobox` is visible in forced colors. Moving to the first option also scrolls its group heading into view.
- A popover, menu or list stays on its side of the trigger while its own content changes size. One that opened above for lack of room jumped below as soon as a search made it short enough. Scrolling the page or resizing the window still picks the side again.

## 0.6.0 — 2026-12-25

What a dashboard's forms and overlays still asked for: your own dialog heads, a checkbox inside your label, grouped selects and a quiet button.

### Changes to check when you update

- `Checkbox` without `label` renders the `<input>` alone, with the class `amo-check__box`, instead of inside an empty `<label class="amo-check">`. It can now sit in a label of yours. If your CSS selected `.amo-check` around a checkbox without text, select `.amo-check__box` instead. With a `label`, the markup is the same.
- `DataTable` puts its selection checkboxes in a `<label class="amo-check">` of its own, so they look and measure as before.

### New

- **A head of your own on `Dialog` and `Sheet`.** `header` replaces the title and description, such as a title with a button beside it; `title` and `description` stay for screen readers and still name and describe it. `hideTitle` and `hideDescription` keep them for screen readers only. `label={false}` leaves the bar without text, also on `AlertDialog`; the ✕ stays.
- **Groups in `SelectMenu`.** `options` takes `{ type: "group", label, options }` for options under a heading and `{ type: "separator" }` for a line between them. The keyboard and typeahead skip both. New types `ListGroup`, `ListSeparator` and `ListEntry`.
- `Button variant="soft"`, also on `IconButton`: a quiet fill for secondary actions. `npm run contrast` checks its text, also on hover.
- `Popover matchWidth`: at least as wide as its trigger. `DropdownMenu` takes `offset`, like `Popover`.

## 0.5.0 — 2026-12-20

Charts that say as much as a dashboard needs, forms that check themselves, a docs page for every component, and a build you only pay for in part.

### Changes to check when you update

- `IndexList` arranges its rows by its own width instead of the screen's, so it also fits beside a sidebar. It no longer grows with its content: inside a flex row or another box that shrinks to fit, give it a width.
- A `Dialog`, `Sheet`, `Drawer` or `CommandPalette` now stays on screen until `open` is false. If your `onOpenChange` ignored `false` from Esc, Esc used to close it anyway; now it doesn't.
- `dist/` has one file per source module (`dist/components/Chart.js`, `dist/format.js`…) instead of everything in `dist/index.js`, so a bundler can leave out what a page doesn't use. The entry points in `exports` are the same. If you imported another file from `dist/` directly, import from `amo-ui` instead. Only the modules that use React start with `"use client"`, as `index.js` does.
- The chart and heatmap colors are part of the skin contract: `--amo-chart-ink`, `--amo-chart-accent`, `--amo-on-chart-ink`, `--amo-on-chart-accent`, `--amo-chart-1` to `--amo-chart-8` and `--amo-heat-1` to `--amo-heat-5`. They moved from `chart.css` into the tokens layer, with the same values, so a skin can set them. The `editorial` skin now sets them too: inside it, chart colors you set on `:root` no longer reach the charts. Set them on the skin's element instead.

### New

- **A docs page for every component**, with a running example, its code, the usage, what goes inside what, variations and every prop. The props and their descriptions come from the source.
- **Copy prompt** on each page: everything an AI agent needs to use that component. The menu beside it has a prompt for the whole library, the page as Markdown, and links that open it in Claude or ChatGPT.
- The built docs have each page as a Markdown file (`components/button.md`) and an `llms.txt`.
- Every prop has a description in your editor. Many had none.
- `Chip`: a sentence-case label with an optional icon, a value in its own color ("+1 Reputation") and a remove button. For filters that are on and picked items.
- **`Form`, and validation in `Field`.** A Form sends nothing while a field is wrong: each Field says why, and focus goes to the first. Fields check the rules on their control (`required`, `minLength`, `type="email"`, `min`, `pattern`) and an optional `validate(value, values)`, on submit, on blur or on change (`validateOn`). The messages come from the labels, so they are in the page's language, not the browser's: new `field` group in `AmoLabels`, with Ukrainian and Russian. `errors` shows the server's answer by field name until that field changes, and `onValues` hands over the values by name. A Field also passes `name` to its control, and sets `data-touched` and `data-dirty` on its root.
- **`onOpenChange` says why**, in Popover, DropdownMenu, Dialog, Sheet, Drawer, AlertDialog and CommandPalette. Its new second argument has `reason` (`"trigger"`, `"outside"`, `"escape"`, `"close-button"`, `"cancel-button"`, `"select"`, `"tab"`, `"close"`), the DOM `event`, and `cancel()`, which keeps it open or closed. Handlers that take only `open` work as before. The types are exported as `OpenChangeDetails`, `OpenChangeHandler` and `OpenChangeReason`.
- `place()`, and so every popover, menu and listbox, tells CSS more: `--amo-available-height` and `--amo-available-width` (the room on its side), `--amo-anchor-width`, `--amo-anchor-height`, `--amo-transform-origin`, `data-align`, and `data-anchor-hidden` while the trigger is scrolled out of view.
- `Hl variant="block"`: ink letters on an upright block of the accent, for a whole title. A title that wraps gets a block on every line.
- `Spinner variant="dots"`: three dots that light in turn, for "someone is typing" or an answer on its way. It takes the same `size`, `tone` and `label`.
- `LineChart` can draw smooth lines with `curve="smooth"`. They pass through every value and never go past one. `area="gradient"` fades the fill toward zero. The defaults look as before.
- **Tooltips that say more.** `LineChart`, `BarChart`, `ComboChart` and `Histogram` take `xTitle`, the long form of an x value ("14:00 UTC") for the tooltip, the keyboard readout and the rows of the data table, while `xFormat` keeps the ticks short. `tooltipRows` adds rows of your own under the series, such as a total; each is also a column of the table. A row without a `label` is a phrase on its own ("3 sessions, 2h 10m"): no mark in the tooltip, just the phrase in the readout, and a column without a head in the table.
- A series can have its own `format` for the tooltip, the readout and the table, so leaves stored as negative numbers read "12 left" while the axis stays signed. Its own `area` overrides the chart's: `false` leaves a dashed comparison line unfilled.
- `of` on a series names the one it belongs to. With `toggleable` it has no legend button and turns on and off with that series.
- `table={false}` renders no data table at all, for a page that has its own accessible table next to the chart. The text alternative is then yours.
- `integer` keeps the ticks of a count on whole numbers: on `LineChart`, `BarChart` and `Histogram`, and on each axis of a `ComboChart`. `niceTicks()` takes it as `niceTicks(0, 3, { integer: true })`; a count as the third argument works as before.
- A reference line can take a chart `color`. Its label stays in ink.
- `ComboChart` without `axes.end` puts columns and lines on one scale, such as bars with a dashed average. Its lines take `area` and `curve` as in a `LineChart`. The `label` of a `ChartAxis` is optional; with two scales, give each one.
- `average` also takes `{ key, label, color }`: which series, the name of the line and a chart color for it. `true` and a key work as before.

### Fixed

- A tall menu or listbox with little room above and below no longer covers its trigger. It gets shorter and scrolls.
- Esc no longer closes a `Dialog`, `Sheet`, `Drawer` or `CommandPalette` before you answer. The browser used to close the `<dialog>` first, so one you kept open with `open={true}` was gone from the screen anyway.
- `Surface` sets its text color. Text directly in it was unreadable inside a `Theme` with the opposite scheme.
- Two chart series with the same name no longer make React warn about duplicate keys in the tooltip.
- `durationTicks()` past four weeks steps in 10, 20 or 50 days and so on, never 25.

## 0.4.0 — 2026-12-14

Covers the rest of a dashboard: charts that compare, a sidebar that remembers, a palette that searches as you type, filters, colors and unsaved changes.

### Changes to check when you update

- Reference lines of a chart are now also in its data table, so screen readers get them.
- `ArcGauge` under 72px shows only the arc and its number. The label is still read out.
- `SegmentedBar` and `DonutChart` are now tab stops, like the other charts. The parts of a bar have a tooltip instead of a native `title`. A donut shows the part in a tooltip, and its center keeps the total.
- `Sidebar` marks the link that fits `currentHref` best, not only an exact match: "/members" is now current on "/members/42". Set `match: []` on a link to keep it exact. Once a link is `active`, nothing else is matched.
- `--shell-side`, `--shell-rail` and `--shell-h` are no longer declared on `.amo-shell`. Setting them works as before, and now also from around the shell. Your own CSS that reads them needs a fallback, like `var(--shell-side, 248px)`.
- `filterCommands()` and `CommandPalette` match every word of the search on its own. Rows found only by a keyword still come last.
- The list of a `CommandPalette` is made of `<div>`s instead of `<ul>` and `<li>`, with one around each group. Class names are the same. Check CSS of yours that selects by tag or direct child.
- `AmoLabels` has new labels: `chart.average`, `chart.series`, `commandPalette.loading`, `shell.more`, the groups `accentPicker`, `colorEditor`, `colorPicker` and `saveBar`, `toggleGroup.limit`, and `allTime`, `custom`, `lastDays`, `daysField`, `daysLimit`, `apply` and `upTo` in `rangePicker`. Add them if you wrote your own translation.

### New

- **Two scales.** New `ComboChart` draws lines and columns on two labelled axes, such as a member total above daily joins and leaves.
- **Comparing periods.** `alignPeriods()` puts two ranges on one axis. A series can be `dashed` and have its own date (`x`), which the tooltip, the readout and the table show.
- **Choosing series.** `toggleable` turns the legend of a line, bar or combo chart into buttons, with `visible`, `defaultVisible`, `onVisibleChange` and a `storageKey`.
- `average` draws a line at the mean. `yTicks` takes your own ticks, with `durationTicks()` and `formatDuration()` for times.
- `color: "accent"` for a series, a part or a `Sparkline`, area included.
- `Heatmap` has `ramp="accent"`, five steps of the nearest accent, and `rowTotal` for a sum or peak per row.
- `SegmentedBar` has `ramp="accent"` for ranked parts and `rest` for what is left of the whole.
- **Readable sparklines, segmented bars and donuts.** `Sparkline` takes `names`, one per value: hovering, touching and the arrow keys then read the points. `Stat` passes them on with `sparkNames` and `sparkFormat`. `SegmentedBar` and `DonutChart` do the same for their parts and light up the matching row of the legend.
- `summary` on charts: one line above the plot, read out with it.
- `ArcGauge` fits a table row at 28px.
- Charts with unchanged data skip most of their work when the page around them renders again: the data tables and the cells of a `Heatmap` stay as they are.
- **A folded rail that fits.** Mark links `pinned`: the folded `Sidebar` shows those and the current page, and the rest go into one "More" menu.
- **Remembered groups.** `Sidebar` takes `storageKey`, or `folded` and `onFoldedChange`. Arriving on a page in a folded group opens it. Reloading brings back the rail and the groups without a jump, also on server-rendered pages; under a strict Content-Security-Policy, pass `nonce` to `AppShell` or use `shellScriptHash()`.
- `match` on a sidebar link: the pages it stands for. `shortcut` on one: a key hint for the folded tooltip.
- `useChords()` for shortcuts of several keys in a row, such as G then 1. They work on other keyboard layouts too, and rest while the user types.
- `drawerHead` on `Sidebar`: search or the most used links, above the groups in the phone drawer.
- **A palette that loads results.** `CommandPalette` takes `query`, `onQueryChange` and `loading`. The highlight stays on its command when more results arrive, so Enter never runs another one.
- `CommandPalette` finds words in any order and ignores accents. `keepGroups` keeps the headings while searching, and `onRun` hears about every command.
- Commands can be `checked`, stay in the list with `always`, and draw their own row with `render`.
- `useRecentCommands()` remembers the last commands used.
- **Pills.** `variant="pills"` on `Segmented` and `ToggleGroup`: separate boxes that wrap onto more lines. Skins choose between an accent fill and an ink border with the new token `--amo-pill-fill`.
- `ToggleGroup` takes `max` for multiple, and says why the other buttons are disabled at the limit. With `required`, a single one can't be turned off.
- **More ranges.** `RangePicker` has an inline variant with the presets on the page, `allTime`, a "last N days" field with `lastDays`, and `maxSpan` for custom ranges. `Calendar` takes `maxSpan` too.
- `timeZone` on `RangePicker` takes "today" from another zone. `todayIn()` and `rangeBounds()` give the day, and the moments a range begins and ends there, daylight saving included.
- **Colors.** `ColorPicker` is a field that opens a color editor, `ColorEditor` the editor alone, and `Swatch` a small square of one color or two. `onChange` fires while dragging, `onChangeEnd` once it is done.
- `AccentPicker` shows the accents of the `ThemeProvider` as swatches, with one for the user's own color. `useTheme()` gives `accentVars`, to draw your own.
- **Unsaved changes.** `UnsavedChanges` collects the forms of a page with `useDirtySection()`: one bar with Discard and Save, and a question before leaving. Saving goes in page order and stops at the first failure. A new setup guide connects it to React Router or Next.js.
- `SaveBar` is the bar alone, `useDraft()` the state of one form, and `useUnsavedGuard()` the question alone. Toasts stay above the bar.

### Fixed

- Ctrl/⌘+B no longer folds the sidebar while the user types, where it means bold. It now works on keyboard layouts without a Latin B.
- A `--shell-side` set on `AppShell` kept the sidebar from folding.
- In the folded sidebar, a sub-link's page had no current link. Its parent is marked now.
- In a `CommandPalette`, Enter no longer runs a command while an input method is composing, and rows that scroll under a resting pointer don't take the highlight. Screen readers now hear the group of a command.
- Ctrl/⌘+K opens the palette on keyboard layouts without a Latin K, and leaves the key to an editor that has used it.
- A `RangePicker` left open overnight no longer counts its presets from yesterday.
- A `ToggleGroup` whose first button is disabled could not be reached with Tab.
- "Clear" in a `DatePicker` looked like a browser button instead of a link.
- Chart tooltips stay inside the chart. On phones they could run off the card.
- In right-to-left text, negative numbers in chart tooltips and data tables had their minus sign at the wrong end.
- The last two dates under a narrow line chart could overlap.

## 0.3.0 — 2026-12-13

Makes the library fit into apps that already have their own look, language and stylesheet, and covers a whole dashboard page. There was no 0.2.0: the number follows the project's plan.

### Changes to check when you update

- **Cascade layers.** All styles now sit in cascade layers (`amo.tokens`, `amo.reset`, `amo.base`, `amo.components`, `amo.utilities`). Any unlayered rule of yours beats the library, even a weak one. Overrides of `.amo-*` keep working and no longer need extra specificity, but an unlayered reset like `* { padding: 0 }` now strips component padding: move it into a layer before `amo`. With Tailwind 4, declare `@layer theme, base, amo, components, utilities;` first. See the README.
- **Set your build targets.** Vite and Next.js rewrite `light-dark()` for older browsers, and then nested themes (`<Theme inverse>`, `<Theme theme>`, terminals) lose their colors. Set `build.cssTarget` in Vite or `browserslist` in Next.js, as shown in the README. 0.1.0 had the same problem.
- Tables sort text by the provider's locale, `en-US` by default, not by the browser's language. Server and browser now agree on the order.
- `Tooltip` no longer wraps its child. `.amo-tooltip-anchor` is gone, `className` goes on the tooltip itself, and the child must take a `ref` and event props. Plain text in a tooltip becomes a tab stop; turn that off with `focusable={false}`.
- `.amo-table-wrap` is now only the frame of a `Table`. The table scrolls in `.amo-table-scroll` inside it, so overrides of the scrolling belong there. Plain HTML with the table directly in `.amo-table-wrap` still works.
- With `manual`, `DataTable` reports a search 250ms after the last key instead of on every key. Enter reports it at once, and `searchDelay={0}` brings the old behavior back.
- Hiding the sorted column of a `DataTable` goes back to `defaultSort`.
- A toast replaced by `id` keeps its place in the stack and starts its countdown again. With several `ToastProvider`s on a page, only the one mounted last shows toasts.
- The type `StatProps` is now a union, so an interface can't `extend` it. Use `type MyProps = StatProps & { … }`.

### New

- New `amo-ui/core.css`: tokens and components without the reset or any bare-element styles, for apps that already have their own.
- **Skins.** A documented set of tokens an app may change, so it can keep its own look: `--amo-surface`, `--amo-surface-raised`, `--amo-control-border`, `--amo-control-border-color`, `--amo-heading-weight` / `-style` / `-width` / `-transform`, `--amo-hover-lift` and `--amo-hover-invert`, next to the existing colors and fonts. `amo-ui/contract.json` lists them; other `--amo-*` tokens are private. The default look has not changed.
- New `amo-ui/skins/workspace.css` (dashboards: tinted page, white surfaces, 1px borders, no lift) and `amo-ui/skins/editorial.css` (the default). Turn one on with `data-amo-skin` or `<Theme skin>`.
- **Languages and links.** New `AmoProvider` sets the language (`locale`, `labels`) and your router's link (`renderLink`) for every component, and `useAmo()` reads them. Every word the components show or read out can now be translated. Ukrainian and Russian ship as `amo-ui/locales/uk` and `amo-ui/locales/ru`. Without the provider nothing needs to change.
- `renderLink` now also reaches `Button`, `Link`, `Card`, `Item`, `BarList`, `IndexRow`, `DropdownMenu`, `Menubar`, `ContextMenu` and `Attachment`, through the provider. Its props can be any `<a>` prop, so pass on everything you get.
- `formatValue()` and `formatBytes()` take a locale.
- **Tooltip** moved to the top layer: no scrolling box cuts it off, and it flips and stays on screen. It opens on keyboard focus only, so a menu or dialog that closes no longer opens its trigger's tooltip. A tap opens hints on plain text, the pointer can move onto the tip, and a click hides it.
- `Tooltip` has a `shortcut`, renders only its child when `content` is empty, replaces the native title of `IconButton`, and can be the `trigger` of a menu or popover.
- New `Truncate`: cuts text to one or more `lines` and shows the full text in a tooltip only when it is cut.
- **Theme state.** New `ThemeProvider` and `useTheme()`: they remember the theme and accent, take your own named `accents`, bring the last custom color back, cross-fade changes, and keep `theme-color` and other tabs in step. New `amo-ui/theme-script` with `themeScript()`, an inline script that paints the saved choice before anything renders, and `themeScriptHash()` for a Content-Security-Policy. `useRootTheme()` still works for apps without storage.
- **Marks.** Corner brackets: `frame="brackets"` on `Panel`, `Card`, `Stat`, `Empty` and `Table`, or the `.amo-brackets` class. A skin turns them on everywhere with the new `--amo-bracket-size`. New `SectionTitle`, `<Hl variant="slab">`, `Ground` (a faint pattern behind the page) and `<PageHeader variant="display">` with `bar` and `art`.
- `Topo` has a `tile` width: it repeats one seamless tile over a large area.
- **Stats and loading.** `Stat` has `loading` (placeholders as tall as the text, so nothing moves), `note`, `compare` with the previous period, and `href`. Long values wrap inside the tile, and the number follows the density. New `DataState` shows loading, an error with a retry button, an empty state or the content. `Empty` has `tone="fault"`.
- `AutoGrid` takes a fixed number of `cols` per screen size, and `stagger` fades its children in once.
- **Data table.** `DataTable` has `cards`, which turns rows into cards with a Sort menu where space is short, `error` and `onRetry`, and `pager="range"`. New `readTableParams()` and `writeTableParams()` keep sort, page and search text in the URL with any router.
- Table columns take `minWidth` and `numeric`. A shade shows on the side where columns are out of view, and a pinned column takes at most 44% of a phone's width.
- **Toasts from anywhere.** New `toast()`, with `toast.ok()`, `.info()`, `.warn()`, `.fault()`, `.busy()` and `.dismiss()`, works outside components too. `useToast()` shares the same list. A `busy` toast stays until you replace or dismiss it. `state: null`, or `stateLabels={false}` on `ToastProvider`, hides the state label.
- **Tailwind 4.** New `amo-ui/tailwind.css` turns the tokens into utilities, such as `bg-paper`, `text-ink` and `bg-amo-accent`. They follow nested themes and accents.
- **Setup guides** for Vite with Tailwind, Next.js, plain HTML, apps with their own colors or a `.dark` class, React 18 and self-hosted fonts, in `docs/guides/`.
- **Density.** `data-density="compact"` on the page or any subtree, or `<Theme density>`, makes controls, tables, menus, cards and text smaller for dashboards. Touch screens keep 44px targets and 16px fields. The default sizes have not changed.
- New `xs` size for `Button` and `IconButton` (28px, 24px in compact).
- New `data-amo-hover="lift | invert | none"` and `<Theme hover>`, for the page or any subtree.
- `accentTokens()` and `accentStyle()` take your own surfaces as a third argument, so custom accents are readable on them. `npm run contrast -- --light … --dark …` checks the built-in colors the same way.
- New `warn` tone and `--amo-warn` for `Alert`, toasts, `Tag`, `Status`, `Dot`, `Badge`, `Avatar`, `Progress`, `ArcGauge` and `Terminal` lines.
- New `amo-ui/test-setup`: lets app tests open dialogs, menus and popovers in jsdom.
- New token `--amo-on-status`: text on a solid `--amo-fault` or `--amo-ok` fill. `npm run contrast` checks it.

### Fixed

- With reduced motion turned on, toasts with a countdown disappeared at once.
- A toast raised while a modal dialog was open sat behind it and could not be clicked. Toasts now move into the open dialog and keep their countdown.
- A toast's action could not replace that toast by `id`.
- Esc on an open menu, select, combobox or popover inside a `Dialog` or `Sheet` closed the dialog as well. Esc now closes one layer at a time.
- `autoFocus` inside `Dialog` and `Sheet` was ignored and focus landed on the close button. `AlertDialog` now always starts on Cancel.
- Charts inside a nested accent (`<Theme accent>`, `data-accent`, `accentStyle()`) drew highlights in the page's accent. Inside `.amo-accent-block`, chart ink and highlights now use the text color of the block.
- The focus color of a custom accent was only checked on the first light background, not on the second.
- `SegmentedBar` percentages were hard to read on most colors (as low as 2.5:1). Each chart color now has its own text color.
- Row numbers on selected table rows had low contrast in dark mode.
- Charts could make the whole page scroll sideways on phones, because their hidden data table kept its full width.
- The data tables behind charts had an empty column header, and loading `DataTable` rows had empty row headers.
- The close buttons of `Alert`, `Dialog`, `Sheet` and toasts, and the `TopBar` menu button, showed the browser's grey button style.
- `Dialog` lost its centring next to resets that remove the browser's `margin: auto`, such as Tailwind's.
- `Dialog`, `CommandPalette` and toasts felt laggy. Their four-step wipe showed nothing for 60ms and then jumped; they now fade and slide in smoothly over 140ms, like popovers.
- In dark mode, fault dialog headers and highlighted danger menu items had white text on light red (2.8:1). They now use dark text.

## 0.1.0 — 2026-12-12

First release. The notes below follow the order it was built in, newest first.

### Package
- Types resolve under TypeScript's `node16` / `nodenext` as well as `bundler`.
- `dist/index.js` starts with `"use client"`, so Next.js server components can import it directly.

### Direction (slice 8)
- Every component works right to left: set `dir="rtl"` on `<html>` or any subtree. Layout uses logical CSS properties; Left and Right arrow keys, carousel scrolling, resize drags, popover placement, sheets, toasts, sliders, progress bars and arrows follow the direction.
- `side` on popovers, tooltips and `Sheet`, and `position` on `ToastProvider`, take `start` and `end`; `left` and `right` never flip. `Sheet` now defaults to `end` and toasts to `bottom-end`, which look the same as before in left-to-right pages. `Tooltip` also gained `left`.
- `.amo-mirror` flips your own arrow glyphs; `--amo-dir` (1 or -1) is there for your own transforms.
- Arabic-script text (by `lang`) gets no letter tracking, so letters join, and taller headings.
- Code, keys, terminals, one-time codes and chart plots stay left to right. `CornerMeta` keeps its named corners.
- Signs stay in front of plain values ("+8%") in `Stat` and `Table`; chat text picks its direction from its content.
- `Pagination` takes `labels` for translation. `Calendar` shows one-letter weekdays where two letters would repeat (Arabic, Hebrew).
- Fixed: top and bottom sheets ran under the page scrollbar; `RangePicker` scrolled sideways between 640 and 840px wide.
- Docs: Foundations / 05 Direction, and an LTR / RTL switch in the header.

### Conversation (slice 7)
- `MessageScroller`: stays at the end while messages arrive, but only for a reader who is there; scrolled up it holds still and offers a button back. `busy` makes screen readers wait for the whole answer.
- `Message` (user, assistant, system; avatar, time, actions, error, `continued`) and `Bubble` (five tones).
- `MessageText`: paragraphs, lists, bold, italic, code and links from a string. Never renders HTML, drops `javascript:` and `data:` links, and copes with half-arrived text.
- `Composer`: grows with its text, Enter sends (not while an IME is composing, and not on touch keyboards), Stop while busy, files by picker, paste or drop.
- `Attachment` / `AttachmentList`, `formatBytes`, `Trace` (the steps behind an answer, folded to one line), `Suggestions`, and `Questionnaire` (one question at a time: single, multiple, text, "Other").
- A `Sheet` with a `MessageScroller` inside lets the thread do the scrolling.
- Docs page 11 / Conversation (Data and Poster are now 12 and 13).

### Data table and carousel (slice 6)
- `DataTable`: `Table` with search, checkbox filters, a columns menu (remembered with `storageKey`), row selection with bulk actions, paging and CSV export. `manual` + `total` + `loading` drive a server instead.
- `toCSV`: quoted, CRLF, and text that looks like a formula is defused, since member names are user input.
- `Carousel`: native scroll-snap track with buttons, markers, arrow keys, several slides per view, loop and pausable autoplay.
- `Table`: `column.pin` keeps a column in view on sideways scroll, `column.firstSort` picks the first click's direction, `manualSort` trusts the given order. Borders are now `separate` so they travel with pinned cells.
- Docs: Data / B and Display / K.

### Dates and codes (slice 5)
- `Calendar`: one day or a range, one or two months, min/max and blocked days, the full ARIA grid keyboard (arrows, Home/End, PageUp/PageDown, Shift for a year). Blocked days stay focusable so the arrow keys can cross them.
- `DatePicker`: select-style field with a calendar popover; works in `Field`, submits YYYY-MM-DD, optional Clear.
- `RangePicker`: the dashboard date filter. Presets apply at once; a custom range takes two picks on a two-month calendar (one month and preset chips on phones). Submits `name_from` / `name_to`.
- `InputOTP`: boxes over one real input, so paste, SMS autofill and screen readers work; groups, masked PINs, digits or letters, `onComplete`. The caret stays at the end.
- Date helpers: `toISODate`, `parseISODate`, `formatDate`, `formatRange`, `addDays`, `addMonths`, `startOfDay`, `sameDay`.
- `Popover` focuses an element marked `data-autofocus` before the first focusable one.
- Docs page 10 / Dates (Data and Poster are now 11 and 12).

### Charts (slice 4)
- Plain SVG and HTML, zero dependencies: `LineChart` (area, reference lines, crosshair), `BarChart` (grouped, stacked with 2px gaps, highlight, value labels), `Histogram`, `BarList` (ranked rows, HTML), `Sparkline` (prerenders), `DonutChart` (folds small parts into Other), `SegmentedBar` and `Heatmap` (weekday × hour, five-step ramp).
- Every chart has a tooltip, a keyboard path (arrow keys), a live readout for screen readers and a data table (`showTable` makes it visible).
- Colour tokens `--amo-chart-1…8` (a fixed order checked for colour-blind separation on both AMO surfaces), `--amo-chart-ink/accent/base/other`, `--amo-heat-1…5`.
- `Stat` takes `spark` for a trend line under the number.
- Docs page 09 / Charts (Data and Poster are now 10 and 11).

### App shell (slice 3)
- `AppShell`: sticky sidebar and header; the rail folds to icons (Ctrl/⌘+B, remembered in localStorage) and becomes a left drawer below 900px. `useSidebar()` exposes the state; `SidebarTrigger` toggles it.
- `Sidebar`: data-driven groups (foldable), icons or monograms, counts, one level of sub-links, `currentHref` and `renderLink`. Folded, labels show as tooltips in the top layer.
- `PageHeader` (tool-sized title row: eyebrow, actions, meta, `documentTitle`), `ResizableGroup` / `ResizablePanel` (drag or keyboard, nested, min/max, remembered), `NavigationMenu` (drop panels as disclosures, hover with delay) and `Menubar` (File/Edit/View; same item data as DropdownMenu).
- Docs page 08 / Shell (Data and Poster are now 09 and 10). The docs nav moves to its own row below 1680px so ten pages fit.

### Display and disclosure (slice 2)
- `Accordion` (native `<details>`; `type="single"` uses `<details name>`; numbered; works with no JS) and `Collapsible`.
- `Avatar` (square or round, initials fallback with a colour picked from the name, status corner) and `AvatarGroup` (+N).
- `Badge` (solid counts, 99+, dot), `Skeleton` (hatched, stepped crawl), `Empty`, `Item` / `ItemGroup` (whole-row links with working actions), `AspectRatio`, `ScrollArea` (focusable, edge shades), `Toggle` and `ToggleGroup` (single or multiple, roving focus).
- Docs page 07 / Display. Data and Poster move to 08 and 09.

### Overlays (slice 1 of the shadcn coverage plan)
- `place()`: dependency-free floating placement with flip and viewport clamping. Floating parts use the native Popover API (top layer), with their own outside-click and Esc handling.
- `Popover` (title bar, focus moves in and back), `HoverCard` (opens on hover or focus), `DropdownMenu` and `ContextMenu` (data-driven items: actions, links, checkbox, radio, labels, separators; arrow keys, Home/End, typeahead; Shift+F10 opens the context menu).
- `SelectMenu<T>` (custom listbox with descriptions; keyboard like a native select; works in `Field`, `name` for forms) and `Combobox<T>` (filter as you type).
- `Sheet` (slides from any edge, on `<dialog>`), `Drawer` (bottom sheet with a handle), `AlertDialog` (`role="alertdialog"`, Cancel focused first, Esc cancels, no backdrop close, `busy`).
- Docs page 06 / Overlays.

### Roadmap: what amochi.dev needed
- `amo-ui/enhance`: a dependency-free script (about 2 KB; exported with `import` and `default` conditions, so `require.resolve` finds it too) that makes the TopBar menu work on prerendered pages with no client React. It toggles the menu, closes it on a link click or Esc, and leaves hydrated bars to React (they mark themselves `data-amo-live`).
- `TopBar navAlign="end"` pushes the links right, next to the actions.
- `IndexList` / `IndexRow`: big entry rows (number with an accent marker, giant title, text, mono meta, thumbnail, arrow). Link rows fill with their own `accent` on hover, with readable text worked out from the hex. Rows keep one grid with or without a thumbnail and stack on phones.
- `AutoGrid ruled="strong"` / `.amo-rule-grid--strong`: 2px ink rules. Cards inside a rule grid let the rules be their border.
- `Card size="lg"`: the big call-to-action card.
- `SpecCard barcodeCaption` sets the text under the barcode, or a pair for both ends.
- `TerminalComment` and `TerminalGlyph` for comments and accent glyphs inside terminal lines.
- `Steps`: ruled, numbered instructions with two-digit counters.
- `SiteFooter`: always-dark poster footer with a giant wordmark sized to its container, a mono link row and a ticker strip.

### Custom accents (found while moving amochi.dev)
- `<Theme accent="#7d97ff">` and `useRootTheme(theme, "#7d97ff")` take any hex color besides the three presets.
- `accentTokens(hex)` derives the full token set: deep shade, ink or white on-accent (whichever contrasts more), and text and focus colors nudged until they pass WCAG AA on both paper levels in each theme. `accentStyle(hex)` returns them as inline CSS variables, for SSR and plain HTML. `contrast(a, b)` is exported.
- `prepare` script builds `dist/`, so the package installs straight from git.

### Poster
- Docs page 07 / Poster: one full-bleed composition that uses every group (proof-frame hero with rail and pattern column, accent marquee band, a live boot sequence driving Alert / Progress / ArcGauge / Stat / toast, an inverse event log with Topo, Terminal and Table, and a closing type block). Switch theme and accent in the header to check all combinations on one page.

### Data & ornament
- `Table<T, K>`: typed columns, click-to-sort cycling ascending / descending / off with `aria-sort`, `sortValue` (nulls last), row headers, mono and aligned cells, `dense` / `striped` / `ruled` / `numbered`, selected rows, sticky header with `maxHeight`, empty state.
- `ArcGauge`: `role="meter"`; half, three-quarter or full ring; ticks, scale labels, tones.
- `Marquee`: seamless ticker with an aria-hidden duplicate track; pauses on hover and focus; stops and wraps under reduced motion; `display` and `label` variants.
- `Topo`: contour lines traced with marching squares over a seeded height field, so lines nest and never cross; same seed, same map.
- `CircleIcon` (sizes, ink / accent tones, dashed, tick ring) and `CornerMeta` (crop marks + corner labels).
- `seededRandom()` exported.

### Feedback
- `Alert`: tones busy (INITIALIZING, striped bar + blinking cursor), ok (STABLE), fault (FAULT), info, neutral; title, actions, dismiss. Fault uses `role="alert"`, the rest `role="status"`.
- `Progress`: bar, segments or dots; indeterminate when `value` is omitted; `format` for custom readouts; real `progressbar` values and label.
- `Spinner` (stepped 2×2 quarter-blocks, sr-only label) and `SpinnerText` (| / – \).
- `Tooltip`: hover with delay, instant on focus, Esc to hide, wired with `aria-describedby`; top, bottom or right.
- `Dialog` on the native modal `<dialog>`: title and description wired as name and description, mono header label, accent and fault tones, sizes, `dismissible={false}` for forced choices.
- `ToastProvider` + `useToast()`: portal stack, polite live region (fault toasts are alerts and stay until dismissed), one action, replace by id. The countdown bar's CSS animation is the timer, so hover and focus pause it with no JS.
- Docs wrap the app in `ToastProvider`.

### Navigation
- `TopBar`: brand, numbered links with `aria-current`, actions; links fold into a menu button below 760px. Optional `sticky`.
- `Tabs`: ARIA tablist with arrow / Home / End keys, disabled tabs skipped, count badges, `line` and `boxed` variants, typed values, panels kept mounted by default.
- `Breadcrumb` (optional accent prompt) and `Pagination` (buttons or links, ellipsis ranges; `pageRange()` exported).
- `CommandPalette` on a native modal `<dialog>`: combobox + listbox with `aria-activedescendant`, ranked search with match highlight, groups, shortcuts, disabled items. Commands run after the dialog closes, so focus restore can't undo navigation. `useCommandPalette()` binds Ctrl+K / ⌘K.
- `renderLink` on TopBar, Breadcrumb and Pagination for router links.
- Docs: Ctrl+K site palette (pages, sections, theme, accent); the page nav wraps to its own row on narrow screens instead of hiding; API tables scroll on mobile; anchors clear the sticky header.

### Containers
- `Card`: entry card with index, title, media, footer and corner glyph. With `href` the whole card is a link that lifts on hover.
- `SpecCard`: datasheet block with a giant code (sized to the card via container units), specs, a barcode footer and an optional checker edge.
- `Panel`: box with a mono header bar (paper / accent / ink / plain), footer, quiet and flush options.
- `Stat`: big tabular number, unit, and a trend delta that screen readers announce as "Up" or "Down".
- `Terminal`: always-dark transcript; `$ ` lines get the accent prompt, plus ok / fault lines and a cursor.
- `CodeBlock`: label bar, copy button, optional line numbers; no highlighter (zero deps).
- `Barcode`: deterministic decorative bars from a string.
- `.amo-accent-block` now remaps the neutral tokens, so anything nested in an accent surface adapts.
- Ruled `AutoGrid` uses `auto-fit`, so a short row stretches instead of leaving empty cells.

### React + TypeScript
- AMO/UI is now a **TypeScript React library** (peer `react >= 19`, no runtime dependencies). The CSS stays the styling layer; components are typed wrappers over `amo-*` classes.
- Layout: `Container`, `Grid`/`GridSpan`, `AutoGrid` (incl. ruled), `Stack`, `Cluster`, `Split`, `RailLayout`, `Section`, `SectionHead`, `Surface`, `VerticalText`.
- Theming: `<Theme theme accent inverse>` for subtrees, `useRootTheme()` for the document.
- Type: `Text` (all variants), `Heading` (semantic level ≠ visual size), `Hl`, `Mark`.
- Patterns: `Checker`, `Stripes`, `Hatch`, `Dots`, `GridPaper`, `QuarterMark`, `Block`.
- Primitives: `Button` (renders `<a>` with `href`), `IconButton` (required `label`), `ButtonGroup`, `Link` (auto ↗ + rel for `target="_blank"`), `Tag`, `Dot`, `Status`, `Meta`, `KeyValue`, `Kbd`, `Divider`.
- Forms: `Field` auto-wires id / aria-describedby / aria-invalid into `Input`, `Textarea`, `Select`, `Range`; plus `Fieldset`, `InputGroup`, `InputAddon`, `Checkbox` (`indeterminate` prop), `Radio`, `Switch`, `Range` (accent fill in every browser, no script), generic typed `Segmented<V>`.
- Package: ESM `dist/index.js` + `.d.ts`, `amo-ui/styles.css`, `amo-ui/fonts.css`, `amo-ui/tokens.json`.
- Removed the vanilla `amo-ui.js` (the React `Range` handles its fill).
- Docs rebuilt as a Vite + React app; each demo is a real `.tsx` file shown as copyable source.

### Components — group 1
- **Button**: `.amo-btn` with `--accent`, `--ink`, `--ghost`, `--danger`; `--sm`, `--lg`, `--block`; disabled (hatched), `aria-busy` (blinking cursor); `.amo-btn-group`; `.amo-icon-btn` (+ `--round`).
- **Primitives**: `.amo-link` (`--arrow` →, `--ext` ↗, `--quiet`, `--accent`), `.amo-tag`, `.amo-dot` status LEDs, `.amo-meta` separator lines, `.amo-kv` spec lists, `.amo-kbd`, `.amo-divider` (`--strong`, `--label`, `--stripes`).
- **Forms** (no JS required): `.amo-field` with hint/error, `.amo-input`, `.amo-input-group`, `.amo-textarea`, `.amo-select`, `.amo-check`, `.amo-radio`, `.amo-switch`, `.amo-range`, `.amo-segmented`.
- `fault` and `ok` status colors (AA in both themes; contrast check now covers 52 pairs).
- Optional `amo-ui.js` (progressive enhancement): accent fill on range tracks in Chromium/WebKit.
- `.amo-grid` collapses to `--cols-sm` (default 1) below 760px.
- Docs: shared shell (theme/accent switch built from `.amo-segmented`), Primitives and Forms pages, every demo has copyable HTML.

### Foundations
- `tokens/tokens.json` as the single source of truth; `npm run build` generates `src/css/tokens.css` and `dist/amo-ui.css`.
- Theme colors compile to `light-dark()`: `[data-theme]` and `.amo-inverse` flip any subtree, not just the page.
- Accent presets via `[data-accent]`: `acid` (default), `signal`, `cobalt`. Each has `accent`, `accent-deep`, `on-accent`, `accent-text` (AA on paper) and `focus`.
- `npm run contrast` checks 44 theme × accent pairs against WCAG 2.2 AA.
- CSS: reset, type scale (display → micro), layout (grid, rail layout, section headers, inverse), patterns (checker, stripes, hatch, dots, grid paper, quarter mark, block), utilities.
- Docs: foundations page with live token sheet, measured contrast, type specimen and width-axis playground.
