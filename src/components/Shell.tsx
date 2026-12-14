import {
  Children, cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo,
  useRef, useState, useSyncExternalStore,
  type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactElement,
  type ReactNode,
} from "react";
import { isKey, isTyping } from "../chords";
import { SHELL_SCRIPT, readFolds, readStore, writeStore, type Folds } from "../shell-state";
import { cx, inlineKey, isRtl } from "../utils";
import { rectOf, useLayer } from "../layer";
import { LinkContext, useLink, type RenderLink } from "../link";
import { DropdownMenu, MenuList, Sheet, type MenuEntry } from "./Overlay";
import { useWords } from "./Provider";
import { useTip } from "./Tooltip";

/* ============================================================
   App shell: sidebar + main column, collapse, mobile drawer
   ============================================================ */
/** Below this width the sidebar becomes a drawer. Matches the CSS. */
export const SHELL_MOBILE_QUERY = "(max-width: 899.98px)";

export interface SidebarState {
  /** Desktop rail is folded to icons. */
  collapsed: boolean;
  /** Folds or unfolds it. */
  setCollapsed: (collapsed: boolean) => void;
  /** Mobile drawer is open. */
  mobileOpen: boolean;
  /** Opens or closes the drawer. */
  setMobileOpen: (open: boolean) => void;
  /** Is the screen too narrow for the sidebar? */
  isMobile: boolean;
  /** Collapse on desktop, open the drawer on mobile. */
  toggle: () => void;
  /** Id of the sidebar element, for aria-controls. */
  sidebarId: string;
  /** True inside the mobile drawer copy. */
  inDrawer: boolean;
}
const SidebarContext = createContext<SidebarState | null>(null);
const DrawerContext = createContext(false);
const NonceContext = createContext<string | undefined>(undefined);

const never = () => () => {};
/** Puts the saved state on server-rendered markup before the first paint. Gone once React has taken over. */
function Restore({ storageKey, nonce }: { storageKey: string | undefined; nonce: string | undefined }) {
  const fromServer = useSyncExternalStore(never, () => false, () => true);
  if (!fromServer || !storageKey) return null;
  // Browsers hide the nonce from scripts, so it never matches on hydration.
  return <script nonce={nonce} data-key={storageKey} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SHELL_SCRIPT }} />;
}

/** Read the shell's sidebar state. Outside an AppShell it returns a fixed, expanded state. */
export function useSidebar(): SidebarState {
  const ctx = useContext(SidebarContext);
  const inDrawer = useContext(DrawerContext);
  const noop = () => {};
  return ctx ? { ...ctx, inDrawer, collapsed: inDrawer ? false : ctx.collapsed } : {
    collapsed: false, setCollapsed: noop, mobileOpen: false, setMobileOpen: noop, isMobile: false, toggle: noop, sidebarId: "", inDrawer,
  };
}

function useMedia(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

export interface AppShellProps extends ComponentPropsWithRef<"div"> {
  /** Usually a <Sidebar>. Rendered as the rail on desktop and inside a drawer on mobile. */
  sidebar: ReactNode;
  /** A bar above the content (search, account, SidebarTrigger). Sticky. */
  header?: ReactNode;
  /** Controlled: is the sidebar folded to a rail? */
  collapsed?: boolean;
  /** Folded at first, when uncontrolled and nothing is remembered. */
  defaultCollapsed?: boolean;
  /** Called when it folds or unfolds. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Remember the collapsed state in localStorage under this key. Pass null to turn off. Default "amo-sidebar". */
  storageKey?: string | null;
  /** Ctrl/⌘ + this key toggles the sidebar, except while typing. false turns it off. Default "b". */
  shortcut?: string | false;
  /** For a Content-Security-Policy: the nonce of the small inline script that restores the saved state on server-rendered pages. */
  nonce?: string;
  /** Title of the mobile drawer. Default "Navigation". */
  drawerTitle?: ReactNode;
}

/**
 * Dashboard frame: a sticky sidebar that folds to an icon rail (remembered), a sticky header,
 * and the content. Below 900px the sidebar moves into a drawer at the start side.
 * CSS variables: `--shell-side` (248px) and `--shell-rail` (60px) are its widths, `--shell-h` (100dvh) its height.
 */
export function AppShell({
  sidebar, header, collapsed: collapsedProp, defaultCollapsed = false, onCollapsedChange, storageKey = "amo-sidebar",
  shortcut = "b", drawerTitle, nonce, className, children, ...rest
}: AppShellProps) {
  const { labels: t } = useWords();
  const key = storageKey ?? undefined;
  const [inner, setInner] = useState(defaultCollapsed);
  // A layout effect: the saved state is in place before the first paint.
  useLayoutEffect(() => {
    const saved = readStore(key);
    if (saved !== null) setInner(saved === "1");
  }, [key]);
  // The width only moves once the first one is on screen. An attribute React doesn't know, so it isn't touched again.
  const side = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const shell = side.current?.parentElement;
      if (shell && shell.offsetWidth >= 0) shell.setAttribute("data-amo-moves", ""); // offsetWidth settles the styles first
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const collapsed = collapsedProp ?? inner;
  const setCollapsed = useCallback((v: boolean) => {
    if (collapsedProp === undefined) setInner(v);
    writeStore(key, v ? "1" : "0");
    onCollapsedChange?.(v);
  }, [collapsedProp, key, onCollapsedChange]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isMobile = useMedia(SHELL_MOBILE_QUERY);
  useEffect(() => { if (!isMobile) setMobileOpen(false); }, [isMobile]);
  const sidebarId = useId();
  const toggle = useCallback(() => {
    if (isMobile) setMobileOpen((o) => !o);
    else setCollapsed(!collapsed);
  }, [isMobile, collapsed, setCollapsed]);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !e.defaultPrevented && isKey(e, shortcut.toLowerCase()) && !isTyping(e)) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, toggle]);

  const value = useMemo<SidebarState>(
    () => ({ collapsed, setCollapsed, mobileOpen, setMobileOpen, isMobile, toggle, sidebarId, inDrawer: false }),
    [collapsed, setCollapsed, mobileOpen, isMobile, toggle, sidebarId],
  );
  return (
    <SidebarContext.Provider value={value}>
      <div className={cx("amo-shell", collapsed && "amo-shell--collapsed", className)} suppressHydrationWarning {...rest}>
        <aside ref={side} id={sidebarId} className="amo-shell__side" data-collapsed={collapsed || undefined}>
          <NonceContext.Provider value={nonce}>{sidebar}</NonceContext.Provider>
        </aside>
        {collapsedProp === undefined && <Restore storageKey={key} nonce={nonce} />}
        <div className="amo-shell__main">
          {header != null && <div className="amo-shell__header">{header}</div>}
          <div className="amo-shell__content">{children}</div>
        </div>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen} side="start" size={300} title={drawerTitle === undefined ? t.shell.navigation : drawerTitle} label={t.nav.menu} className="amo-shell__drawer">
          <DrawerContext.Provider value>{sidebar}</DrawerContext.Provider>
        </Sheet>
      </div>
    </SidebarContext.Provider>
  );
}

