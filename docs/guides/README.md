# Setup guides

Each guide starts from an empty project and ends with a working page. Install AMO/UI first, as the [README](../../README.md#install--use) says. Release 0.1.0 is too old for these guides: it has no `core.css` or `tailwind.css` yet.

| Your app | Guide |
|---|---|
| Vite, with or without Tailwind 4 | [Vite and Tailwind](vite-tailwind.md) |
| Next.js App Router | [Next.js](nextjs.md) |
| Plain HTML, or a static site in any language | [Plain HTML](plain-html.md) |
| It has its own colors, or a `.dark` class (shadcn/ui and others) | [Your own tokens](own-tokens.md) |
| It is still on React 18 | [React 18](react-18.md) |
| No requests to Google Fonts | [Fonts](fonts.md) |

`npm run guides` in this repository builds a project from the code in every guide and checks it in a browser.
