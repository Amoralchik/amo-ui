import {
  Fragment, useCallback, useEffect, useId, useMemo, useRef, useState,
  type ComponentPropsWithRef, type KeyboardEvent, type MouseEventHandler, type ReactNode,
} from "react";
import { cx, inlineKey } from "../utils";
import { Kbd } from "./Primitives";

/* ============================================================
   Shared: router-agnostic links
   ============================================================ */
export interface NavLinkRenderProps {
  href: string;
  className: string;
  "aria-current"?: "page" | undefined;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  children: ReactNode;
}
/** Render your router's link (Next, React Router…). Default: a plain <a>. */
export type RenderLink = (props: NavLinkRenderProps) => ReactNode;
const defaultLink: RenderLink = (p) => <a {...p} />;

/* ============================================================
   Top bar
   ============================================================ */
export interface TopBarLink {
  href: string;
  label: ReactNode;
  /** Small index before the label: "01". */
  num?: ReactNode;
  current?: boolean;
}
export interface TopBarProps extends ComponentPropsWithRef<"header"> {
  /** Logo / name on the left. */
  brand?: ReactNode;
  brandHref?: string;
  links?: readonly TopBarLink[];
  /** Right side: theme switch, buttons. Stays visible on mobile. */
  actions?: ReactNode;
  sticky?: boolean;
  /** Accessible name for the nav. Default "Main". */
  navLabel?: string;
  /** Where the links sit: next to the brand (default) or pushed right, next to the actions. */
  navAlign?: "start" | "end";
  renderLink?: RenderLink;
}
/** Site header: brand, nav links (collapse to a menu below 760px), actions. */
export function TopBar({
  brand, brandHref = "/", links = [], actions, sticky, navLabel = "Main", navAlign = "start", renderLink = defaultLink, className, ...rest
}: TopBarProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  // Hydrated: tell amo-ui/enhance to leave this bar to React.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  const items = (onClick?: () => void) => (
    <ul>
      {links.map((l) => (
        <li key={l.href}>
          {renderLink({
            href: l.href,
            className: "amo-navlink",
            "aria-current": l.current ? "page" : undefined,
            onClick,
            children: <>{l.num != null && <span className="amo-navlink__num">{l.num}</span>}{l.label}</>,
          })}
        </li>
      ))}
    </ul>
  );
  return (
    <header
      className={cx("amo-topbar", sticky && "amo-topbar--sticky", navAlign === "end" && "amo-topbar--nav-end", className)}
      data-amo-live={live ? "" : undefined}
      {...rest}
    >
      <div className="amo-topbar__inner">
        {brand != null && renderLink({ href: brandHref, className: "amo-topbar__brand", children: brand })}
        {links.length > 0 && <nav className="amo-topbar__nav" aria-label={navLabel}>{items()}</nav>}
        {links.length > 0 && (
          <button
            type="button"
            className="amo-btn amo-icon-btn amo-btn--sm amo-topbar__toggle"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
          >
            <span aria-hidden="true">{open ? "✕" : "≡"}</span>
          </button>
        )}
        {actions != null && <div className="amo-topbar__actions">{actions}</div>}
      </div>
      {links.length > 0 && (
        <nav id={menuId} className="amo-topbar__menu" data-open={open} aria-label={navLabel} hidden={!open}>
          {items(() => setOpen(false))}
        </nav>
      )}
    </header>
  );
}

/* ============================================================
   Tabs
   ============================================================ */
