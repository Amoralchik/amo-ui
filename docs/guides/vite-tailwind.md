# Vite and Tailwind 4

From an empty project:

```sh
npm create vite@latest my-app -- --template react-ts
cd my-app
npm install tailwindcss @tailwindcss/vite
```

Then [install AMO/UI](../../README.md#install--use).

## 1. Configure Vite

```ts
// vite.config.ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5", "ios17.5"] },
});
```

Don't leave out `cssTarget`. For older browsers Vite rewrites `light-dark()`, and then dark panels on a light page turn light. It happens only in the production build, so you won't see it in `npm run dev`.

## 2. Import the styles

```css
/* src/index.css */
@layer theme, base, amo, components, utilities;
@import "tailwindcss";
@import "amo-ui/core.css";
@import "amo-ui/tailwind.css";

body {
  background: var(--amo-paper);
  color: var(--amo-ink);
  font-family: var(--amo-font-body);
}
```

- **The first line sets who wins.** Tailwind's reset is weaker than the components, and your utilities are stronger: `className="px-2"` on a `Button` works.
- **`core.css`** has the tokens and components, without styles for your own elements.
- **`tailwind.css`** turns the tokens into utilities. It holds no rules of its own, so it adds nothing you don't use.

## 3. Use both

```tsx
// src/App.tsx
import { Button, Theme } from "amo-ui";

export default function App() {
  return (
    <main className="mx-auto grid max-w-xl gap-6 p-8">
      <h1 className="font-display text-4xl font-extrabold">Deploys</h1>
      <p className="text-ink-2">Utilities and components share one palette.</p>
      <Button variant="accent" className="px-2">Deploy</Button>
      <Theme inverse accent="signal" className="border border-line-strong bg-paper p-4 text-ink">
        <p>The utilities follow the theme and accent they are in.</p>
        <span className="bg-amo-accent px-2 text-on-accent">New</span>
      </Theme>
    </main>
  );
}
```

## The utilities

| Tokens | Utilities, shown with `bg-` or `text-`; any color utility works |
|---|---|
| Surfaces | `bg-paper` `bg-paper-2` `bg-paper-3` `bg-surface` `bg-surface-raised` |
| Text | `text-ink` `text-ink-2` `text-ink-3` |
| Lines | `border-line` `border-line-strong` |
| Status | `text-ok` `text-warn` `text-fault` `text-on-status` |
| Accent | `bg-amo-accent` `bg-amo-accent-deep` `text-on-accent` `text-amo-accent-text` `outline-amo-focus` |
| Fonts | `font-display` `font-body` `font-amo-mono` |

The accent has a prefix because shadcn/ui projects use `accent` for a grey hover fill, and the mono font because `font-mono` is Tailwind's own. The colors already switch between light and dark, so they rarely need `dark:`.

If you do use `dark:` with AMO/UI's `data-theme`, add this to your CSS. It follows the attribute, and the system setting where there is none:

```css
@custom-variant dark {
  &:where([data-theme="dark"], [data-theme="dark"] *) { @slot; }
  @media (prefers-color-scheme: dark) {
    &:where(:not([data-theme], [data-theme] *)) { @slot; }
  }
}
```

## Without Tailwind

Skip the plugin and the CSS above, and import `amo-ui/styles.css` in `src/main.tsx` instead. Keep `cssTarget`.

Next: [your own colors](own-tokens.md), [fonts](fonts.md), or [saving the theme](../../README.md#theme-state).
