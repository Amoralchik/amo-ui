import type { ThemeOptions } from "../../src/theme-state";

/** For ThemeProvider in main.tsx and for themeScript() in vite.config.ts, which writes it into index.html. */
export const themeOptions: ThemeOptions = { storageKey: "amo-docs-theme" };
