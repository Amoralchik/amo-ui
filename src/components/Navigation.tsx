import {
  Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ComponentPropsWithRef, type KeyboardEvent, type PointerEvent, type ReactNode, type SyntheticEvent,
} from "react";
import { isKey } from "../chords";
import { filterCommands, markMatches } from "../command-search";
import { useLink, type RenderLink } from "../link";
import { useDialogClose, type OpenChangeHandler } from "../open-change";
import { cx, inlineKey, isolate } from "../utils";
import { Spinner } from "./Feedback";
import { Kbd } from "./Primitives";
import { useWords } from "./Provider";

export { filterCommands } from "../command-search";
export type { NavLinkRenderProps, RenderLink } from "../link";

/* ============================================================
   Top bar
   ============================================================ */
export interface TopBarLink {
  /** Where it leads. */
  href: string;
  /** The visible text. */
  label: ReactNode;
  /** Small index before the label: "01". */
  num?: ReactNode;
  /** Marks the current page with `aria-current`. */
  current?: boolean;
}
export interface TopBarProps extends ComponentPropsWithRef<"header"> {
  /** Logo / name on the left. */
  brand?: ReactNode;
  /** Default "/". */
  brandHref?: string;
  /** The numbered links. They fold into a menu on phones. */
  links?: readonly TopBarLink[];
  /** Right side: theme switch, buttons. Stays visible on mobile. */
  actions?: ReactNode;
  /** Stays at the top while the page scrolls. */
  sticky?: boolean;
  /** Accessible name for the nav. Default "Main". */
  navLabel?: string;
  /** Where the links sit: next to the brand (default) or pushed right, next to the actions. */
  navAlign?: "start" | "end";
  /** Your router's link. Set it once for the whole app on `AmoProvider` instead. */
  renderLink?: RenderLink;
}
/** Site header: brand, nav links (collapse to a menu below 760px), actions. */
export function TopBar({
  brand, brandHref = "/", links = [], actions, sticky, navLabel: navLabelProp, navAlign = "start", renderLink: ownLink, className, ...rest
}: TopBarProps) {
  const { nav: t } = useWords().labels;
  const navLabel = navLabelProp ?? t.main;
  const renderLink = useLink(ownLink);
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
            aria-label={t.menu}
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
  /** What onChange gives back. */
  value: V;
  /** Text of the tab. */
  label: ReactNode;
  /** Its panel. */
  content?: ReactNode;
  /** Small counter badge. */
  count?: ReactNode;
  /** Can't be used. */
  disabled?: boolean;
}
export interface TabsProps<V extends string = string> extends Omit<ComponentPropsWithRef<"div">, "onChange" | "defaultValue"> {
  /** What it shows, in order. */
  items: readonly TabItem<V>[];
  /** Controlled value. */
  value?: V;
  /** First value, when uncontrolled. */
  defaultValue?: V;
  /** Called with the new value. */
  onChange?: (value: V) => void;
  /** An underline, or boxes. */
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
export interface BreadcrumbItem {
  /** The visible text. */
  label: ReactNode;
  /** Where it leads. Without one it is plain text. */
  href?: string;
}
export interface BreadcrumbProps extends ComponentPropsWithRef<"nav"> {
  /** The last item is the current page. */
  items: readonly BreadcrumbItem[];
  /** Leading ">" in the accent. */
  prompt?: boolean;
  /** Your router's link. Set it once for the whole app on `AmoProvider` instead. */
  renderLink?: RenderLink;
}
/** Path trail: HOME / PROJECTS / REM. */
export function Breadcrumb({ items, prompt, renderLink: ownLink, className, "aria-label": aria, ...rest }: BreadcrumbProps) {
  const { labels: t } = useWords();
  const renderLink = useLink(ownLink);
  return (
    <nav className={cx("amo-breadcrumb", prompt && "amo-breadcrumb--prompt", className)} aria-label={aria ?? t.breadcrumb.label} {...rest}>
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
  /** How many pages there are. */
  count: number;
  /** Renders buttons, and is called with the page. */
  onPageChange?: (page: number) => void;
  /** Render links instead of buttons. */
  getHref?: (page: number) => string;
  /** Pages shown on each side of the current one. Default 1. */
  siblings?: number;
  /** Zero-pad numbers: 01, 02… Default true. */
  pad?: boolean;
  /** Your router's link. Set it once for the whole app on `AmoProvider` instead. */
  renderLink?: RenderLink;
  /** Words, for translation. prevPage, nextPage and page are read by screen readers. */
  labels?: Partial<PaginationLabels>;
}
export interface PaginationLabels { prev: string; next: string; prevPage: string; nextPage: string; page: (n: number) => string }
/** Page navigation. Buttons with onPageChange, links with getHref. */
export function Pagination({
  page, count, onPageChange, getHref, siblings = 1, pad = true, renderLink: ownLink, labels,
  className, "aria-label": aria, ...rest
}: PaginationProps) {
  const { pagination } = useWords().labels;
  const words = { ...pagination, ...labels };
  const renderLink = useLink(ownLink);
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
    <nav className={cx("amo-pagination", className)} aria-label={aria ?? pagination.label} {...rest}>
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
  /** Unique in the list, and the same on every render: the highlight stays on it while results load. */
  id: string;
  /** The name, and what the search looks in. */
  label: string;
  /** Section heading the command is listed under. */
  group?: string;
  /** Extra words that match the search. */
  keywords?: readonly string[];
  /** Right-side mono hint: "PAGE", "LINK ↗". */
  hint?: ReactNode;
  /** Keys shown as <kbd>: ["G", "H"]. Display only. */
  shortcut?: readonly string[];
  /** Glyph or `<svg>`. Hidden from screen readers. */
  icon?: ReactNode;
  /** Draws the label your way, for a row with an avatar or a second line. You get the label with its matches marked. */
  render?: (label: ReactNode) => ReactNode;
  /** A choice and its state, such as a theme: true shows a check mark. */
  checked?: boolean;
  /** Never filtered out: "Search everything for “abc”". Listed after the matches. */
  always?: boolean;
  /** Can't be used. */
  disabled?: boolean;
  /** Runs it. */
  onSelect?: () => void;
}

const highlight = (label: string, query: string): ReactNode =>
  markMatches(label, query).map((part, i) => (part.match ? <mark key={i}>{part.text}</mark> : <Fragment key={i}>{part.text}</Fragment>));

/** Ctrl+K / ⌘K toggles. Returns [open, setOpen]. */
export function useCommandPalette(key = "k"): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      // In an editor that links text with Ctrl+K, the key is taken already.
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !e.defaultPrevented && isKey(e, key.toLowerCase())) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key]);
  return [open, setOpen];
}