export interface SidebarTriggerProps extends Omit<ComponentPropsWithRef<"button">, "children"> {
  /** Accessible name. Default "Toggle sidebar". */
  label?: string;
}
/** Square button that folds the rail on desktop and opens the drawer on mobile. Shows the shortcut on hover. */
export function SidebarTrigger({ label: labelProp, className, onClick, ...rest }: SidebarTriggerProps) {
  const { shell } = useWords().labels;
  const label = labelProp ?? shell.toggleSidebar;
  const s = useSidebar();
  return (
    <button
      type="button"
      className={cx("amo-btn", "amo-icon-btn", "amo-btn--sm", "amo-sidebar-trigger", className)}
      aria-label={label}
      aria-controls={s.isMobile ? undefined : s.sidebarId || undefined}
      aria-expanded={s.isMobile ? s.mobileOpen : !s.collapsed}
      title={`${label} (Ctrl+B)`}
      onClick={(e) => { onClick?.(e); if (!e.defaultPrevented) s.toggle(); }}
      {...rest}
    >
      <span aria-hidden="true" className="amo-sidebar-trigger__glyph" />
    </button>
  );
}

/* ============================================================
   Sidebar
   ============================================================ */
export interface SidebarLink {
  /** Where it leads. */
  href: string;
  /** The visible text. */
  label: string;
  /** Glyph or `<svg>`. Hidden from screen readers. */
  icon?: ReactNode;
  /** Count or marker on the right. Folded rail: a small square. */
  badge?: ReactNode;
  /** Force the current-page state. Once any link is `active`, currentHref is not matched at all. */
  active?: boolean;
  /**
   * The pages it stands for: one path or several, each with everything below it, or your own test. Default: `href`,
   * so "/members" is current on "/members/42". `[]` keeps it to its exact `href`. When several links match, an exact
   * `href` wins, then a function, then the longest path.
   */
  match?: string | readonly string[] | ((currentHref: string) => boolean);
  /** Keep it in the folded rail. Once any link is pinned, the rail shows those and the current page, and the rest go into a "More" menu. */
  pinned?: boolean;
  /** A key hint for the folded tooltip and the "More" menu: "G 1". Only shown: wire the keys with `useChords()`. */
  shortcut?: ReactNode;
  /** One level of sub-links, shown under it (hidden in the folded rail). */
  items?: readonly SidebarLink[];
}
export interface SidebarGroup {
  /** Tells it apart from the others. Keep it stable. */
  id: string;
  /** Mono heading. Omit for an unlabelled first group. */
  label?: string;
  /** Its links. */
  items: readonly SidebarLink[];
  /** The heading folds the group (native <details>). It opens by itself when the current page is in it. */
  foldable?: boolean;
  /** Folded at first. */
  defaultFolded?: boolean;
}
export interface SidebarProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Groups of links, with one level of sub-links. */
  groups: readonly SidebarGroup[];
  /** Brand row at the top. */
  header?: ReactNode;
  /** What the header shows when folded (a mark). Default: header. */
  collapsedHeader?: ReactNode;
  /** Account row at the bottom. */
  footer?: ReactNode;
  /** Above the groups in the phone drawer, where `header` is left out: a search field or the most used links. Following a link in it closes the drawer. */
  drawerHead?: ReactNode;
  /** Path of the current page. The link that fits best gets aria-current="page": see `match`. */
  currentHref?: string;
  /** Ids of the folded groups, when you keep them yourself. */
  folded?: readonly string[];
  /** Called with the ids of the folded groups. */
  onFoldedChange?: (folded: string[]) => void;
  /** Remember the folded groups in localStorage under this key. Default: not remembered. */
  storageKey?: string;
  /** Your router's link. Set it once for the whole app on `AmoProvider` instead. */
  renderLink?: RenderLink;
  /** Name of the navigation landmark. Default "Main". */
  label?: string;
}

