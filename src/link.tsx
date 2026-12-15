import { createContext, useContext, type ComponentPropsWithRef, type ReactNode } from "react";

// Apart from the labels, so a page that only needs a Button doesn't load every string.

/** What a link is rendered with: `href`, `className`, `children` and any other `<a>` prop, `ref` included. */
export interface NavLinkRenderProps extends Omit<ComponentPropsWithRef<"a">, "href" | "className" | "children"> {
  /** Where it leads. */
  href: string;
  /** Put it on your link. */
  className: string;
  /** The content. */
  children?: ReactNode;
}
/** Render your router's link (Next, React Router…). Pass every prop on. Default: a plain `<a>`. */
export type RenderLink = (props: NavLinkRenderProps) => ReactNode;

/** Links a router can't follow: other sites, mailto:, downloads, new tabs, and anchors on this page. */
const isPlain = ({ href, target, download }: NavLinkRenderProps) =>
  /^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(href) || (target !== undefined && target !== "_self") || (download !== undefined && download !== false);

const plainLink: RenderLink = (props) => <a {...props} />;

/** @internal The app's link, with a plain `<a>` for links its router can't follow. */
export const guardLink = (render: RenderLink): RenderLink => (props) => (isPlain(props) ? plainLink(props) : render(props));

/** @internal */
export const LinkContext = /* @__PURE__ */ createContext<RenderLink>(plainLink);

/** @internal A component's own `renderLink`, else the provider's, else a plain `<a>`. */
export function useLink(own?: RenderLink): RenderLink {
  const shared = useContext(LinkContext);
  return own ?? shared;
}
