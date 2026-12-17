# AGENTS.md

Notes for AI coding agents working in this repository: **AMO/UI**, a
TypeScript React component library and its docs site. GitHub:
`Amoralchik/amo-ui`.

How it should look is in [`DESIGN.md`](DESIGN.md). Read it before you touch
CSS, tokens or a demo.

## Commands

| What                                      | Command                                                      |
| ----------------------------------------- | ------------------------------------------------------------ |
| Docs site, the dev loop (Vite, :5318)     | `npm run dev`                                                |
| Regenerate `tokens.css`, `dist/*.css`     | `npm run css`                                                |
| Typecheck (library, docs, tests)          | `npm run typecheck`                                          |
| WCAG contrast, every skin, theme, accent  | `npm run contrast`                                           |
| Component tests (Vitest, jsdom)           | `npm test`, or `npx vitest` to watch                         |
| Screenshots and on-screen contrast        | `npm run test:visual` (needs Docker)                         |
| Accept new screenshots                    | `npm run test:visual -- --update-snapshots`                  |
| Install and import the packed tarball     | `npm run smoke` (after a build)                              |
| Follow the setup guides in empty projects | `npm run guides` (after a build; needs network and Docker)   |
| Gzipped sizes                             | `npm run size` (after a build)                               |
| Build the library                         | `npm run build` → `dist/` (JS, `.d.ts`, CSS)                 |
| Build the docs                            | `npm run build:docs` → `docs-dist/`                          |
| **Is this green?**                        | `npm run check` (typecheck → contrast → test → build)        |

- CI runs `check`, `smoke` and `test:visual` on every pull request and posts the
  sizes as a comment. There is no linter or formatter; don't add one unless asked.
- `check` does not build the docs or run the screenshots. Run `test:visual` when
  you change CSS, tokens or `docs/`. Look at new screenshots before you accept them.
- Port 5318 is strict: if it is taken, Vite fails instead of moving.
- `npm install` runs a full build through `prepare`.
- `npm run guides` is not in CI. Run it when you change a guide: a code block that starts
  with a file name in a comment is written to that file, and `sh` blocks are run.
- `dist/`, `docs-dist/` and `guides-dist/` are gitignored. Never edit or commit them.

## Repo shape

```
tokens/tokens.json      source of truth for design tokens
tokens/contract.json    the tokens a skin may set: public API
src/styles/             tokens.css (generated), base layers, components/*.css
src/styles/skins/       editorial.css (generated), workspace.css
src/styles/tailwind.css the tokens as Tailwind utilities (generated)
src/components/*.tsx    React components, one file per group
src/index.ts            public API: every export is listed by hand
src/labels.ts           every word the components show or read out: AmoLabels and `en`
src/locales/            uk.ts, ru.ts: each its own entry point
src/link.tsx            useLink(): the app's router link, or a plain <a>
src/format.ts           number formatting, and the default locale
src/enhance.ts          second entry point: vanilla JS for pages without React
src/test-setup.ts       third entry point: jsdom stand-ins for tests, ours and apps'
src/shell-state.ts      what AppShell and Sidebar remember, and their pre-paint script as a string
src/chords.ts           useChords(), and isKey() / isTyping() for every page-wide shortcut
src/command-search.ts   filterCommands() and the marks in labels: words, accents, ranking
src/time-zone.ts        todayIn(), rangeBounds(): calendar days in another zone
src/utils.ts            cx, vars, space, px, RTL helpers, seededRandom
src/chart-math.ts       ticks, durations, aligned periods: the numbers behind Chart.tsx
src/position.ts         place(): floating placement, shared by all overlays
src/layer.ts            useLayer(): top layer, outside clicks, Esc; withTrigger()
src/color.ts            hex ↔ hue, saturation, brightness, for the color editor
src/accent.ts           any hex → AA-checked accent tokens
src/unsaved.ts          the sections of <UnsavedChanges>, and useUnsavedGuard()
src/draft.ts            useDraft(): saved, edited, and whether they differ
src/toast-store.ts      toast(): one list for the whole page, shown by ToastProvider
src/toast-host.ts       where toasts render: <body>, or the open modal dialog
src/theme-state.ts      saved theme: format, painting, and the inline script as a string
src/theme-script.ts     fourth entry point: themeScript(), no React
docs/src/components/    one entry per component: the texts of its page, as data without JSX
docs/src/pages/         Foundations, Components (the index), Skins and Poster
docs/src/ComponentPage.tsx  the layout of a component page
docs/src/markdown.ts    the same entries as Markdown and as prompts for AI agents
docs/build/             api.ts reads props and doc comments out of src/; plugin.ts gives them to the docs
docs/guides/            setup guides; their code blocks are built by scripts/guides.mjs
docs/src/examples/      demos, each rendered *and* shown as source
tests/                  component tests; every docs example is server-rendered,
                        hydrated and checked with axe automatically
tests/visual/           Playwright: Poster screenshots, contrast on every docs page
scripts/                css build, contrast, .d.ts fix-up, smoke, size, release notes
```

