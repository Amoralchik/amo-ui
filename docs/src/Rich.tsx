import { Fragment, type ReactNode } from "react";
import { Link } from "amo-ui";

/** The few marks that page texts and doc comments use: `code`, **bold** and [links](url). */
export function Rich({ children }: { children: string }): ReactNode {
  return children.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
    if (part[0] === "`") return <code key={i}>{part.slice(1, -1)}</code>;
    if (part[0] === "*") return <b key={i}>{part.slice(2, -2)}</b>;
    const [, text, href] = /^\[(.+)\]\((.+)\)$/.exec(part)!;
    return <Link key={i} href={href!}>{text}</Link>;
  });
}
