import {
  Children, cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo,
  useRef, useState,
  type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactElement,
  type ReactNode,
} from "react";
import { cx, inlineKey, isRtl } from "../utils";
import { place } from "../position";
import { useLink, type RenderLink } from "../link";
import { MenuList, rectOf, Sheet, useLayer, type MenuEntry } from "./Overlay";
import { useWords } from "./Provider";

const readStore = (key: string | undefined): string | null => {
  if (!key || typeof localStorage === "undefined") return null;
  try { return localStorage.getItem(key); } catch { return null; }
};
const writeStore = (key: string | undefined, value: string) => {
  if (!key || typeof localStorage === "undefined") return;
  try { localStorage.setItem(key, value); } catch { /* private mode, quota */ }
};

/* ============================================================
   App shell: sidebar + main column, collapse, mobile drawer
   ============================================================ */
/** Below this width the sidebar becomes a drawer. Matches the CSS. */
export const SHELL_MOBILE_QUERY = "(max-width: 899.98px)";

export interface SidebarState {
  /** Desktop rail is folded to icons. */
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  /** Mobile drawer is open. */
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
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
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Remember the collapsed state in localStorage under this key. Pass null to turn off. Default "amo-sidebar". */
  storageKey?: string | null;
  /** Ctrl/⌘ + this key toggles the sidebar. false turns it off. Default "b". */
  shortcut?: string | false;
  /** Title of the mobile drawer. Default "Navigation". */
  drawerTitle?: ReactNode;
}

/**
 * Dashboard frame: a sticky sidebar that folds to an icon rail (remembered), a sticky header,
 * and the content. Below 900px the sidebar moves into a drawer at the start side.
 */
export function AppShell({
  sidebar, header, collapsed: collapsedProp, defaultCollapsed = false, onCollapsedChange, storageKey = "amo-sidebar",
  shortcut = "b", drawerTitle, className, children, ...rest
}: AppShellProps) {
  const { labels: t } = useWords();
  const key = storageKey ?? undefined;
  const [inner, setInner] = useState(defaultCollapsed);
  useEffect(() => {
    const saved = readStore(key);
    if (saved !== null) setInner(saved === "1");
  }, [key]);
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
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === shortcut) {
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
      <div className={cx("amo-shell", collapsed && "amo-shell--collapsed", className)} {...rest}>
        <aside id={sidebarId} className="amo-shell__side" data-collapsed={collapsed || undefined}>{sidebar}</aside>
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
  href: string;
  label: string;
  icon?: ReactNode;
  /** Count or marker on the right. Folded rail: a small square. */
  badge?: ReactNode;
  /** Force the current-page state. Otherwise it matches currentHref. */
  active?: boolean;
  /** One level of sub-links, shown under it (hidden in the folded rail). */
  items?: readonly SidebarLink[];
}
export interface SidebarGroup {
  id: string;
  /** Mono heading. Omit for an unlabelled first group. */
  label?: string;
  items: readonly SidebarLink[];
  /** The heading folds the group (native <details>). */
  foldable?: boolean;
  defaultFolded?: boolean;
}
export interface SidebarProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  groups: readonly SidebarGroup[];
  /** Brand row at the top. */
  header?: ReactNode;
  /** What the header shows when folded (a mark). Default: header. */
  collapsedHeader?: ReactNode;
  /** Account row at the bottom. */
  footer?: ReactNode;
  /** Path of the current page; the matching link gets aria-current="page". */
  currentHref?: string;
  renderLink?: RenderLink;
  /** Name of the navigation landmark. Default "Main". */
  label?: string;
}

const monogram = (label: string) => label.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase();

/**
 * Data-driven dashboard index: groups with mono headings, icons, counts and a current page.
 * Inside an AppShell it folds to an icon rail with labels in tooltips.
 */