The CSS is a product of its own: plain HTML can use `amo-*` classes without
React. Components are thin typed wrappers, so looks live in CSS. Inline styles
only pass custom properties (through `vars()`) and computed sizes or positions.

The docs import `amo-ui` through an alias to `src/index.ts` and load
`src/styles/index.css` directly, so they always show the source, not `dist/`.

## Conventions that will bite you

### Package

- **Zero runtime dependencies.** React 19 is a peer. Ask before adding any
  dependency; charts, dates, positioning and markdown are hand-written on
  purpose.
- `src/enhance.ts` imports nothing, React included. It must stay safe beside
  hydrated components: it skips anything marked `data-amo-live`.
- Relative imports in `src/` have **no extension**. `scripts/fix-dts.mjs` adds
  `.js` to the emitted types.
- TypeScript is strict, with `noUncheckedIndexedAccess`, `noUnusedLocals` and
  `verbatimModuleSyntax`: use `import type` / `type` for types.

### Tokens and CSS

- **Never edit `src/styles/tokens.css`, `tailwind.css` or `skins/editorial.css`.** Edit
  `tokens/tokens.json` or `contract.json`, run `npm run css`, and commit all. A `[light, dark]` array compiles to
  `light-dark()`. The dev server does not watch `tokens.json`.
- A new stylesheet must be added to `src/styles/index.css` as
  `@import url("./components/x.css") layer(amo.components);`. The build fails on
  a line written differently, but a missing line just ships nothing.
- `light-dark()` must reach the browser as written. Keep `build.cssTarget` in
  `vite.config.ts`: with Vite's default, nested dark areas turn light, and only
  in the built docs. `tests/visual/schemes.spec.ts` guards it.
- Every rule lives in a cascade layer, so layer order beats specificity: nothing
  in `layout.css` (`amo.base`) can override a component. Put a rule that adjusts
  a component in that component's file.
