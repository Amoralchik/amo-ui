# Your own tokens, and a `.dark` class

Your app already has colors, and maybe a `.dark` class on `<html>`. You don't have to change either: point AMO/UI's tokens at yours.

This example starts from the finished [Vite and Tailwind](vite-tailwind.md) project and uses the variable names of shadcn/ui.

```css
/* src/index.css */
@layer theme, base, amo, components, utilities;
@import "tailwindcss";
@import "amo-ui/core.css";
@import "amo-ui/tailwind.css";

@custom-variant dark (&:is(.dark *));

/* Yours, as they were. */
:root {
  --background: #fafaf7;
  --card: #ffffff;
  --foreground: #1c1a17;
  --muted: #f0eee8;
  --muted-foreground: #6a655c;
  --border: #dedad0;
  --input: #8a8478;
  --primary: #5b3df5;
  --primary-foreground: #ffffff;
  --ring: #5b3df5;
}
.dark {
  --background: #14130f;
  --card: #1d1b17;
  --foreground: #f2efe8;
  --muted: #26241f;
  --muted-foreground: #a39d90;
  --border: #34312a;
  --input: #7d776a;
  --primary: #a594ff;
  --primary-foreground: #14130f;
  --ring: #a594ff;
}

/* 1. Tell the browser, and AMO/UI, which scheme is on. */
:root { color-scheme: light; }
.dark { color-scheme: dark; }

/* 2. Point the tokens at yours. */
:root, .dark {
  --amo-paper: var(--background);
  --amo-paper-2: var(--muted);
  --amo-surface: var(--card);
  --amo-surface-raised: var(--card);
  --amo-ink: var(--foreground);
  --amo-ink-2: var(--foreground);
  --amo-ink-3: var(--muted-foreground);
  --amo-line: var(--border);
  --amo-line-strong: var(--input);
  --amo-accent: var(--primary);
  --amo-accent-deep: var(--primary);
  --amo-on-accent: var(--primary-foreground);
  --amo-accent-text: var(--primary);
  --amo-focus: var(--ring);
}

body { background: var(--background); color: var(--foreground); }
```

## Why it looks like this

- **`color-scheme` is the switch.** Every AMO/UI color follows it, so `.dark { color-scheme: dark }` is all the class needs. Write the `:root` line too: without it the components follow the system setting, and turn dark on a light page.
- **Map on `:root, .dark`, not only on `:root`.** A variable made from another one gets its value where it is declared. With `.dark` on `<html>` both are the same element, but a `.dark` section further down needs its own copy.
- **Your rules win without `!important`,** because they are outside any layer.
- **Anything you leave out keeps its default:** status colors, `paper-3`, fonts, sizes.

## Dark areas on a light page

`<Theme inverse>` and `<Theme theme="dark">` switch AMO/UI's colors, but the mapped ones are now yours, and those follow your class. So give such an area both:

```tsx
// src/App.tsx
import { Button, Theme } from "amo-ui";

export default function App() {
  return (
    <main className="mx-auto grid max-w-xl gap-6 p-8">
      <h1 className="font-display text-4xl font-extrabold">Deploys</h1>
      <Button variant="accent">Deploy</Button>
      <Theme inverse className="dark bg-paper p-4 text-ink">A dark panel in your colors.</Theme>
    </main>
  );
}
```

## The minimum

If you map only a few, take these:

| Token | What it colors |
|---|---|
| `--amo-paper`, `--amo-surface` | The page; cards, tables and fields |
| `--amo-ink`, `--amo-ink-3` | Text; labels and placeholders |
| `--amo-line`, `--amo-line-strong` | Hairlines; outlines of buttons, fields and panels |
| `--amo-accent`, `--amo-on-accent` | Accent fills and the text on them |
| `--amo-accent-text`, `--amo-focus` | The accent as text; the focus ring |

Check the contrast of your own colors: text needs 4.5:1, and outlines and the focus ring 3:1. If your `--border` is faint, as in shadcn/ui, don't use it for `--amo-line-strong`.

`data-accent`, `<Theme accent>` and `<ThemeProvider>` set the accent tokens themselves, so on those elements they replace your mapping. [`contract.json`](../../tokens/contract.json) lists everything you may set, including fonts, border widths and hover.
