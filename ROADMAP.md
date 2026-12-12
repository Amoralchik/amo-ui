# Roadmap

## Next: full coverage, shaped by the Rem dashboard

Goal: every component people reach for in shadcn/ui, in the AMO/UI voice, still with zero runtime
dependencies. The Rem dashboard (rem.amochi.dev) is the test case: a dense analytics workspace
with a sidebar rail, filters, menus, sheets, tables and many small charts.

Already covered: Alert, Breadcrumb, Button, Button Group, Card, Checkbox, Code Block, Command,
Dialog, Field, Input, Input Group, Kbd, Native Select, Pagination, Progress, Radio Group, Slider
(Range), Spinner, Switch, Table, Tabs, Textarea, Toast, Tooltip, Typography, Separator (Divider).

Slices, in build order. Each ships with docs, examples and a contrast check.

1. ✓ **Overlays.** One positioning helper on the native Popover API (top layer, light dismiss, Esc),
   then: Popover, Dropdown Menu (keyboard roving, checkbox and radio items), Context Menu,
   Hover Card, Select (custom listbox), Combobox, Sheet / Drawer, Alert Dialog.
2. ✓ **Display and disclosure.** Accordion, Collapsible, Avatar (+ group), Badge, Skeleton, Empty,
   Item, Aspect Ratio, Scroll Area, Toggle, Toggle Group.
3. ✓ **App shell.** Sidebar (sections, collapse to a rail, sheet on mobile), Page Header, Resizable,
   Navigation Menu, Menubar. The Rem rail is the reference.
4. ✓ **Charts, no chart library.** SVG Line / Area, Bar, Horizontal Bars, Sparkline, Donut, Heatmap
   (weekday × hour), Histogram, with a shared axis, legend and tooltip. Stat gains a sparkline and
   a period delta. Rem's trend, share and heatmap cards are the reference.
5. ✓ **Dates and codes.** Calendar, Date Picker, Range Picker (7d / 30d / custom), Input OTP.
6. ✓ **Data table.** Table with a column visibility menu, row selection, filter, CSV export hook and
   pagination; Carousel.
7. ✓ **Conversation.** Message, Bubble, Message Scroller, Attachment, Trace, Questionnaire, for the
   Rem Ask panel.
8. ✓ **Direction.** An RTL pass over every component.

## Done: gaps found by moving amochi.dev onto AMO/UI

amochi.dev is 8 prerendered pages (TSX → static HTML, no client React). Everything below is
something the site had to build in its own CSS or script. Each one is a candidate for the library.

Done:

- **Custom accents.** `<Theme accent="#hex">` and `accentStyle(hex)` derive the full, AA-checked
  token set from any colour.
- **TopBar without hydration** → `amo-ui/enhance`. **Nav alignment** → `navAlign="end"`.
- **Index row** → `IndexList` / `IndexRow`. **Strong rule grid** → `ruled="strong"`.
- **SpecCard caption** → `barcodeCaption`. **Terminal spans** → `TerminalComment`, `TerminalGlyph`.
- **Numbered steps** → `Steps`. **Poster footer** → `SiteFooter`. **Large card** → `Card size="lg"`.
- **Inline code** turned out to be styled already (the reset covers `<code>`); the site rule was redundant.

Still open:

- **Hero composition.** Rail + giant title + spec card + framed shot is site CSS. Probably stays
  site-specific, but a documented recipe on the Poster page would help the next site.

The original list, for reference:

1. **TopBar without hydration.** The menu toggle is React state, so a prerendered page gets a dead
   button. The site wires it up in a 15-line script. Options: ship that script as
   `amo-ui/enhance` (vanilla, opt-in), or render the menu as `<details>` so it works with no JS.
2. **TopBar nav alignment.** The nav sits next to the brand; the site wants it pushed right, next
   to the actions. Add `navAlign="start" | "end"`.
3. **Index row.** The project list (number, giant name, text, thumbnail, arrow; the row fills with
   its own accent on hover) is the site's main pattern and is all site CSS. A `IndexList` /
   `IndexRow` component with a per-row `accent`.
4. **Strong rule grid.** `.amo-rule-grid` only does hairlines; the site needs 2px ink rules
   (feature grid, archive). Add `.amo-rule-grid--strong` / `<AutoGrid ruled="strong">`.
5. **SpecCard barcode caption.** The card prints the barcode seed under the bars with no way to
   set the right-hand label ("V.1", "MV3"). The site hides the built-in barcode and renders its
   own. Add `barcodeCaption`.
6. **Terminal inline spans.** Comments after a command (`npm run dev  # :5188`) and accent glyphs
   inside output lines need site classes. Export `Terminal.Comment` and `Terminal.Glyph`.
7. **Numbered steps.** A ruled `01 / 02 / 03` ordered list. Small, used on five pages.
8. **Poster footer.** Giant wordmark in the accent, mono link row, ticker strip. Every page has it.
9. **Large link card.** The big contact/install CTAs are `Card` with four overrides (title size,
   2px border, centred corner glyph, padding). A `size="lg"` card would cover it.
10. **Inline code style.** The library styles `<kbd>` (via `Kbd`) but not inline `<code>` in prose.
11. **Hero composition.** Rail + giant title + spec card + framed shot is site CSS. Probably stays
    site-specific, but a documented recipe on the Poster page would help the next site.