export interface TabItem<V extends string = string> {
  value: V;
  label: ReactNode;
  content?: ReactNode;
  /** Small counter badge. */
  count?: ReactNode;
  disabled?: boolean;
}
export interface TabsProps<V extends string = string> extends Omit<ComponentPropsWithRef<"div">, "onChange" | "defaultValue"> {
  items: readonly TabItem<V>[];
  value?: V;
  defaultValue?: V;
  onChange?: (value: V) => void;
  variant?: "line" | "boxed";
  /** Accessible name for the tab list. */
  label?: string;
  /** Keep hidden panels mounted (preserves their state). Default true. */
  keepMounted?: boolean;
}
/** WAI-ARIA tabs: arrow keys, Home/End, automatic activation. */
export function Tabs<V extends string = string>({
  items, value, defaultValue, onChange, variant = "line", label, keepMounted = true, className, ...rest
}: TabsProps<V>) {
  const firstEnabled = items.find((i) => !i.disabled)?.value;
  const [inner, setInner] = useState<V | undefined>(defaultValue ?? firstEnabled);
  const current = value ?? inner;
  const base = useId();
  const refs = useRef(new Map<V, HTMLButtonElement>());
  const select = (v: V) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const enabled = items.filter((i) => !i.disabled);
    const idx = enabled.findIndex((i) => i.value === current);
    const key = inlineKey(e);
    let next: TabItem<V> | undefined;
    if (key === "ArrowRight") next = enabled[(idx + 1) % enabled.length];
    else if (key === "ArrowLeft") next = enabled[(idx - 1 + enabled.length) % enabled.length];
    else if (key === "Home") next = enabled[0];
    else if (key === "End") next = enabled[enabled.length - 1];
    if (!next) return;
    e.preventDefault();
    select(next.value);
    refs.current.get(next.value)?.focus();
  };
  const tabId = (v: string) => `${base}-tab-${v}`;
  const panelId = (v: string) => `${base}-panel-${v}`;
  return (
    <div className={cx("amo-tabs", variant === "boxed" && "amo-tabs--boxed", className)} {...rest}>
      <div className="amo-tabs__list" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {items.map((t) => {
          const on = t.value === current;
          return (
            <button
              key={t.value}
              ref={(el) => { if (el) refs.current.set(t.value, el); else refs.current.delete(t.value); }}
              type="button"
              role="tab"
              id={tabId(t.value)}
              className="amo-tab"
              aria-selected={on}
              aria-controls={t.content !== undefined ? panelId(t.value) : undefined}
              tabIndex={on ? 0 : -1}
              disabled={t.disabled}
              onClick={() => select(t.value)}
            >
              {t.label}
              {t.count != null && <span className="amo-tab__count">{t.count}</span>}
            </button>
          );
        })}
      </div>
      {items.map((t) =>
        t.content === undefined || (!keepMounted && t.value !== current) ? null : (
          <div
            key={t.value}
            role="tabpanel"
            id={panelId(t.value)}
            aria-labelledby={tabId(t.value)}
            className="amo-tabs__panel"
            hidden={t.value !== current}
            tabIndex={0}
          >
            {t.content}
          </div>
        ),
      )}
    </div>
  );
}

/* ============================================================
   Breadcrumb
   ============================================================ */
