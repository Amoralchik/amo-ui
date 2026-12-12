import { createElement, type ComponentType } from "react";
import { ThemeProvider, ToastProvider } from "amo-ui";

const modules = import.meta.glob<{ default: ComponentType }>("../docs/src/examples/**/*.tsx", { eager: true });

/** Every docs example as ["button/Variants", element]. The docs app puts the two providers around them too. */
export const examples = Object.entries(modules).map(([path, { default: Example }]) => [
  path.replace("../docs/src/examples/", "").replace(".tsx", ""),
  createElement(ThemeProvider, { storageKey: null }, createElement(ToastProvider, null, createElement(Example))),
] as const);
