# AMO/UI

A technical-editorial UI system. **Huge type. Tiny metadata. One loud accent.**
It uses plain CSS with zero dependencies, supports light and dark, and ships three accents.

> Status: **0.1 — foundations, primitives and forms.** Containers, navigation, feedback and data come next (see [PROMPT.md](PROMPT.md)).

## Use it

```html
<!-- fonts (optional, or self-host Archivo + JetBrains Mono) -->
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=JetBrains+Mono:wght@400;500;700&display=swap">
<link rel="stylesheet" href="dist/amo-ui.css">
<script src="dist/amo-ui.js" defer></script> <!-- optional polish -->

<html data-accent="signal" data-theme="dark"> <!-- both optional -->
```

There's no build step for consumers. During development you can link `src/css/index.css` directly.

## Theming

| Attribute / class | Effect | Scope |
|---|---|---|
| *(nothing)* | Follows the OS light/dark setting | — |
| `data-theme="light"` / `"dark"` | Forces a scheme | that element and its subtree |
| `class="amo-inverse"` | A dark panel inside a light page (or the reverse) | subtree |
| `data-accent="acid"` / `"signal"` / `"cobalt"` | Swaps the accent | subtree |

Every theme color is a `light-dark()` pair, so the scheme flips per subtree and needs no duplicate rules.

Accent tokens:

| Token | Use |
|---|---|
| `--amo-accent` | Fills and blocks |
| `--amo-on-accent` | Text on an accent fill |
| `--amo-accent-text` | Accent used as text on paper (AA-safe in each theme) |
| `--amo-focus` | Focus ring |

## Develop

```sh
npm run build      # tokens.json → src/css/tokens.css, src/css/* → dist/amo-ui.css
npm run contrast   # WCAG check for every theme × accent pair (exits 1 on failure)
npm run dev        # serve on :5318, then open /docs/
```

Edit `tokens/tokens.json`, never `src/css/tokens.css` (it is generated).

## Layout of the repo

```
tokens/tokens.json   single source of truth
src/css/             tokens (generated), reset, type, layout, patterns, utilities
dist/                bundled amo-ui.css + fonts.css
docs/                the docs site (foundations page for now)
scripts/             build + contrast check, no dependencies
```

## Rules of the system

- Radius is **0**. The only curves are quarter-circles and arcs.
- Elevation is a **hard offset shadow**, never blur.
- **One accent per view.** It's a fill, never a tint.
- Headlines use Archivo 800–900, slightly condensed, with tight leading. Metadata uses JetBrains Mono at 11–12px, uppercase.
- Patterns are decorative, so mark them `aria-hidden="true"`.

MIT © Vitalii Piven — [amochi.dev](https://amochi.dev)