export interface BreadcrumbItem { label: ReactNode; href?: string }
export interface BreadcrumbProps extends ComponentPropsWithRef<"nav"> {
  /** The last item is the current page. */
  items: readonly BreadcrumbItem[];
  /** Leading ">" in the accent. */
  prompt?: boolean;
  renderLink?: RenderLink;
}
/** Path trail: HOME / PROJECTS / REM. */
export function Breadcrumb({ items, prompt, renderLink = defaultLink, className, "aria-label": aria = "Breadcrumb", ...rest }: BreadcrumbProps) {
  return (
    <nav className={cx("amo-breadcrumb", prompt && "amo-breadcrumb--prompt", className)} aria-label={aria} {...rest}>
      <ol>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i}>
              {last || !it.href
                ? <span aria-current={last ? "page" : undefined}>{it.label}</span>
                : renderLink({ href: it.href, className: "", children: it.label })}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ============================================================
   Pagination
   ============================================================ */
/** Page numbers to show, with "gap" for ellipses. 1-based. */
export function pageRange(page: number, count: number, siblings = 1): (number | "gap")[] {
  const total = siblings * 2 + 5;
  if (count <= total) return Array.from({ length: count }, (_, i) => i + 1);
  const left = Math.max(page - siblings, 2);
  const right = Math.min(page + siblings, count - 1);
  const out: (number | "gap")[] = [1];
  if (left > 3) out.push("gap");
  else for (let i = 2; i < left; i++) out.push(i);
  for (let i = left; i <= right; i++) out.push(i);
  if (right < count - 2) out.push("gap");
  else for (let i = right + 1; i < count; i++) out.push(i);
  out.push(count);
  return out;
}

export interface PaginationProps extends Omit<ComponentPropsWithRef<"nav">, "onChange"> {
  /** Current page, 1-based. */
  page: number;
  count: number;
  onPageChange?: (page: number) => void;
  /** Render links instead of buttons. */
  getHref?: (page: number) => string;
  /** Pages shown on each side of the current one. Default 1. */
  siblings?: number;
  /** Zero-pad numbers: 01, 02… Default true. */
  pad?: boolean;
  renderLink?: RenderLink;
  /** Words, for translation. prevPage, nextPage and page are read by screen readers. */
  labels?: Partial<PaginationLabels>;
}
export interface PaginationLabels { prev: string; next: string; prevPage: string; nextPage: string; page: (n: number) => string }
const PAGE_WORDS: PaginationLabels = {
  prev: "Prev", next: "Next", prevPage: "Previous page", nextPage: "Next page", page: (n) => `Page ${n}`,
};
/** Page navigation. Buttons with onPageChange, links with getHref. */
export function Pagination({
  page, count, onPageChange, getHref, siblings = 1, pad = true, renderLink = defaultLink, labels,
  className, "aria-label": aria = "Pagination", ...rest
}: PaginationProps) {
  const words = { ...PAGE_WORDS, ...labels };
  const fmt = (n: number) => (pad ? String(n).padStart(2, "0") : String(n));
  const item = (p: number, children: ReactNode, opts: { current?: boolean; disabled?: boolean; label?: string } = {}) => {
    const cls = "amo-page";
    if (getHref && !opts.disabled) {
      return renderLink({ href: getHref(p), className: cls, "aria-current": opts.current ? "page" : undefined, children });
    }
    return (
      <button
        type="button"
        className={cls}
        aria-current={opts.current ? "page" : undefined}
        aria-label={opts.label}
        disabled={opts.disabled}
        onClick={() => onPageChange?.(p)}
      >
        {children}
      </button>
    );
  };
  return (
    <nav className={cx("amo-pagination", className)} aria-label={aria} {...rest}>
      <ul>
        <li>{item(page - 1, <><span className="amo-mirror" aria-hidden="true">←</span> {words.prev}</>, { disabled: page <= 1, label: words.prevPage })}</li>
        {pageRange(page, count, siblings).map((p, i) => (
          <li key={p === "gap" ? `g${i}` : p}>
            {p === "gap"
              ? <span className="amo-page amo-page--gap" aria-hidden="true">…</span>
              : item(p, fmt(p), { current: p === page, label: words.page(p) })}
          </li>
        ))}
        <li>{item(page + 1, <>{words.next} <span className="amo-mirror" aria-hidden="true">→</span></>, { disabled: page >= count, label: words.nextPage })}</li>
      </ul>
    </nav>
  );
}

/* ============================================================
   Command palette
   ============================================================ */
export interface Command {
  id: string;
  label: string;
  /** Section heading the command is listed under. */
  group?: string;
  /** Extra words that match the search. */
  keywords?: readonly string[];
  /** Right-side mono hint: "PAGE", "LINK ↗". */
  hint?: ReactNode;
  /** Keys shown as <kbd>: ["G", "H"]. Display only. */
  shortcut?: readonly string[];
  icon?: ReactNode;
  disabled?: boolean;
  onSelect?: () => void;
}

/** Rank commands for a query. Empty query keeps the original order. */
export function filterCommands(commands: readonly Command[], query: string): Command[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...commands];
  const scored: [Command, number][] = [];
  for (const c of commands) {
    const label = c.label.toLowerCase();
    let score = -1;
    if (label.startsWith(q)) score = 3;
    else if (label.split(/\s+/).some((w) => w.startsWith(q))) score = 2;
    else if (label.includes(q)) score = 1;
    else if (c.keywords?.some((k) => k.toLowerCase().includes(q))) score = 0;
    if (score >= 0) scored.push([c, score]);
  }
  return scored.sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

function highlight(label: string, query: string): ReactNode {
  const q = query.trim();
  const i = q ? label.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return label;
  return <>{label.slice(0, i)}<mark>{label.slice(i, i + q.length)}</mark>{label.slice(i + q.length)}</>;
}

/** Ctrl+K / ⌘K toggles. Returns [open, setOpen]. */
export function useCommandPalette(key = "k"): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === key) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key]);
  return [open, setOpen];
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: readonly Command[];
  placeholder?: string;
  /** Shown when nothing matches. */
  empty?: ReactNode;
  /** Accessible name. Default "Command palette". */
  label?: string;
  /** Hide the key hints footer. */
  hideFooter?: boolean;
  className?: string;
}
/**
 * Searchable command list in a modal <dialog> (focus trap, Esc and backdrop close for free).
 * ```tsx
 * const [open, setOpen] = useCommandPalette();
 * <CommandPalette open={open} onOpenChange={setOpen} commands={cmds} />
 * ```
 */
