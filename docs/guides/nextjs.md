# Next.js App Router

From an empty project, with the default answers (TypeScript and Tailwind):

```sh
npx create-next-app@latest my-app --yes
cd my-app
```

Then [install AMO/UI](../../README.md#install--use).

## 1. Set the browsers

Add this to `package.json`:

```json
{
  "browserslist": ["chrome >= 123", "edge >= 123", "firefox >= 120", "safari >= 17.5", "ios_saf >= 17.5"]
}
```

These are the oldest browsers AMO/UI supports. Without the list, Next.js rewrites `light-dark()` for older ones, and dark panels on a light page turn light.

## 2. Import the styles

```css
/* app/globals.css */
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

[Vite and Tailwind](vite-tailwind.md#the-utilities) explains the layers and lists the utilities. Without Tailwind, write `import "amo-ui/styles.css"` in `app/layout.tsx` instead.

## 3. Add the providers

Providers take functions, and those can't come from a server component. So they get their own file:

```tsx
// app/providers.tsx
"use client";

import { AmoProvider, ThemeProvider, ToastProvider, type RenderLink } from "amo-ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { themeOptions } from "./theme";

const renderLink: RenderLink = ({ href, ...rest }) => <Link href={href} {...rest} />;

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AmoProvider renderLink={renderLink}>
      <ThemeProvider {...themeOptions}>
        <ToastProvider>{children}</ToastProvider>
      </ThemeProvider>
    </AmoProvider>
  );
}
```

```ts
// app/theme.ts
import type { ThemeOptions } from "amo-ui";

export const themeOptions: ThemeOptions = { storageKey: "my-app-theme", defaultAccent: "cobalt" };
```

## 4. Paint the saved theme first

The script in `<head>` applies the saved theme before the page shows, so it doesn't flash. `suppressHydrationWarning` is needed because the script changes `<html>` before React sees it.

```tsx
// app/layout.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { themeScript } from "amo-ui/theme-script";
import "./globals.css";
import { Providers } from "./providers";
import { themeOptions } from "./theme";

export const metadata: Metadata = { title: "My app" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript(themeOptions) }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

## 5. Build a page

Pages stay server components. Only what reacts to clicks needs `"use client"`:

```tsx
// app/actions.tsx
"use client";

import { Button, Cluster, toast, useTheme } from "amo-ui";

export function Actions() {
  const { setTheme } = useTheme();
  return (
    <Cluster gap={3}>
      <Button variant="accent" onClick={() => toast.ok("Deployed")}>Deploy</Button>
      <Button onClick={() => setTheme("dark")}>Dark</Button>
    </Cluster>
  );
}
```

```tsx
// app/page.tsx
import { Theme } from "amo-ui";
import { Actions } from "./actions";

export default function Page() {
  return (
    <main className="mx-auto grid max-w-xl gap-6 p-8">
      <h1 className="font-display text-4xl font-extrabold">Deploys</h1>
      <Actions />
      <Theme inverse className="bg-paper p-4 text-ink">A dark panel, from the server.</Theme>
    </main>
  );
}
```

## What works where

- **Server components** can render every AMO/UI component, with text, numbers and elements as props.
- **Functions as props** need a file with `"use client"`: `onClick`, `renderLink`, table columns with `render`.
- **Functions from `amo-ui`** can't be called in a server component: `toast()`, `accentStyle()`, `readTableParams()`, `cx()`. For a custom accent there, render `<Theme accent="#7d97ff">`.
- **`amo-ui/theme-script`** is made for the server.

Next: [your own colors](own-tokens.md) or [fonts](fonts.md).