/**
 * The ids of the last commands used, newest first, kept in localStorage. Looking them up, and leaving out
 * what the user may no longer see, is up to the app. Empty during server rendering.
 *
 * ```tsx
 * const [recent, remember] = useRecentCommands("my-app-recent");
 * <CommandPalette onRun={(c) => remember(c.id)} … />
 * ```
 */
export function useRecentCommands(storageKey: string, limit = 5): [ids: string[], remember: (id: string) => void] {
  const [ids, setIds] = useState<string[]>([]);
  const read = useCallback((): string[] => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]") as unknown;
      return Array.isArray(saved) ? saved.filter((id) => typeof id === "string").slice(0, limit) : [];
    } catch { return []; }
  }, [storageKey, limit]);
  useEffect(() => setIds(read()), [read]);
  const shown = useRef(ids);
  useEffect(() => { shown.current = ids; });
  const remember = useCallback((id: string) => {
    const before = read(); // another tab may have added some
    const next = [id, ...(before.length ? before : shown.current).filter((other) => other !== id)].slice(0, limit);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* private mode, quota */ }
    setIds(next);
  }, [read, storageKey, limit]);
  return [ids, remember];
}

export interface CommandPaletteProps {
  /** Is it shown? Always controlled; see `useCommandPalette()`. */
  open: boolean;
  /**
   * Called with false before it closes, and why: `details.reason` is `"select"` when a command runs.
   * It stays open until you set `open` to false.
   */
  onOpenChange: OpenChangeHandler;
  /** Everything it can find. */
  commands: readonly Command[];
  /** The search text, when you keep it yourself, for example to load results. It is cleared when the palette closes. */
  query?: string;
  /** Called with the search text. */
  onQueryChange?: (query: string) => void;
  /** Results are on their way: adds a busy row under the ones already there. */
  loading?: boolean;
  /** Keep the group headings while searching. Groups then follow their best match. Default: one ranked list. */
  keepGroups?: boolean;
  /** Runs for every command, before its own `onSelect`. */
  onRun?: (command: Command) => void;
  /** Shown while it is empty. */
  placeholder?: string;
  /** Shown when nothing matches. */
  empty?: ReactNode;
  /** Accessible name. Default "Command palette". */
  label?: string;
  /** Hide the key hints footer. */
  hideFooter?: boolean;
  /** On the dialog. */
  className?: string;
}
/**
 * Searchable command list in a modal <dialog> (focus trap, Esc and backdrop close for free).
 * The highlight starts on the best match. After that it stays on its command, also when more results arrive.
 * ```tsx
 * const [open, setOpen] = useCommandPalette();
 * <CommandPalette open={open} onOpenChange={setOpen} commands={cmds} />
 * ```
 */