export function CommandPalette({
  open, onOpenChange, commands, placeholder = "Type a command or search", empty = "No matches",
  label = "Command palette", hideFooter, className,
}: CommandPaletteProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const base = useId();

  const results = useMemo(() => filterCommands(commands, query), [commands, query]);
  // Group only when not searching, so ranking stays visible.
  const sections = useMemo(() => {
    if (query.trim()) return [{ group: undefined as string | undefined, items: results }];
    const map = new Map<string | undefined, Command[]>();
    for (const c of results) map.set(c.group, [...(map.get(c.group) ?? []), c]);
    return [...map].map(([group, items]) => ({ group, items }));
  }, [results, query]);
  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setQuery("");
      setActive(0);
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // Run the command after the dialog has closed and returned focus,
  // so navigation or focus changes made by onSelect are not undone.
  const pending = useRef<Command | null>(null);
  const run = useCallback((c: Command | undefined) => {
    if (!c || c.disabled) return;
    pending.current = c;
    onOpenChange(false);
  }, [onOpenChange]);
  const onClose = () => {
    const c = pending.current;
    pending.current = null;
    if (open) onOpenChange(false);
    c?.onSelect?.();
  };

  const move = (dir: 1 | -1) => {
    if (!flat.length) return;
    let i = active;
    for (let n = 0; n < flat.length; n++) {
      i = (i + dir + flat.length) % flat.length;
      if (!flat[i]?.disabled) break;
    }
    setActive(i);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Home" && e.ctrlKey) { e.preventDefault(); setActive(0); }
    else if (e.key === "End" && e.ctrlKey) { e.preventDefault(); setActive(flat.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); run(flat[active]); }
  };

  const optId = (i: number) => `${base}-opt-${i}`;
  let index = -1;
  return (
    <dialog
      ref={ref}
      className={cx("amo-palette", className)}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onOpenChange(false); }}
    >
      {open && (
        <>
          <div className="amo-palette__search">
            <input
              className="amo-palette__input"
              role="combobox"
              aria-expanded="true"
              aria-controls={`${base}-list`}
              aria-autocomplete="list"
              aria-activedescendant={flat.length ? optId(active) : undefined}
              aria-label={label}
              placeholder={placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              autoFocus
              spellCheck={false}
              autoComplete="off"
            />
          </div>
          <ul ref={listRef} id={`${base}-list`} className="amo-palette__list" role="listbox" aria-label={label}>
            {flat.length === 0 && <li className="amo-palette__empty" role="presentation">{empty}</li>}
            {sections.map((s, si) => (
              <Fragment key={s.group ?? `_${si}`}>
                {s.group && <li className="amo-palette__group" role="presentation">{s.group}</li>}
                {s.items.map((c) => {
                  index++;
                  const i = index;
                  return (
                    <li
                      key={c.id}
                      id={optId(i)}
                      data-index={i}
                      role="option"
                      aria-selected={i === active}
                      aria-disabled={c.disabled || undefined}
                      className="amo-palette__item"
                      onPointerMove={() => !c.disabled && i !== active && setActive(i)}
                      onClick={() => run(c)}
                    >
                      {c.icon != null && <span className="amo-palette__icon" aria-hidden="true">{c.icon}</span>}
                      <span className="amo-palette__label">{highlight(c.label, query)}</span>
                      {c.hint != null && <span className="amo-palette__hint">{c.hint}</span>}
                      {c.shortcut && (
                        <span className="amo-palette__keys" aria-hidden="true">
                          {c.shortcut.map((k) => <Kbd key={k}>{k}</Kbd>)}
                        </span>
                      )}
                    </li>
                  );
                })}
              </Fragment>
            ))}
          </ul>
          {!hideFooter && (
            <div className="amo-palette__foot" aria-hidden="true">
              <span><Kbd>↑</Kbd><Kbd>↓</Kbd> Move</span>
              <span><Kbd>↵</Kbd> Run</span>
              <span><Kbd>Esc</Kbd> Close</span>
              <span style={{ marginInlineStart: "auto" }}>{flat.length} / {commands.length}</span>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}

/* ============================================================
   Site footer: giant wordmark, mono link row, ticker strip
   ============================================================ */
export interface SiteFooterProps extends ComponentPropsWithRef<"footer"> {
  /** Giant line across the top, in the accent: "AMOCHI.DEV". Decorative (aria-hidden). */
  wordmark?: string;
  /** The mono row: plain text and links, spread across the width. */
  items?: readonly ReactNode[];
  /** Label repeated along the bottom strip: "AMO SYSTEMS". */
  ticker?: string;
  /** Copies of the ticker label. Default 6. */
  tickerCount?: number;
}
/** Always-dark poster footer. Put links in `items` as <a> elements (or your router's links). */
export function SiteFooter({ wordmark, items = [], ticker, tickerCount = 6, className, children, ...rest }: SiteFooterProps) {
  return (
    <footer className={cx("amo-sitefoot amo-inverse", className)} {...rest}>
      {wordmark && <div className="amo-sitefoot__wordmark" aria-hidden="true">{wordmark}</div>}
      {items.length > 0 && (
        <div className="amo-sitefoot__row">
          {items.map((item, i) => <Fragment key={i}>{typeof item === "string" ? <span>{item}</span> : item}</Fragment>)}
        </div>
      )}
      {children}
      {ticker && (
        <div className="amo-sitefoot__ticker" aria-hidden="true">
          {Array.from({ length: tickerCount }, (_, i) => <span key={i}>{ticker}</span>)}
        </div>
      )}
    </footer>
  );
}
