# Roadmap

## Gaps found by moving amochi.dev onto AMO/UI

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
