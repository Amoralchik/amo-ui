import { createElement, type ComponentType } from "react";
import { ToastProvider } from "amo-ui";

const modules = import.meta.glob<{ default: ComponentType }>("../docs/src/examples/**/*.tsx", { eager: true });

/** Every docs example as ["button/Variants", element]. The docs app puts a ToastProvider around them too. */
export const examples = Object.entries(modules).map(([path, { default: Example }]) => [
  path.replace("../docs/src/examples/", "").replace(".tsx", ""),
  createElement(ToastProvider, null, createElement(Example)),
] as const);