export function Sidebar({
  groups, header, collapsedHeader, footer, currentHref, renderLink: ownLink, label, className, ...rest
}: SidebarProps) {
  const { labels: t } = useWords();
  const renderLink = useLink(ownLink);
  const { collapsed, inDrawer, setMobileOpen } = useSidebar();
  const [tip, setTip] = useState<{ text: string; el: HTMLElement } | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!tip || !el) return;
    try { el.showPopover?.(); } catch { /* unsupported */ }
    // Follow the link while shown: the rail may still be animating, or the page scrolling.
    let frame = 0;
    const follow = () => {
      const r = rectOf(tip.el);
      if (r) place(r, el, { side: "end", align: "center", offset: 10 });
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => { cancelAnimationFrame(frame); try { el.hidePopover?.(); } catch { /* not shown */ } };
  }, [tip]);
  useEffect(() => { if (!collapsed) setTip(null); }, [collapsed]);

  const isCurrent = (l: SidebarLink) => l.active ?? (currentHref !== undefined && currentHref === l.href);
  const link = (l: SidebarLink, sub: boolean) => {
    const current = isCurrent(l);
    const tipProps = collapsed && !sub ? {
      onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => setTip({ text: l.label, el: e.currentTarget }),
      onPointerLeave: () => setTip(null),
      onFocus: (e: { currentTarget: HTMLElement }) => setTip({ text: l.label, el: e.currentTarget }),
      onBlur: () => setTip(null),
    } : {};
    return (
      <li key={l.href} className={cx("amo-sidebar__li", sub && "amo-sidebar__li--sub")} {...tipProps}>
        {renderLink({
          href: l.href,
          className: cx("amo-sidebar__link", current && "is-current") ?? "",
          "aria-current": current ? "page" : undefined,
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
      </li>
    );
  };

  return (
    <div className={cx("amo-sidebar", collapsed && "amo-sidebar--collapsed", className)} {...rest}>
      {(header != null || collapsedHeader != null) && !inDrawer && (
        <div className="amo-sidebar__header">{collapsed ? (collapsedHeader ?? header) : header}</div>
      )}
      <nav className="amo-sidebar__nav" aria-label={label ?? t.nav.main}>
        {groups.map((g) => {
          const list = <ul role="list" className="amo-sidebar__list">{g.items.map((l) => link(l, false))}</ul>;
          if (g.foldable && g.label && !collapsed) {
            return (
              <details key={g.id} className="amo-sidebar__group" open={!g.defaultFolded || undefined}>
                <summary className="amo-sidebar__heading amo-sidebar__heading--fold">{g.label}</summary>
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
      </nav>
      {footer != null && <div className="amo-sidebar__footer">{footer}</div>}
      {tip && (
        <div ref={tipRef} popover="manual" role="tooltip" className="amo-tooltip amo-tooltip--layer">
          {tip.text}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   Page header
   ============================================================ */
export interface PageHeaderProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  title: ReactNode;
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
  /** Hairline under it. Default true. */
  ruled?: boolean;
  /** Sets document.title while mounted (a string, e.g. "Members · Rem"). */
  documentTitle?: string;
}
/**
 * The title row of a dashboard page: tool-sized, not a poster headline. Not a landmark:
 * the shell's header is the banner.
 */
export function PageHeader({
  title, description, eyebrow, icon, actions, meta, level = 1, ruled = true, documentTitle, className, ...rest
}: PageHeaderProps) {
  useEffect(() => {
    if (!documentTitle) return;
    const before = document.title;
    document.title = documentTitle;
    return () => { document.title = before; };
  }, [documentTitle]);
  const H = level === 1 ? "h1" : "h2";
  return (
    <div className={cx("amo-page-header", ruled && "amo-page-header--ruled", className)} {...rest}>
      {eyebrow != null && <div className="amo-page-header__eyebrow">{eyebrow}</div>}
      <div className="amo-page-header__row">
        <H className="amo-page-header__title">
          {icon != null && <span className="amo-page-header__icon" aria-hidden="true">{icon}</span>}
          {title}
        </H>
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
  href: string;
  label: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
}
export interface NavMenuItem {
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
  items: readonly NavMenuItem[];
  currentHref?: string;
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
  label: string;
  items: readonly MenuEntry[];
}
export interface MenubarProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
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