/** "/members" covers "/members/42", "/members?tab=roles" and "/members/". The start page covers only itself. */
function covers(path: string, page: string) {
  const base = path.replace(/\/+$/, "");
  if (!page.startsWith(base)) return false;
  return (base === "" || base === "#" ? /^\/?([?#]|$)/ : /^([/?#&]|$)/).test(page.slice(base.length));
}
/** How well a link fits the page. 0: not at all. */
function fit({ href, match = href }: SidebarLink, page: string): number {
  if (href === page) return Infinity;
  if (typeof match === "function") return match(page) ? Number.MAX_VALUE : 0;
  return Math.max(0, ...(typeof match === "string" ? [match] : match).map((path) => (covers(path, page) ? Math.max(1, path.length) : 0)));
}
function currentLinks(groups: readonly SidebarGroup[], page: string | undefined): SidebarLink[] {
  const links = groups.flatMap((g) => g.items.flatMap((l) => [l, ...(l.items ?? [])]));
  const forced = links.filter((l) => l.active);
  if (forced.length || page === undefined) return forced;
  let best: SidebarLink | undefined, score = 0;
  for (const l of links) {
    const s = l.active === undefined ? fit(l, page) : 0;
    if (s > score) { best = l; score = s; }
  }
  return best ? [best] : [];
}

/** A folded link shows its label in a tip. The label is still in the link, so the tip is only for the eyes. */
function SidebarItem({ tip: content, shortcut, children, ...rest }: ComponentPropsWithRef<"li"> & { tip: string | null; shortcut?: ReactNode }) {
  const { on, tip } = useTip({ content, shortcut, side: "end", delay: 0, offset: 10 });
  return <li {...rest} {...on}>{children}{tip}</li>;
}

const monogram = (label: string) => label.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase();

/** The links the folded rail has no room for. */
function SidebarMore({ groups }: { groups: readonly SidebarGroup[] }) {
  const { more } = useWords().labels.shell;
  const [open, setOpen] = useState(false);
  const items = groups.flatMap((g): MenuEntry[] => [
    ...(g.label ? [{ type: "label", key: g.id, label: g.label } as const] : []),
    ...g.items.map((l) => ({
      key: `${g.id} ${l.href}`, href: l.href, icon: l.icon ?? monogram(l.label), shortcut: l.shortcut, textValue: l.label,
      label: l.badge == null ? l.label : <>{l.label} <span className="amo-sidebar__badge">{l.badge}</span></>,
    })),
  ]);
  return (
    <SidebarItem className="amo-sidebar__li" tip={open ? null : more}>
      <DropdownMenu
        open={open}
        onOpenChange={setOpen}
        side="end"
        align="end"
        className="amo-sidebar__menu"
        items={items}
        trigger={
          <button type="button" className="amo-sidebar__link amo-sidebar__more">
            <span className="amo-sidebar__icon" aria-hidden="true">⋯</span>
            <span className="amo-sidebar__text">{more}</span>
            {groups.some((g) => g.items.some((l) => l.badge != null)) && <span className="amo-sidebar__badge" aria-hidden="true" />}
          </button>
        }
      />
    </SidebarItem>
  );
}

/**
 * Data-driven dashboard index: groups with mono headings, icons, counts and a current page.
 * Inside an AppShell it folds to an icon rail with labels in tooltips. With many links, mark the important ones `pinned`.
 */
export function Sidebar({
  groups, header, collapsedHeader, footer, drawerHead, currentHref, folded: foldedProp, onFoldedChange, storageKey, renderLink: ownLink, label,
  nonce, className, ...rest
}: SidebarProps) {
  const { labels: t } = useWords();
  const renderLink = useLink(ownLink);
  const { collapsed, inDrawer, setMobileOpen } = useSidebar();
  const shellNonce = useContext(NonceContext);
  const currents = currentLinks(groups, currentHref);
  /** It, or a sub-link of it. */
  const leadsHere = (l: SidebarLink) => currents.includes(l) || !!l.items?.some((s) => currents.includes(s));

  const home = groups.find((g) => g.items.some(leadsHere));
  const [folds, setFolds] = useState<Folds>(home ? { [home.id]: false } : {});
  const isFolded = (g: SidebarGroup) => (foldedProp ? foldedProp.includes(g.id) : folds[g.id] ?? !!g.defaultFolded);
  const fold = (id: string, folded: boolean) => {
    if (!foldedProp) setFolds((f) => ({ ...f, [id]: folded }));
    if (storageKey) writeStore(storageKey, JSON.stringify({ ...readFolds(storageKey), [id]: folded }));
    onFoldedChange?.(groups.filter((g) => g.foldable && (g.id === id ? folded : isFolded(g))).map((g) => g.id));
  };
  // Layout effects: the groups are right before the first paint.
  useLayoutEffect(() => {
    if (storageKey) setFolds({ ...readFolds(storageKey), ...(home && { [home.id]: false }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);
  // Arriving on a page opens its group. After that the user may fold it again.
  useLayoutEffect(() => {
    if (!home?.foldable) return;
    const savedFolded = storageKey !== undefined && (readFolds(storageKey)[home.id] ?? !!home.defaultFolded);
    if (isFolded(home) || savedFolded) fold(home.id, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentHref, currents[0]?.href, storageKey]);

  const pins = groups.some((g) => g.items.some((l) => l.pinned));
  const isTucked = (l: SidebarLink) => pins && !l.pinned && !leadsHere(l);
  const only = (test: (l: SidebarLink) => boolean) => groups.map((g) => ({ ...g, items: g.items.filter(test) })).filter((g) => g.items.length > 0);
  const tucked = collapsed ? only(isTucked) : [];

  const link = (l: SidebarLink, sub: boolean) => {
    const current = currents.includes(l);
    // The rail has no sub-links, so their parent stands for them.
    const marked = current || (collapsed && leadsHere(l));
    return (
      <SidebarItem
        key={l.href}
        className={cx("amo-sidebar__li", sub && "amo-sidebar__li--sub", !sub && isTucked(l) && "amo-sidebar__li--tucked")}
        tip={collapsed && !sub ? l.label : null}
        shortcut={l.shortcut}
      >
        {renderLink({
          href: l.href,
          className: cx("amo-sidebar__link", marked && "is-current") ?? "",
          "aria-current": current ? "page" : marked ? "true" : undefined,
          onClick: inDrawer ? () => setMobileOpen(false) : undefined,
          children: (
            <>
              {!sub && <span className="amo-sidebar__icon" aria-hidden="true">{l.icon ?? monogram(l.label)}</span>}
              <span className="amo-sidebar__text">{l.label}</span>
              {l.badge != null && <span className="amo-sidebar__badge">{l.badge}</span>}
            </>
          ),
        })}
        {l.items && l.items.length > 0 && !collapsed && (
          <ul role="list" className="amo-sidebar__sub">{l.items.map((s) => link(s, true))}</ul>
        )}
      </SidebarItem>
    );
  };

  return (
    <div className={cx("amo-sidebar", collapsed && "amo-sidebar--collapsed", className)} suppressHydrationWarning {...rest}>
      {(header != null || collapsedHeader != null) && !inDrawer && (
        <div className="amo-sidebar__header">{collapsed ? (collapsedHeader ?? header) : header}</div>
      )}
      {inDrawer && drawerHead != null && (
        // Router links prevent the click themselves, so there is nothing else to look at.
        <div className="amo-sidebar__drawer-head" onClick={(e) => { if ((e.target as Element).closest("a[href]")) setMobileOpen(false); }}>{drawerHead}</div>
      )}
      <nav className="amo-sidebar__nav" aria-label={label ?? t.nav.main}>
        {(collapsed ? only((l) => !isTucked(l)) : groups).map((g) => {
          const list = <ul role="list" className="amo-sidebar__list">{g.items.map((l) => link(l, false))}</ul>;
          if (g.foldable && g.label && !collapsed) {
            return (
              <details
                key={g.id}
                className="amo-sidebar__group"
                data-group={g.id}
                open={!isFolded(g)}
                suppressHydrationWarning
                // Find in page opens it without a click.
                onToggle={(e) => { if (e.target === e.currentTarget && e.currentTarget.open === isFolded(g)) fold(g.id, !e.currentTarget.open); }}
              >
                <summary className="amo-sidebar__heading amo-sidebar__heading--fold" onClick={(e) => { e.preventDefault(); fold(g.id, !isFolded(g)); }}>{g.label}</summary>
                {list}
              </details>
            );
          }
          return (
            <div key={g.id} className="amo-sidebar__group" role={g.label ? "group" : undefined} aria-label={g.label}>
              {g.label && <span className="amo-sidebar__heading" aria-hidden="true">{g.label}</span>}
              {list}
            </div>
          );
        })}
        {tucked.length > 0 && (
          <ul role="list" className="amo-sidebar__list amo-sidebar__rest">
            <LinkContext.Provider value={renderLink}><SidebarMore groups={tucked} /></LinkContext.Provider>
          </ul>
        )}
      </nav>
      {footer != null && <div className="amo-sidebar__footer">{footer}</div>}
      {!foldedProp && <Restore storageKey={storageKey} nonce={nonce ?? shellNonce} />}
    </div>
  );
}

/* ============================================================
   Page header
   ============================================================ */
export interface PageHeaderProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  /** Renders as `<h1>`; see `level`. */
  title: ReactNode;
  /** A line of text under the title. */
  description?: ReactNode;
  /** Line above the title: a Breadcrumb or a mono label. */
  eyebrow?: ReactNode;
  /** Glyph before the title. */
  icon?: ReactNode;
  /** Buttons on the right (wrap under the title on narrow screens). */
  actions?: ReactNode;
  /** Row under the description: Meta, Tags, a range picker. */
  meta?: ReactNode;
  /** Heading level. Default 1. */
  level?: 1 | 2;
  /** Hairline under it. Default true, and false for the display variant. */
  ruled?: boolean;
  /** "display": a poster-sized title over a short accent bar. For the few pages that open with a statement. */
  variant?: "tool" | "display";
  /** The accent bar under a display title. Default true. */
  bar?: boolean;
  /** Decoration behind a display header, at the end side: an image, Topo or a pattern. Drawn faint and hidden from screen readers. */
  art?: ReactNode;
  /** Sets document.title while mounted (a string, e.g. "Members · Rem"). */
  documentTitle?: string;
}
/**
 * The title row of a dashboard page: tool-sized unless `variant="display"`. Not a landmark:
 * the shell's header is the banner.
 */
export function PageHeader({
  title, description, eyebrow, icon, actions, meta, level = 1, variant = "tool", ruled = variant === "tool", bar = true, art, documentTitle, className, ...rest
}: PageHeaderProps) {
  useEffect(() => {
    if (!documentTitle) return;
    const before = document.title;
    document.title = documentTitle;
    return () => { document.title = before; };
  }, [documentTitle]);
  const H = level === 1 ? "h1" : "h2";
  const display = variant === "display";
  const heading = (
    <H className="amo-page-header__title">
      {icon != null && <span className="amo-page-header__icon" aria-hidden="true">{icon}</span>}
      {title}
    </H>
  );
  return (
    <div className={cx("amo-page-header", ruled && "amo-page-header--ruled", display && "amo-page-header--display", className)} {...rest}>
      {display && art != null && <div className="amo-page-header__art" aria-hidden="true">{art}</div>}
      {eyebrow != null && <div className="amo-page-header__eyebrow">{eyebrow}</div>}
      <div className="amo-page-header__row">
        {display && bar ? <div className="amo-page-header__lead">{heading}<span className="amo-page-header__bar" aria-hidden="true" /></div> : heading}
        {actions != null && <div className="amo-page-header__actions">{actions}</div>}
      </div>
      {description != null && <p className="amo-page-header__desc">{description}</p>}
      {meta != null && <div className="amo-page-header__meta">{meta}</div>}
    </div>
  );
}

/* ============================================================
   Resizable panels
   ============================================================ */
export interface ResizablePanelProps extends ComponentPropsWithRef<"div"> {
  /** Starting share, in percent. Panels without one split what is left. */
  defaultSize?: number;
  /** Percent. Default 10. */
  minSize?: number;
  /** Percent. Default 100. */
  maxSize?: number;
}
/** One pane of a ResizableGroup. */
export function ResizablePanel({ defaultSize: _d, minSize: _min, maxSize: _max, className, ...rest }: ResizablePanelProps) {
  return <div className={cx("amo-resizable__panel", className)} {...rest} />;
}

export interface ResizableGroupProps extends Omit<ComponentPropsWithRef<"div">, "onChange"> {
  /** horizontal: panes side by side. Default "horizontal". */
  direction?: "horizontal" | "vertical";
  /** Remember sizes in localStorage under this key. */
  storageKey?: string;
  /** Called with the sizes in percent. */
  onSizesChange?: (sizes: number[]) => void;
  /** Visible grip on the handles. Default true. */
  withHandle?: boolean;
  /** Names for the handles: "Resize sidebar". Default "Resize". */
  handleLabel?: string | ((index: number) => string);
}

const clampSizes = (sizes: number[]) => {
  const total = sizes.reduce((a, b) => a + b, 0) || 1;
  return sizes.map((s) => (s / total) * 100);
};

/**
 * Panes with draggable dividers. Each divider is a focusable separator: arrow keys move it
 * (Shift for bigger steps), Home/End jump to the limits, double-click resets.
 */
export function ResizableGroup({
  direction = "horizontal", storageKey, onSizesChange, withHandle = true, handleLabel, className, children, ...rest
}: ResizableGroupProps) {
  const { labels: t } = useWords();
  const panels = Children.toArray(children).filter(isValidElement) as ReactElement<ResizablePanelProps>[];
  const limits = panels.map((p) => ({ min: p.props.minSize ?? 10, max: p.props.maxSize ?? 100 }));
  const defaults = useMemo(() => {
    const given = panels.map((p) => p.props.defaultSize);
    const used = given.reduce<number>((a, b) => a + (b ?? 0), 0);
    const free = given.filter((g) => g === undefined).length;
    return clampSizes(given.map((g) => g ?? (free ? Math.max(0, 100 - used) / free : 0)));
    // Defaults are read once per panel count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panels.length]);
  const [sizes, setSizesState] = useState(defaults);
  // Latest sizes for handlers that fire faster than React re-renders (key repeat).
  const live = useRef(sizes);
  const setSizes = (next: number[]) => { live.current = next; setSizesState(next); };
  useEffect(() => {
    const raw = readStore(storageKey);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as unknown;
      if (Array.isArray(saved) && saved.length === panels.length && saved.every((n) => typeof n === "number")) setSizes(saved);
    } catch { /* ignore */ }
  }, [storageKey, panels.length]);
  const groupRef = useRef<HTMLDivElement>(null);
  const ids = useId();
  const horizontal = direction === "horizontal";

  const commit = (next: number[]) => {
    setSizes(next);
    writeStore(storageKey, JSON.stringify(next.map((n) => Math.round(n * 100) / 100)));
    onSizesChange?.(next);
  };
  /** Move divider i (between panel i and i+1) by delta percent, within both panels' limits. */
  const shift = (base: number[], i: number, delta: number) => {
    const a = base[i]!, b = base[i + 1]!;
    const la = limits[i]!, lb = limits[i + 1]!;
    const lo = Math.max(la.min - a, b - lb.max);
    const hi = Math.min(la.max - a, b - lb.min);
    const d = Math.min(hi, Math.max(lo, delta));
    const next = [...base];
    next[i] = a + d;
    next[i + 1] = b - d;
    return next;
  };

  const startDrag = (i: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const box = groupRef.current?.getBoundingClientRect();
    if (!box) return;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const start = horizontal ? e.clientX : e.clientY;
    const span = horizontal ? box.width * (isRtl(handle) ? -1 : 1) : box.height;
    const base = live.current;
    let last = base;
    document.documentElement.dataset.amoResizing = direction;
    const move = (ev: PointerEvent) => {
      last = shift(base, i, (((horizontal ? ev.clientX : ev.clientY) - start) / span) * 100);
      setSizes(last);
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      delete document.documentElement.dataset.amoResizing;
      commit(last);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  };

  const onKey = (i: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    const back = horizontal ? "ArrowLeft" : "ArrowUp";
    const fwd = horizontal ? "ArrowRight" : "ArrowDown";
    let next: number[] | null = null;
    const cur = live.current;
    const key = inlineKey(e);
    if (key === back) next = shift(cur, i, -step);
    else if (key === fwd) next = shift(cur, i, step);
    else if (e.key === "Home") next = shift(cur, i, -100);
    else if (e.key === "End") next = shift(cur, i, 100);
    else if (e.key === "Enter") next = defaults;
    if (!next) return;
    e.preventDefault();
    commit(next);
  };

  const out: ReactNode[] = [];
  panels.forEach((p, i) => {
    out.push(cloneElement(p, {
      key: p.key ?? i,
      id: p.props.id ?? `${ids}-p${i}`,
      style: { ...p.props.style, flexGrow: sizes[i], flexBasis: 0 } as CSSProperties,
    }));
    if (i < panels.length - 1) {
      const name = typeof handleLabel === "function" ? handleLabel(i) : handleLabel ?? t.resizable.handle;
      out.push(
        <div
          key={`h${i}`}
          role="separator"
          tabIndex={0}
          aria-label={name}
          aria-orientation={horizontal ? "vertical" : "horizontal"}
          aria-controls={p.props.id ?? `${ids}-p${i}`}
          aria-valuenow={Math.round(sizes[i]!)}
          aria-valuemin={limits[i]!.min}
          aria-valuemax={limits[i]!.max}
          className={cx("amo-resizable__handle", withHandle && "amo-resizable__handle--grip")}
          onPointerDown={startDrag(i)}
          onKeyDown={onKey(i)}
          onDoubleClick={() => commit(shift(sizes, i, defaults[i]! - sizes[i]!))}
        />,
      );
    }
  });
  return (
    <div ref={groupRef} className={cx("amo-resizable", `amo-resizable--${direction}`, className)} {...rest}>
      {out}
    </div>
  );
}

/* ============================================================
   Navigation menu: top-level links with drop panels
   ============================================================ */
export interface NavMenuLink {
  /** Where it leads. */
  href: string;
  /** The visible text. */
  label: ReactNode;
  /** A line under the label. */
  description?: ReactNode;
  /** Glyph or `<svg>`. Hidden from screen readers. */
  icon?: ReactNode;
}
export interface NavMenuItem {
  /** Text of the link, or of the button that opens the panel. */
  label: string;
  /** A plain top-level link. */
  href?: string;
  /** Links in the drop panel. */
  links?: readonly NavMenuLink[];
  /** Your own panel content, before the links. */
  content?: ReactNode;
  /** Columns for the links. Default 2 when there are more than 3, else 1. */
  columns?: 1 | 2 | 3;
}
export interface NavigationMenuProps extends Omit<ComponentPropsWithRef<"nav">, "children"> {
  /** Plain links, and buttons that open a panel of links. */
  items: readonly NavMenuItem[];
  /** Marks the current link, and the button above it. */
  currentHref?: string;
  /** Your router's link. Set it once for the whole app on `AmoProvider` instead. */
  renderLink?: RenderLink;
  /** Landmark name. Default "Main". */
  label?: string;
}

/**
 * Site navigation with drop panels (a disclosure pattern, not an ARIA menu): hover or click a
 * trigger, Tab through the links, arrow keys move between triggers, Esc closes.
 */
export function NavigationMenu({ items, currentHref, renderLink: ownLink, label: labelProp, className, ...rest }: NavigationMenuProps) {
  const { nav: t } = useWords().labels;
  const label = labelProp ?? t.main;
  const renderLink = useLink(ownLink);
  const [open, setOpen] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const triggers = useRef<Array<HTMLElement | null>>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const base = useId();
  useEffect(() => () => clearTimeout(timer.current), []);

  const later = (fn: () => void, ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(fn, ms); };
  const hoverOpen = (i: number) => (e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse") return;
    later(() => setOpen(i), open === null ? 120 : 0);
  };
  const hoverLeave = (e: ReactPointerEvent) => { if (e.pointerType === "mouse") later(() => setOpen(null), 260); };
  const hoverStay = () => clearTimeout(timer.current);

  const onBarKey = (e: KeyboardEvent<HTMLElement>) => {
    const i = triggers.current.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const n = items.length;
    const go = (j: number) => { e.preventDefault(); triggers.current[(j + n) % n]?.focus(); };
    const key = inlineKey(e);
    if (key === "ArrowRight") go(i + 1);
    else if (key === "ArrowLeft") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "ArrowDown" && items[i]?.links) {
      e.preventDefault();
      setOpen(i);
      requestAnimationFrame(() => document.getElementById(`${base}-panel-${i}`)?.querySelector<HTMLElement>("a")?.focus());
    }
  };

  return (
    <nav
      ref={navRef}
      aria-label={label}
      className={cx("amo-navmenu", className)}
      onBlur={(e) => {
        const to = e.relatedTarget as Node | null;
        if (to && (navRef.current?.contains(to))) return;
        setOpen(null);
      }}
      {...rest}
    >
      <ul role="list" className="amo-navmenu__list" onKeyDown={onBarKey}>
        {items.map((item, i) => {
          const panelId = `${base}-panel-${i}`;
          if (!item.links && item.content == null) {
            const current = currentHref !== undefined && currentHref === item.href;
            return (
              <li
                key={item.label}
                ref={(el) => { triggers.current[i] = el?.querySelector("a") ?? null; }}
                onPointerEnter={(e) => { if (e.pointerType === "mouse" && open !== null) later(() => setOpen(null), 120); }}
              >
                {renderLink({
                  href: item.href ?? "#",
                  className: cx("amo-navmenu__trigger", current && "is-current") ?? "",
                  "aria-current": current ? "page" : undefined,
                  children: item.label,
                })}
              </li>
            );
          }
          const isOpen = open === i;
          const hasCurrent = item.links?.some((l) => l.href === currentHref);
          return (
            <li key={item.label} onPointerEnter={hoverOpen(i)} onPointerLeave={hoverLeave}>
              <button
                ref={(el) => { triggers.current[i] = el; }}
                type="button"
                className={cx("amo-navmenu__trigger", hasCurrent && "is-current")}
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId : undefined}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                {item.label}
                <span className="amo-navmenu__chev" aria-hidden="true" />
              </button>
              {isOpen && (
                <NavPanel
                  id={panelId}
                  anchor={() => triggers.current[i] ?? null}
                  nav={() => navRef.current}
                  onClose={(reason) => { setOpen(null); if (reason === "escape") triggers.current[i]?.focus(); }}
                  onPointerEnter={hoverStay}
                  onPointerLeave={hoverLeave}
                >
                  {item.content}
                  {item.links && (
                    <ul role="list" className="amo-navmenu__links" style={{ "--cols": item.columns ?? (item.links.length > 3 ? 2 : 1) } as CSSProperties}>
                      {item.links.map((l) => (
                        <li key={l.href}>
                          {renderLink({
                            href: l.href,
                            className: cx("amo-navmenu__link", l.href === currentHref && "is-current") ?? "",
                            "aria-current": l.href === currentHref ? "page" : undefined,
                            onClick: () => setOpen(null),
                            children: (
                              <>
                                {l.icon != null && <span className="amo-navmenu__link-icon" aria-hidden="true">{l.icon}</span>}
                                <span className="amo-navmenu__link-text">
                                  <span className="amo-navmenu__link-title">{l.label}</span>
                                  {l.description != null && <span className="amo-navmenu__link-desc">{l.description}</span>}
                                </span>
                              </>
                            ),
                          })}
                        </li>
                      ))}
                    </ul>
                  )}
                </NavPanel>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function NavPanel({
  id, anchor, nav, onClose, onPointerEnter, onPointerLeave, children,
}: {
  id: string;
  anchor: () => HTMLElement | null;
  nav: () => HTMLElement | null;
  onClose: (reason: "outside" | "escape") => void;
  onPointerEnter: () => void;
  onPointerLeave: (e: ReactPointerEvent) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayer({ open: true, floating: ref, anchor: () => rectOf(anchor()), inside: () => [nav()], onDismiss: onClose, side: "bottom", align: "start", offset: 8 });
  return (
    <div ref={ref} id={id} popover="manual" className="amo-pop amo-navmenu__panel" onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      {children}
    </div>
  );
}

/* ============================================================
   Menubar
   ============================================================ */
export interface MenubarMenu {
  /** Text in the bar. */
  label: string;
  /** The same data as for `DropdownMenu`. */
  items: readonly MenuEntry[];
}
export interface MenubarProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The menus, from start to end. */
  menus: readonly MenubarMenu[];
  /** Accessible name. Default "Menu bar". */
  label?: string;
}

/**
 * Desktop-app menu bar (File, Edit, View). One tab stop; arrow keys walk the bar and, while a
 * menu is open, Left/Right move to the next menu. Items are the same data as DropdownMenu.
 */
export function Menubar({ menus, label: labelProp, className, onKeyDown, ...rest }: MenubarProps) {
  const { menubar } = useWords().labels;
  const label = labelProp ?? menubar.label;
  const [open, setOpen] = useState<number | null>(null);
  const [focus, setFocus] = useState<"first" | "last">("first");
  const [tab, setTab] = useState(0);
  const btns = useRef<Array<HTMLButtonElement | null>>([]);
  const barRef = useRef<HTMLDivElement>(null);
  const base = useId();
  const n = menus.length;

  const focusAt = (i: number) => { const j = (i + n) % n; setTab(j); btns.current[j]?.focus(); return j; };
  const openAt = (i: number, f: "first" | "last" = "first") => { const j = (i + n) % n; setTab(j); setFocus(f); setOpen(j); };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    const i = btns.current.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    switch (inlineKey(e)) {
      case "ArrowRight": e.preventDefault(); focusAt(i + 1); break;
      case "ArrowLeft": e.preventDefault(); focusAt(i - 1); break;
      case "Home": e.preventDefault(); focusAt(0); break;
      case "End": e.preventDefault(); focusAt(n - 1); break;
      case "ArrowDown": case "Enter": case " ": e.preventDefault(); openAt(i, "first"); break;
      case "ArrowUp": e.preventDefault(); openAt(i, "last"); break;
    }
  };

  return (
    <div ref={barRef} role="menubar" aria-label={label} className={cx("amo-menubar", className)} onKeyDown={onKey} {...rest}>
      {menus.map((m, i) => {
        const isOpen = open === i;
        const id = `${base}-m${i}`;
        return (
          <span key={m.label} className="amo-menubar__slot">
            <button
              ref={(el) => { btns.current[i] = el; }}
              id={`${id}-t`}
              type="button"
              role="menuitem"
              tabIndex={i === tab ? 0 : -1}
              aria-haspopup="menu"
              aria-expanded={isOpen}
              aria-controls={isOpen ? id : undefined}
              className="amo-menubar__trigger"
              onClick={() => { setTab(i); setFocus("first"); setOpen(isOpen ? null : i); }}
              onPointerEnter={() => { if (open !== null && open !== i) openAt(i); }}
            >
              {m.label}
            </button>
            {isOpen && (
              <MenubarPanel
                id={id}
                items={m.items}
                labelledBy={`${id}-t`}
                focus={focus}
                anchor={() => btns.current[i] ?? null}
                bar={() => barRef.current}
                onClose={(reason) => {
                  setOpen(null);
                  if (reason !== "outside" && reason !== "tab") btns.current[i]?.focus();
                }}
                onNav={(dir) => openAt(i + dir)}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}

function MenubarPanel({
  id, items, labelledBy, focus, anchor, bar, onClose, onNav,
}: {
  id: string;
  items: readonly MenuEntry[];
  labelledBy: string;
  focus: "first" | "last";
  anchor: () => HTMLElement | null;
  bar: () => HTMLElement | null;
  onClose: (reason: "select" | "escape" | "tab" | "outside") => void;
  onNav: (dir: -1 | 1) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayer({ open: true, floating: ref, anchor: () => rectOf(anchor()), inside: () => [bar()], onDismiss: onClose, side: "bottom", align: "start", offset: 4 });
  return (
    <div ref={ref} popover="manual" className="amo-pop">
      <MenuList id={id} items={items} labelledBy={labelledBy} focus={focus} onClose={onClose} onNav={onNav} />
    </div>
  );
}
