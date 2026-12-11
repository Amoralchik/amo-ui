# Changelog

## 0.1.0 — unreleased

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