export function CommandPalette({
  open, onOpenChange, commands, query: queryProp, onQueryChange, loading, keepGroups, onRun, placeholder, empty, label: labelProp,
  hideFooter, className,
}: CommandPaletteProps) {
  const { commandPalette: t } = useWords().labels;
  const label = labelProp ?? t.label;
  const ref = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pointer = useRef("");
  const wasOpen = useRef(false);
  const [typed, setTyped] = useState("");
  const query = queryProp ?? typed;
  const setQuery = (next: string) => {
    setTyped(next);
    if (next !== query) onQueryChange?.(next);
  };
  const base = useId();

  const results = useMemo(() => filterCommands(commands, query), [commands, query]);
  const searching = query.trim() !== "";
  // Group only when not searching, so ranking stays visible.
  const sections = useMemo(() => {
    if (searching && !keepGroups) return [{ group: undefined as string | undefined, items: results }];
    const map = new Map<string | undefined, Command[]>();
    for (const c of results) map.set(c.group, [...(map.get(c.group) ?? []), c]);
    return [...map].map(([group, items]) => ({ group, items }));
  }, [results, searching, keepGroups]);
  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  // The highlight is a command, not a place in the list: results that load later must not slip another one under Enter.
  const [held, setHeld] = useState<{ query: string; id: string } | null>(null);
  const heldAt = held?.query === query.trim() ? flat.findIndex((c) => c.id === held.id) : -1;
  const active = heldAt >= 0 ? heldAt : Math.max(0, flat.findIndex((c) => !c.disabled));
  const setActive = (i: number) => { if (flat[i]) setHeld({ query: query.trim(), id: flat[i].id }); };
  useLayoutEffect(() => {
    if (open && heldAt < 0 && flat.length) setActive(active);
  });

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
    if (!open && wasOpen.current) { // start fresh next time
      setHeld(null);
      setQuery("");
      pointer.current = "";
    }
    wasOpen.current = open;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, query]);
  // Rows that move under a resting pointer also send events. Only a pointer that moves picks a row.
  const onPointerMove = (e: PointerEvent, i: number) => {
    const at = `${e.clientX} ${e.clientY}`;
    const moved = pointer.current !== "" && pointer.current !== at;
    pointer.current = at;
    if (moved && i !== active && !flat[i]?.disabled) setActive(i);
  };

  // Run the command after the dialog has closed and returned focus,
  // so navigation or focus changes made by onSelect are not undone.
  const pending = useRef<Command | null>(null);
  const closing = useDialogClose(open, onOpenChange, true);
  const run = (c: Command | undefined, event: Event) => {
    if (!c || c.disabled) return;
    pending.current = c;
    if (!closing.ask("select", event)) pending.current = null;
  };
  const onClose = (e: SyntheticEvent<HTMLDialogElement>) => {
    const c = pending.current;
    pending.current = null;
    closing.onClose(e);
    if (!c) return;
    onRun?.(c);
    c.onSelect?.();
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
    if (e.nativeEvent.isComposing) return; // Enter and the arrows belong to the input method
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Home" && e.ctrlKey) { e.preventDefault(); setActive(0); }
    else if (e.key === "End" && e.ctrlKey) { e.preventDefault(); setActive(flat.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); run(flat[active], e.nativeEvent); }
  };

  const optId = (i: number) => `${base}-opt-${i}`;
  let index = -1;
  const option = (c: Command) => {
    index++;
    const i = index;
    const text = highlight(c.label, query);
    return (
      <div
        key={c.id}
        id={optId(i)}
        data-index={i}
        role="option"
        aria-selected={i === active}
        aria-checked={c.checked}
        aria-disabled={c.disabled || undefined}
        className="amo-palette__item"
        onPointerMove={(e) => onPointerMove(e, i)}
        onClick={(e) => run(c, e.nativeEvent)}
      >
        {c.icon != null && <span className="amo-palette__icon" aria-hidden="true">{c.icon}</span>}
        {c.render ? <div className="amo-palette__custom">{c.render(text)}</div> : <span className="amo-palette__label">{text}</span>}
        {c.hint != null && <span className="amo-palette__hint">{c.hint}</span>}
        {c.shortcut && (
          <span className="amo-palette__keys" aria-hidden="true">
            {c.shortcut.map((k) => <Kbd key={k}>{k}</Kbd>)}
          </span>
        )}
        {c.checked !== undefined && <span className="amo-palette__check" aria-hidden="true">{c.checked && "✓"}</span>}
      </div>
    );
  };
  return (
    <dialog
      ref={ref}
      className={cx("amo-palette", className)}
      aria-label={label}
      onCancel={closing.onCancel}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) closing.ask("outside", e.nativeEvent); }}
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
              placeholder={placeholder ?? t.placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              autoFocus
              spellCheck={false}
              autoComplete="off"
            />
          </div>
          <div ref={listRef} id={`${base}-list`} className="amo-palette__list" role="listbox" aria-label={label} aria-busy={loading || undefined}>
            {flat.length === 0 && !loading && <div className="amo-palette__empty" role="presentation">{empty === undefined ? t.empty : empty}</div>}
            {sections.map((s, si) => (s.group ? (
              <div key={s.group} role="group" aria-label={s.group}>
                <div className="amo-palette__group" aria-hidden="true">{s.group}</div>
                {s.items.map(option)}
              </div>
            ) : (
              <Fragment key="">
                {si > 0 && <div role="presentation" className="amo-palette__sep" />}
                {s.items.map(option)}
              </Fragment>
            )))}
          </div>
          <div className="amo-palette__busy" role="status">{loading && <><Spinner size="sm" label={null} />{t.loading}</>}</div>
          {!hideFooter && (
            <div className="amo-palette__foot" aria-hidden="true">
              <span><Kbd>↑</Kbd><Kbd>↓</Kbd> {t.move}</span>
              <span><Kbd>↵</Kbd> {t.run}</span>
              <span><Kbd>Esc</Kbd> {t.close}</span>
              <span style={{ marginInlineStart: "auto" }}>{isolate(`${flat.length} / ${commands.length}`)}</span>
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