- **Bare elements are styled only in `reset.css`, which `core.css` leaves out.**
  A component must look right without it, also next to Tailwind's reset. Give
  parts you render an `amo-*` class and `base.css` covers box sizing, margins,
  fonts and focus. An unclassed part has to be added to the lists there. Set
  what you need instead of relying on browser defaults (a dialog's
  `margin: auto`, a button's padding).
- Some values are repeated in code and nothing checks them. Change them together:
  - space scale ↔ `SpaceKey` in `src/utils.ts`
  - accent presets ↔ `Accent` and `ACCENTS` in `src/components/Theme.tsx`, and
    the accent switcher in `docs/src/App.tsx`
  - paper and ink hexes ↔ the constants at the top of `src/accent.ts`, and `PAPER` in
    `src/theme-state.ts`
  - the 900px shell breakpoint ↔ `SHELL_MOBILE_QUERY` and `shell.css`
- **Skins set tokens, never `.amo-*` rules**, and only those in `contract.json`.
  Renaming one is a breaking change. Components read surfaces as
  `var(--amo-surface, var(--amo-paper))` (what floats: `--amo-surface-raised`),
  control outlines as
  `var(--amo-control-border-color, var(--amo-line-strong))`, and heading type as
  `var(--amo-heading-weight, 800)`. Keep the fallback in the rule: a default on
  `:root` would stop following nested themes and accent blocks.
- **No fixed control heights, paddings or field text sizes in component CSS.** Use
  `--amo-control-h` (`-xs`, `-sm`, `-lg`), `--amo-control-px` / `-py`,
  `--amo-control-fs` and `--amo-box-*`, with `calc()` for a size in between. If the
  result can be under 44px on touch, wrap it in `max(…, var(--amo-control-min))`.
  `density` in `tokens.json` remaps them; `tests/visual/density.spec.ts` measures
  the result.
- Hover motion goes through `--amo-hover-lift` and `--amo-hover-invert`, so
  `data-amo-hover` reaches it.
- **A variable made from other variables is resolved where it is declared**, then
  inherited as a finished value. If it uses an accent or surface token, declare it
  on `[data-accent]` and the other scopes too, like the block in `chart-colors.css`, or
  resolve it in the rule. `tests/visual/accents.spec.ts` covers the chart ones.
- Chart and heatmap colors live in `src/styles/chart-colors.css` (tokens layer, so
  skins can set them; they are in `contract.json`), not in `tokens.json`. Their
  order is checked for color-blind separation: don't reorder them or swap single
  values. The accent heat ramp stays in `chart.css`, where `npm run contrast` reads it.
- `npm run contrast` only reads `tokens.json` and the skins. It cannot see colors written in
  component CSS, so check those pairs yourself, in both themes.
- Class names: `amo-block`, `amo-block__part`, `amo-block--modifier`, and
  `is-state` for a few states. Prefer styling real attributes
  (`[aria-current]`, `[aria-invalid]`, `:disabled`).
- Custom properties: `--amo-*` is a token, `--name` is a knob callers may set
  (`--panel-pad`), `--_name` is private to the rule.
  The exceptions are `--amo-available-*`, `--amo-anchor-*` and `--amo-transform-origin`: `place()`
  writes them on the floating element for CSS to read. They are not tokens and go in no skin.
- `d-*` (docs shell) and `p-*` (Poster page) classes never go into `src/`.

- `paintTheme()` and the `SCRIPT` string in `src/theme-state.ts` must do the same.
  `tests/theme.test.tsx` compares them. No contrast logic in the string: the provider
  saves finished colors. Nothing compiles it, so write old syntax, and no `<`. The same
  goes for `SHELL_SCRIPT` in `src/shell-state.ts`, which does what AppShell and Sidebar do on mount.

### Components

- Follow the pattern in `src/components/Button.tsx`: props extend
  `ComponentPropsWithRef<"tag">`, `ref` is a normal prop (no `forwardRef`),
  `className` goes last through `cx()`, and the remaining props are spread onto
  the root element.
- Stateful parts work controlled and uncontrolled (`value` / `defaultValue` /
  `onChange`, `open` / `onOpenChange`).
- Form controls call `useFieldProps()` so `Field` can wire id, description and
  error.
- Links go through `useLink()`, never a bare `<a href>`. Never import a router.
- **No words in a component**, `aria-label`s included. Add them to `AmoLabels`, `en`
  and every file in `src/locales/`, and read them with `useWords()`. A string with
  a number or name in it is a function. Order: prop, provider, English.
- Numbers, dates and sorting use the `locale` from `useWords()`.
- Reuse `useLayer()` and `place()` for anything that floats, `useTip()` for hints, and native
  `<dialog>` for modals. Don't write a second positioning or dismiss routine.
- Doc comments on exports and props are the editor docs users see, and the "API reference"
  of the docs. Write them for users, and mark shared internals `@internal`. Every prop needs one:
  `tests/docs.test.tsx` fails without it.

### Server rendering

Components must render with `renderToStaticMarkup`. Don't touch `window`,
`document`, `matchMedia` or `localStorage` while rendering: read them in effects
or handlers, and wrap storage in `try/catch`. Use `useId()` for ids and
`seededRandom()` for generated patterns, never `Math.random()`, or markup won't
match on hydration.

### Right to left

Every component works under `dir="rtl"`. Keep it that way:

- Use logical CSS (`margin-inline-start`, `inset-inline-end`,
  `text-align: start`). Physical sides only where the API says `left` / `right`,
  or for symmetric glyphs.
- Multiply horizontal translations and gradient angles by `var(--amo-dir)`, and
  flip arrow glyphs with `amo-mirror`.
- Read arrow keys with `inlineKey(e)`, not `e.key`.
- Wrap signed values in `isolate()`, so "+8%" keeps its sign in front.
- Uppercase display text uses `max(<line-height>, var(--amo-lh-min))`, so Arabic
  headings aren't clipped.

### Accessibility

WCAG 2.2 AA in both themes and every accent. Use real elements first, then the
matching ARIA pattern with its full keyboard behavior. Icon-only buttons need a
name (`IconButton` requires `label`). Decoration is `aria-hidden`. Motion
respects `prefers-reduced-motion`.

### Tests

- Write one when you add or fix behavior: keyboard, focus, dismissing, controlled
  state, data logic. Looks are covered by the screenshots.
- Query by role and name, and drive with `user-event`. Any `console.error` fails
  the test. `expectAccessible()` runs axe; call it with the overlay open.
- Wide content scrolls in its own frame, never the page. `tests/visual/phone.spec.ts`
  checks every docs page at 390px. Component pages are in `tests/visual/pages.ts` by themselves.
- A new component goes on a page in `tests/provider.test.tsx`, with Cyrillic content.
  That test fails on English in text or spoken attributes, and on unused labels.
- jsdom has no layout and `src/test-setup.ts` only imitates dialogs and popovers.
  For focus, Esc or top-layer behavior, check a real browser too.
- Esc belongs to the newest layer. A layer must `preventDefault()` it, or the
  browser also closes the `<dialog>` around it. `useLayer()` does this.

## Adding or changing a component

A component isn't done until all of these are:

1. Component in the matching `src/components/*.tsx`, styles in the matching
   `src/styles/components/*.css`.
2. Component **and** its prop types exported from `src/index.ts`.
3. A demo in `docs/src/examples/<group>/<Name>.tsx`: default export, imports only
   from `amo-ui` and shared sample data. Readers copy this source, so keep it
   clean.
4. An entry in `docs/src/components/`: `lede`, `example`, `usage`, `parts` (what goes inside what),
   `variations`, `notes`, and the exports for `api`. The page, the sidebar, the search, the
   Markdown file, the prompts and the browser tests follow from it. Don't list props by hand.
5. The component table in `README.md`, and an entry in `CHANGELOG.md`.
6. `npm run check`, then look at it in the browser: light and dark, all three
   accents, both densities, LTR and RTL, phone width, keyboard only. The docs header has the
   switches.

For a change to tokens or shared CSS, also check `#/poster`. It puts every
group on one page and serves as the visual regression check.

## Releases

Not on npm: users install the tarball attached to a GitHub release. Before 1.0,
a minor version may change props or class names, and the changelog must say which.

- Bump `version` in `package.json` and the lockfile (`npm version <x> --no-git-tag-version`).
- Update the status line and install URL in `README.md`, the `BUILD` value in
  `docs/src/pages/Foundations.tsx`, and the `SYSTEM V.` label in
  `docs/src/App.tsx`.
- Date the `CHANGELOG.md` section: `## 0.2.0 — 2026-12-31`. It becomes the release notes.
- Commit, then push a tag `v<version>`. The Release workflow runs every check,
  stops if the versions above disagree, and publishes the release with
  `amo-ui-<version>.tgz` attached.

Committing, pushing, tagging and publishing happen only when asked.

## Other docs

- [`ROADMAP.md`](ROADMAP.md): what is built and what is still open.
- [`PROMPT.md`](PROMPT.md): the original brief. It explains intent, but some
  paths, names and values are out of date. Where it disagrees with the code, the
  code wins.
- A few comments still name old paths (`src/css`, `scripts/build.mjs`,
  `amo-ui.js`, `dist/amo-ui.css`). Trust the file tree.
