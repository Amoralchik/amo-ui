# Fonts

AMO/UI uses Archivo for text and JetBrains Mono for labels and code. `amo-ui/fonts.css` loads both from Google, which means a request to a third party on every visit. To avoid that, serve them yourself. Without either, text falls back to the system's fonts.

Archivo needs its **width axis**: headings are set slightly condensed. A file with weights only still works, but headings come out wider.

## With a bundler

```sh
npm install @fontsource-variable/archivo @fontsource-variable/jetbrains-mono
```

```css
/* src/index.css */
@import "amo-ui/styles.css";
@import "@fontsource-variable/archivo/wdth.css";
@import "@fontsource-variable/jetbrains-mono";

:root {
  --amo-font-display: "Archivo Variable", "Arial Narrow", system-ui, sans-serif;
  --amo-font-body: "Archivo Variable", system-ui, sans-serif;
  --amo-font-mono: "JetBrains Mono Variable", ui-monospace, monospace;
}
```

Take `wdth.css`: it has both the width and the weight axis. The package's default file has weights only. The `:root` block is needed because Fontsource names its fonts "… Variable".

## With Next.js

`next/font` downloads the files when you build and serves them from your domain:

```tsx
import { Archivo, JetBrains_Mono } from "next/font/google";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

// <html className={`${archivo.variable} ${mono.variable}`}>
```

```css
:root {
  --amo-font-display: var(--font-archivo), system-ui, sans-serif;
  --amo-font-body: var(--font-archivo), system-ui, sans-serif;
  --amo-font-mono: var(--font-jetbrains), ui-monospace, monospace;
}
```

## By hand

Put the two files next to your stylesheet. With the names AMO/UI already uses, nothing else changes:

```css
@font-face {
  font-family: "Archivo";
  src: url("archivo-latin-wdth-normal.woff2") format("woff2");
  font-weight: 100 900;
  font-stretch: 62% 125%;
  font-display: swap;
}
@font-face {
  font-family: "JetBrains Mono";
  src: url("jetbrains-mono-latin-wght-normal.woff2") format("woff2");
  font-weight: 100 800;
  font-display: swap;
}
```

You find both files in the `files` folder of the packages above. Archivo has no Cyrillic, Greek or Arabic letters. For those languages set `--amo-font-display` and `--amo-font-body` to a font that does.
