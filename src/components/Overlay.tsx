import {
  useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type MouseEvent as ReactMouseEvent,
  type PointerEvent, type ReactElement, type ReactNode,
} from "react";
import { cx, inlineKey, isRtl } from "../utils";
import { FOCUSABLE, rectOf, useLayer, withTrigger } from "../layer";
import type { Align, AnchorRect, Side } from "../position";
import { useLink } from "../link";
import { Button } from "./Button";
import { Dialog, DialogHead, DialogHeading, Spinner } from "./Feedback";
import { useFieldProps } from "./Form";
import { useWords } from "./Provider";
import { askOpen, useDialogClose, type OpenChangeHandler, type OpenChangeReason } from "../open-change";

export type { Side, Align } from "../position";

/* ============================================================
   Shared plumbing
   ============================================================ */

/** Controlled-or-uncontrolled open state. The setter asks onOpenChange first and returns false when it canceled. */
function useOpenState(open: boolean | undefined, defaultOpen: boolean | undefined, onOpenChange?: OpenChangeHandler) {
  const [inner, setInner] = useState(defaultOpen ?? false);
  const value = open ?? inner;
  const set = useCallback((next: boolean, reason: OpenChangeReason, event?: Event) => {
    const go = askOpen(onOpenChange, next, reason, event);
    if (go && open === undefined) setInner(next);
    return go;
  }, [open, onOpenChange]);
  return [value, set] as const;
}

/* ============================================================
   Popover
   ============================================================ */
export interface PopoverProps extends Omit<ComponentPropsWithRef<"div">, "children" | "title"> {
  /** The element that opens it, usually a Button. It gets aria-expanded and the click handler. */
  trigger: ReactElement;
  /** The content. */
  children: ReactNode;
  /** Controlled state. */
  open?: boolean;
  /** Open at first, when uncontrolled. */
  defaultOpen?: boolean;
  /**
   * Called before it opens or closes, with the new state and why: `details.reason`. Call
   * `details.cancel()` to keep it as it is.
   */
  onOpenChange?: OpenChangeHandler;
  /** Preferred side of the trigger. Flips when there is no room. */
  side?: Side;
  /** Which edges line up with the trigger. */
  align?: Align;
  /** Distance from the trigger in px. Default 6. */
  offset?: number;
  /** At least as wide as the trigger. */
  matchWidth?: boolean;
  /** Accessible name of the panel. Default: none (give it a heading inside instead). */
  label?: string;
  /** Mono header bar above the content: "FILTERS". */
  title?: ReactNode;
  /** Drop the panel padding, for lists and menus you build yourself. */
  flush?: boolean;
}
/** A non-modal panel anchored to its trigger. Outside click and Esc close it. */
export function Popover({
  trigger, children, open: openProp, defaultOpen, onOpenChange, side = "bottom", align = "start", offset, matchWidth,
  label, title, flush, className, ...rest
}: PopoverProps) {
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const anchorRef = useRef<HTMLElement | null>(null);
  const floating = useRef<HTMLDivElement>(null);
  const id = useId();
  const titleId = useId();

  useLayer({
    open, floating, side, align, offset, matchWidth,
    anchor: () => rectOf(anchorRef.current),
    inside: () => [anchorRef.current],
    onDismiss: (reason, event) => {
      if (setOpen(false, reason, event) && reason === "escape") anchorRef.current?.focus();
    },
  });
  useEffect(() => {
    if (!open) return;
    const el = floating.current;
    // An element marked data-autofocus (a calendar day, a search box) wins over the first focusable.
    (el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>(FOCUSABLE) ?? el)?.focus({ preventScroll: true });
  }, [open]);

  return (
    <>
      {withTrigger(trigger, anchorRef, {
        "aria-expanded": open,
        "aria-haspopup": "dialog",
        "aria-controls": open ? id : undefined,
        onClick: (e: ReactMouseEvent) => setOpen(!open, "trigger", e.nativeEvent),
      })}
      {open && (
        <div
          ref={floating}
          id={id}
          popover="manual"
          role="dialog"
          aria-label={label}
          aria-labelledby={label ? undefined : title != null ? titleId : undefined}
          tabIndex={-1}
          className={cx("amo-pop", !flush && "amo-pop--panel", className)}
          {...rest}
        >
          {title != null && <div id={titleId} className="amo-pop__title">{title}</div>}
          {children}
        </div>
      )}
    </>
  );
}

/* ============================================================
   Hover card
   ============================================================ */
export interface HoverCardProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Usually a link. */
  trigger: ReactElement;
  /** The content. */
  children: ReactNode;
  /** Preferred side of the trigger. Flips when there is no room. */
  side?: Side;
  /** Which edges line up with the trigger. */
  align?: Align;
  /** ms before opening. Default 450. */
  openDelay?: number;
  /** ms before closing once the pointer leaves. Default 200. */
  closeDelay?: number;
}
/** A preview card on hover or keyboard focus, for sighted mouse users; keep the same info reachable elsewhere. */
export function HoverCard({
  trigger, children, side = "bottom", align = "start", openDelay = 450, closeDelay = 200, className, ...rest
}: HoverCardProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLElement | null>(null);
  const floating = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();
  const later = (next: boolean, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), ms);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayer({
    open, floating, side, align,
    anchor: () => rectOf(anchorRef.current),
    inside: () => [anchorRef.current],
    onDismiss: () => setOpen(false),
  });
  return (
    <>
      {withTrigger(trigger, anchorRef, {
        "aria-describedby": open ? id : undefined,
        onPointerEnter: () => later(true, openDelay),
        onPointerLeave: () => later(false, closeDelay),
        onFocus: () => later(true, 0),
        onBlur: () => later(false, 0),
      })}
      {open && (
        <div
          ref={floating}
          id={id}
          popover="manual"
          className={cx("amo-pop amo-pop--panel amo-hovercard", className)}
          onPointerEnter={() => clearTimeout(timer.current)}
          onPointerLeave={() => later(false, closeDelay)}
          {...rest}
        >
          {children}
        </div>
      )}
    </>
  );
}

/* ============================================================
   Menus: dropdown and context
   ============================================================ */
interface MenuBase {
  /** Tells it apart from the others. Keep it stable. */
  key?: string;
  /** The visible text. */
  label: ReactNode;
  /** Text for typeahead when label is not a string. */
  textValue?: string;
  /** Can't be used. */
  disabled?: boolean;
  /** Keys shown at the end. It doesn't bind them. */
  shortcut?: ReactNode;
}
export interface MenuActionItem extends MenuBase {
  /** An action or a link. The default. */
  type?: "item";
  /** Glyph or `<svg>`. Hidden from screen readers. */
  icon?: ReactNode;
  /** Runs it. The menu closes by itself. */
  onSelect?: () => void;
  /** Renders a link instead of a button. */
  href?: string;
  /** "danger" for what can't be undone. */
  tone?: "default" | "danger";
}
export interface MenuCheckboxItem extends MenuBase {
  /** An entry with a check mark. */
  type: "checkbox";
  /** Is it on? */
  checked: boolean;
  /** Called with the new state. The menu stays open. */
  onCheckedChange: (checked: boolean) => void;
}
export interface MenuRadioItem extends MenuBase {
  /** One of several entries that exclude each other. */
  type: "radio";
  /** Is it the chosen one? */
  checked: boolean;
  /** Chooses it. */
  onSelect: () => void;
}
export interface MenuSeparator { type: "separator"; key?: string }
export interface MenuLabel { type: "label"; key?: string; label: ReactNode }
export type MenuEntry = MenuActionItem | MenuCheckboxItem | MenuRadioItem | MenuSeparator | MenuLabel;

type Interactive = Exclude<MenuEntry, MenuSeparator | MenuLabel>;
const textOf = (e: Interactive) => (e.textValue ?? (typeof e.label === "string" ? e.label : "")).toLowerCase();

export interface MenuListProps {
  id: string;
  items: readonly MenuEntry[];
  label?: string;
  labelledBy?: string;
  /** Which item gets focus when the menu opens. */
  focus: "first" | "last";
  onClose: (reason: "select" | "escape" | "tab", event?: Event) => void;
  /** Menubar: ArrowLeft / ArrowRight move to the neighbouring menu. 1 is forward in the text direction. */
  onNav?: (dir: -1 | 1) => void;
}

/** @internal */
export function MenuList({ id, items, label, labelledBy, focus, onClose, onNav }: MenuListProps) {
  const link = useLink();
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });

  const enabled = () => [...(listRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]:not([aria-disabled="true"])') ?? [])];
  useEffect(() => {
    const els = enabled();
    (focus === "last" ? els.at(-1) : els[0])?.focus({ preventScroll: true });
  }, [focus]);

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const els = enabled();
    const i = els.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => { e.preventDefault(); els[(n + els.length) % els.length]?.focus(); };
    switch (e.key) {
      case "ArrowDown": return go(i + 1);
      case "ArrowUp": return go(i < 0 ? els.length - 1 : i - 1);
      case "ArrowLeft": case "ArrowRight":
        if (onNav) { e.preventDefault(); onNav(inlineKey(e) === "ArrowLeft" ? -1 : 1); }
        return;
      case "Home": return go(0);
      case "End": return go(els.length - 1);
      case "Tab": onClose("tab", e.nativeEvent); return;
      case " ":
        if (document.activeElement instanceof HTMLAnchorElement) { e.preventDefault(); document.activeElement.click(); }
        return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      typed.current.text = (now - typed.current.at < 600 ? typed.current.text : "") + e.key.toLowerCase();
      typed.current.at = now;
      const match = els.find((el, n) => n > i - (typed.current.text.length > 1 ? 1 : 0) && (el.dataset.text ?? "").startsWith(typed.current.text))
        ?? els.find((el) => (el.dataset.text ?? "").startsWith(typed.current.text));
      match?.focus();
    }
  };

  return (
    <ul ref={listRef} id={id} role="menu" aria-label={label} aria-labelledby={labelledBy} className="amo-menu" onKeyDown={onKeyDown}>
      {items.map((item, n) => {
        const key = item.key ?? n;
        if (item.type === "separator") return <li key={key} role="separator" className="amo-menu__sep" />;
        if (item.type === "label") return <li key={key} role="presentation" className="amo-menu__label">{item.label}</li>;
        const common = {
          "data-menu-item": "",
          "data-text": textOf(item),
          tabIndex: -1,
          "aria-disabled": item.disabled || undefined,
        };
        const activate = (e: ReactMouseEvent) => {
          if (item.disabled) { e.preventDefault(); return; }
          if (item.type === "checkbox") { item.onCheckedChange(!item.checked); return; }
          item.onSelect?.();
          onClose("select", e.nativeEvent);
        };
        const shortcut = item.shortcut != null && <span className="amo-menu__shortcut">{item.shortcut}</span>;
        if (item.type === "checkbox" || item.type === "radio") {
          return (
            <li key={key} role="none">
              <button
                type="button"
                role={item.type === "checkbox" ? "menuitemcheckbox" : "menuitemradio"}
                aria-checked={item.checked}
                className="amo-menu__item"
                onClick={activate}
                {...common}
              >
                <span className="amo-menu__check" aria-hidden="true">{item.checked ? (item.type === "radio" ? "●" : "✓") : ""}</span>
                <span className="amo-menu__text">{item.label}</span>
                {shortcut}
              </button>
            </li>
          );
        }
        const cls = cx("amo-menu__item", item.tone === "danger" && "amo-menu__item--danger");
        const inner = (
          <>
            {item.icon != null && <span className="amo-menu__icon" aria-hidden="true">{item.icon}</span>}
            <span className="amo-menu__text">{item.label}</span>
            {shortcut}
          </>
        );
        return (
          <li key={key} role="none">
            {item.href !== undefined && !item.disabled
              ? link({ href: item.href, role: "menuitem", className: cls ?? "", onClick: activate, ...common, children: inner })
              : <button type="button" role="menuitem" className={cls} onClick={activate} {...common}>{inner}</button>}
          </li>
        );
      })}
    </ul>
  );
}

export interface DropdownMenuProps {
  /** The button that opens it. */
  trigger: ReactElement;
  /** Actions, links, checkboxes, radios, labels and separators. */
  items: readonly MenuEntry[];
  /** Controlled state. */
  open?: boolean;
  /** Open at first, when uncontrolled. */
  defaultOpen?: boolean;
  /**
   * Called before it opens or closes, with the new state and why: `details.reason`. Call
   * `details.cancel()` to keep it as it is.
   */
  onOpenChange?: OpenChangeHandler;
  /** Preferred side of the trigger. Flips when there is no room. */
  side?: Side;
  /** Which edges line up with the trigger. */
  align?: Align;
  /** Distance from the trigger in px. Default 6. */
  offset?: number;
  /** Accessible name of the menu. Default: labelled by the trigger. */
  label?: string;
  /** On the menu. */
  className?: string;
  /** On the menu. */
  style?: CSSProperties;
}
/** Action menu from a button: arrow keys, Home/End, typeahead, Esc. Data-driven items. */
export function DropdownMenu({
  trigger, items, open: openProp, defaultOpen, onOpenChange, side = "bottom", align = "start", offset, label, className, style,
}: DropdownMenuProps) {
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const [focus, setFocus] = useState<"first" | "last">("first");
  const anchorRef = useRef<HTMLElement | null>(null);
  const floating = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const triggerId = useId();
  const close = (reason: "select" | "escape" | "tab" | "outside", event?: Event) => {
    if (setOpen(false, reason, event) && reason !== "outside" && reason !== "tab") anchorRef.current?.focus();
  };
  useLayer({
    open, floating, side, align, offset,
    anchor: () => rectOf(anchorRef.current),
    inside: () => [anchorRef.current],
    onDismiss: close,
  });
  const ownId = (trigger.props as { id?: string }).id;
  return (
    <>
      {withTrigger(trigger, anchorRef, {
        id: ownId ?? triggerId,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": open ? menuId : undefined,
        onClick: (e: ReactMouseEvent) => { setFocus("first"); setOpen(!open, "trigger", e.nativeEvent); },
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setFocus(e.key === "ArrowUp" ? "last" : "first");
            setOpen(true, "trigger", e.nativeEvent);
          }
        },
      })}
      {open && (
        <div ref={floating} popover="manual" className={cx("amo-pop", className)} style={style}>
          <MenuList
            id={menuId}
            items={items}
            label={label}
            labelledBy={label ? undefined : ownId ?? triggerId}
            focus={focus}
            onClose={close}
          />
        </div>
      )}
    </>
  );
}

export interface ContextMenuProps extends ComponentPropsWithRef<"div"> {
  /** The same data as for `DropdownMenu`. */
  items: readonly MenuEntry[];
  /** Accessible name of the menu. Default "Context menu". */
  label?: string;
  /** Leaves the browser's own menu. */
  disabled?: boolean;
}
/** Right-click menu for an area. Keyboard: Shift+F10 or the Menu key on anything focused inside. */
export function ContextMenu({ items, label: labelProp, disabled, className, children, onContextMenu, onKeyDown, ...rest }: ContextMenuProps) {
  const { contextMenu } = useWords().labels;
  const label = labelProp ?? contextMenu.label;
  const [point, setPoint] = useState<AnchorRect | null>(null);
  const floating = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);
  const menuId = useId();
  const open = point !== null;
  const close = (reason: string) => {
    setPoint(null);
    if (reason !== "outside" && reason !== "tab") restore.current?.focus();
  };
  useLayer({
    open, floating, side: "end", align: "start", offset: 2,
    anchor: () => point,
    onDismiss: close,
  });
  const show = (rect: AnchorRect) => {
    restore.current = document.activeElement as HTMLElement | null;
    setPoint(rect);
  };
  return (
    <div
      className={cx("amo-context-area", className)}
      onContextMenu={(e) => {
        onContextMenu?.(e);
        if (disabled || e.defaultPrevented) return;
        e.preventDefault();
        show({ left: e.clientX, top: e.clientY, width: 0, height: 0 });
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (disabled || e.defaultPrevented) return;
        if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
          e.preventDefault();
          const r = rectOf(e.target as Element);
          if (r) show({ left: isRtl(e.currentTarget) ? r.left + r.width - 8 : r.left + 8, top: r.top + r.height, width: 0, height: 0 });
        }
      }}
      {...rest}
    >
      {children}
      {open && (
        <div ref={floating} popover="manual" className="amo-pop">
          <MenuList id={menuId} items={items} label={label} focus="first" onClose={close} />
        </div>
      )}
    </div>
  );
}

/* ============================================================
   Listbox: shared by SelectMenu, Combobox and SearchList
   ============================================================ */
export interface ListOption<T extends string = string> {
  /** What onValueChange gives back. */
  value: T;
  /** The visible content. */
  label: ReactNode;
  /** Text for typeahead and filtering when label is not a string. */
  textValue?: string;
  /** Second mono line under the label. */
  description?: ReactNode;
  /** Can't be used. */
  disabled?: boolean;
}
/** Options under a heading, in a SelectMenu or SearchList. The heading can't be picked; the keyboard skips it. */
export interface ListGroup<T extends string = string> {
  /** Marks it as a group. */
  type: "group";
  /** The heading. */
  label: ReactNode;
  /** The options in it. */
  options: readonly ListOption<T>[];
}
/** A line between options, in a SelectMenu or SearchList. */
export interface ListSeparator {
  /** Marks it as a line. */
  type: "separator";
}
/** What a SelectMenu or SearchList lists: options, groups of options and lines between them. */
export type ListEntry<T extends string = string> = ListOption<T> | ListGroup<T> | ListSeparator;
const isOption = <T extends string>(e: ListEntry<T>): e is ListOption<T> => !("type" in e);
/** The options alone, in order: what the keyboard, typeahead and the value see. */
const optionsOf = <T extends string>(entries: readonly ListEntry<T>[]): ListOption<T>[] =>
  entries.flatMap((e) => (isOption(e) ? [e] : e.type === "group" ? e.options : []));

const optionText = (o: ListOption<string>) => (o.textValue ?? (typeof o.label === "string" ? o.label : String(o.value))).toLowerCase();

/** Which options match, for Combobox and SearchList. Undefined: all of them. */
function matcher<T extends string>(query: string, filter?: (option: ListOption<T>, query: string) => boolean) {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return (o: ListOption<T>) => (filter ? filter(o, query) : optionText(o).includes(q));
}

/** The entries with a match, without empty groups and without separators that have nothing on one side. */
function filterEntries<T extends string>(list: readonly ListEntry<T>[], match?: (option: ListOption<T>) => boolean): ListEntry<T>[] {
  const out: ListEntry<T>[] = [];
  let line: ListSeparator | undefined;
  for (const e of list) {
    if (!isOption(e) && e.type === "separator") { line = e; continue; }
    const kept = isOption(e) ? (!match || match(e) ? e : undefined) : { ...e, options: match ? e.options.filter(match) : e.options };
    if (!kept || (!isOption(kept) && !kept.options.length)) continue;
    if (line && out.length) out.push(line);
    line = undefined;
    out.push(kept);
  }
  return out;
}

function nextEnabled<T extends string>(options: readonly ListOption<T>[], from: number, step: 1 | -1): number {
  const n = options.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + step * k + n * 2) % n;
    if (!options[i]?.disabled) return i;
  }
  return from;
}

interface ListboxProps<T extends string> {
  id: string;
  /** Options, or groups and separators around them. Indexes count options only. */
  options: readonly ListEntry<T>[];
  value: T | undefined;
  active: number;
  setActive: (i: number) => void;
  onPick: (value: T) => void;
  label?: string;
  labelledBy?: string;
  empty?: ReactNode;
  /** Set by SearchList: the list scrolls by itself, a new query scrolls to the highlight, and the empty text is outside. */
  search?: { query: string; busy?: boolean; moved: (e: PointerEvent) => boolean };
}
function Listbox<T extends string>({ id, options, value, active, setActive, onPick, label, labelledBy, empty, search }: ListboxProps<T>) {
  const { labels: t } = useWords();
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    // Scroll only the panel, never the page (scrollIntoView would move the document too).
    const opt = ref.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    const box = search ? ref.current : ref.current?.parentElement;
    if (!opt || !box) return;
    const top = opt.offsetTop;
    const bottom = top + opt.offsetHeight;
    if (top < box.scrollTop) box.scrollTop = active === 0 ? 0 : top; // the first one brings its heading along
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, search?.query]);
  return (
    <ul
      ref={ref}
      id={id}
      role="listbox"
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-busy={search?.busy || undefined}
      tabIndex={search && -1} // a list that scrolls would be a tab stop
      className={cx("amo-listbox", search && "amo-search-list__list")}
      // Keep focus on the trigger or input: clicking an option must not blur it.
      onMouseDown={(e) => e.preventDefault()}
    >
      {!search && optionsOf(options).length === 0 && <li className="amo-listbox__empty" role="presentation">{empty ?? t.selectMenu.empty}</li>}
      {entries(options, (o, i) => (
        <li
          key={`o${o.value}`}
          id={`${id}-${i}`}
          role="option"
          data-index={i}
          aria-selected={o.value === value}
          aria-disabled={o.disabled || undefined}
          data-active={i === active || undefined}
          className="amo-listbox__option"
          onPointerMove={(e) => { if ((!search || search.moved(e)) && !o.disabled && i !== active) setActive(i); }}
          onClick={() => { if (!o.disabled) onPick(o.value); }}
        >
          <span className="amo-listbox__check" aria-hidden="true">{o.value === value ? "✓" : ""}</span>
          <span className="amo-listbox__text">
            {o.label}
            {o.description != null && <span className="amo-listbox__desc">{o.description}</span>}
          </span>
        </li>
      ), id)}
    </ul>
  );
}

/** Renders options in order, with the index each has among the options alone, inside their groups. */
function entries<T extends string>(list: readonly ListEntry<T>[], option: (o: ListOption<T>, index: number) => ReactNode, id: string): ReactNode[] {
  let i = 0;
  return list.map((e, k) => {
    if (isOption(e)) return option(e, i++);
    if (e.type === "separator") return <li key={`s${k}`} role="none" className="amo-listbox__separator" />;
    const head = `${id}-g${k}`;
    return (
      <li key={`g${k}`} role="none">
        <ul role="group" aria-labelledby={head} className="amo-listbox__group">
          <li id={head} role="presentation" className="amo-listbox__heading">{e.label}</li>
          {e.options.map((o) => option(o, i++))}
        </ul>
      </li>
    );
  });
}

/* ============================================================
   Select (custom listbox)
   ============================================================ */
export interface SelectMenuProps<T extends string = string>
  extends Omit<ComponentPropsWithRef<"button">, "value" | "defaultValue" | "onChange" | "children"> {
  /**
   * The choices. Put some under a heading with `{ type: "group", label, options }`, and draw a line between
   * them with `{ type: "separator" }`. The keyboard and typeahead skip both.
   */
  options: readonly ListEntry<T>[];
  /** Controlled value. */
  value?: T;
  /** First value, when uncontrolled. */
  defaultValue?: T;
  /** Called with the new value. */
  onValueChange?: (value: T) => void;
  /** Shown while it is empty. */
  placeholder?: ReactNode;
  /** Form field name: renders a hidden input with the value. */
  name?: string;
  /** Marks it required for screen readers. */
  required?: boolean;
  /** How big it is. */
  size?: "sm" | "md";
}
/**
 * A styled select with a custom listbox, for options with descriptions or rich labels.
 * Keyboard matches the native one: arrows, Home/End, typeahead, Enter, Esc.
 * For plain text options the native <Select> is simpler and works without JS.
 */
export function SelectMenu<T extends string = string>(props: SelectMenuProps<T>) {
  const {
    options: entryList, value: valueProp, defaultValue, onValueChange, placeholder: placeholderProp, name, required, size = "md",
    disabled, className, style, onKeyDown, onClick, ...rest
  } = useFieldProps(props);
  const options = optionsOf(entryList);
  const { selectMenu } = useWords().labels;
  const placeholder = placeholderProp === undefined ? selectMenu.placeholder : placeholderProp;
  const [inner, setInner] = useState<T | undefined>(defaultValue);
  const value = valueProp ?? inner;
  const [open, setOpen] = useState(false);
  const selectedIndex = options.findIndex((o) => o.value === value);
  const [active, setActive] = useState(0);
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const floating = useRef<HTMLDivElement>(null);
  const listId = useId();
  const typed = useRef({ text: "", at: 0 });

  const pick = (v: T) => {
    if (valueProp === undefined) setInner(v);
    onValueChange?.(v);
    setOpen(false);
  };
  const openAt = (i: number) => {
    setActive(i < 0 || options[i]?.disabled ? nextEnabled(options, -1, 1) : i);
    setOpen(true);
  };
  useLayer({
    open, floating, side: "bottom", align: "start", matchWidth: true, offset: 4,
    anchor: () => rectOf(anchorRef.current),
    inside: () => [anchorRef.current],
    onDismiss: () => setOpen(false),
  });

  const typeahead = (key: string) => {
    const now = Date.now();
    typed.current.text = (now - typed.current.at < 600 ? typed.current.text : "") + key.toLowerCase();
    typed.current.at = now;
    const from = open ? active : selectedIndex;
    const order = options.map((_, k) => (from + 1 + k) % options.length);
    const hit = order.find((i) => !options[i]!.disabled && optionText(options[i]!).startsWith(typed.current.text));
    if (hit === undefined) return;
    if (open) setActive(hit);
    else pick(options[hit]!.value);
  };

  const selected = options[selectedIndex];
  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-required={required || undefined}
        disabled={disabled}
        className={cx("amo-select-trigger", size === "sm" && "amo-select-trigger--sm", className)}
        style={style}
        onClick={(e) => { onClick?.(e); if (!e.defaultPrevented) (open ? setOpen(false) : openAt(selectedIndex)); }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.defaultPrevented) return;
          if (!open) {
            if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openAt(selectedIndex); return; }
          } else {
            const move = (i: number) => { e.preventDefault(); setActive(i); };
            if (e.key === "ArrowDown") return move(nextEnabled(options, active, 1));
            if (e.key === "ArrowUp") return move(nextEnabled(options, active, -1));
            if (e.key === "Home") return move(nextEnabled(options, -1, 1));
            if (e.key === "End") return move(nextEnabled(options, options.length, -1));
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const o = options[active]; if (o && !o.disabled) pick(o.value); return; }
            if (e.key === "Tab") { setOpen(false); return; }
          }
          if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) typeahead(e.key);
        }}
        {...rest}
      >
        <span className={cx("amo-select-trigger__value", !selected && "amo-select-trigger__placeholder")}>
          {selected ? selected.label : placeholder}
        </span>
        <span className="amo-select-trigger__chev" aria-hidden="true">▾</span>
      </button>
      {name !== undefined && <input type="hidden" name={name} value={value ?? ""} />}
      {open && (
        <div ref={floating} popover="manual" className="amo-pop">
          <Listbox
            id={listId}
            options={entryList}
            value={value}
            active={active}
            setActive={setActive}
            onPick={pick}
            labelledBy={props.id ?? undefined}
            label={props["aria-label"]}
          />
        </div>
      )}
    </>
  );
}

/* ============================================================
   Combobox: filter-as-you-type
   ============================================================ */
export interface ComboboxProps<T extends string = string>
  extends Omit<ComponentPropsWithRef<"input">, "value" | "defaultValue" | "onChange" | "size"> {
  /** The choices. */
  options: readonly ListOption<T>[];
  /** Controlled value. */
  value?: T;
  /** First value, when uncontrolled. */
  defaultValue?: T;
  /** Called with the new value. */
  onValueChange?: (value: T) => void;
  /** Shown when nothing matches. */
  empty?: ReactNode;
  /** Custom matching. Default: the option text contains the query, case-insensitive. */
  filter?: (option: ListOption<T>, query: string) => boolean;
  /** Submits the value with a form. */
  name?: string;
}
/** A text input that filters a listbox. Enter picks; Esc closes, then clears. */
export function Combobox<T extends string = string>(props: ComboboxProps<T>) {
  const {
    options, value: valueProp, defaultValue, onValueChange, empty: emptyProp, filter, name,
    className, style, placeholder: placeholderProp, onKeyDown, onBlur, ...rest
  } = useFieldProps(props);
  const { combobox: t } = useWords().labels;
  const empty = emptyProp === undefined ? t.empty : emptyProp;
  const placeholder = placeholderProp ?? t.placeholder;
  const [inner, setInner] = useState<T | undefined>(defaultValue);
  const value = valueProp ?? inner;
  const labelFor = (v: T | undefined) => {
    const o = options.find((x) => x.value === v);
    return o ? (o.textValue ?? (typeof o.label === "string" ? o.label : String(o.value))) : "";
  };
  const [query, setQuery] = useState(() => labelFor(value));
  const [typing, setTyping] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const floating = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => { if (!typing) setQuery(labelFor(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const match = typing ? matcher(query, filter) : undefined;
    return match ? options.filter(match) : options;
  }, [options, query, typing, filter]);

  const pick = (v: T) => {
    if (valueProp === undefined) setInner(v);
    onValueChange?.(v);
    setTyping(false);
    setQuery(labelFor(v));
    setOpen(false);
  };
  const reset = () => { setTyping(false); setQuery(labelFor(value)); setOpen(false); };
  /** Open showing every option, with the current choice highlighted. */
  const openAll = () => {
    setTyping(false);
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };

  useLayer({
    open, floating, side: "bottom", align: "start", matchWidth: true, offset: 4,
    anchor: () => rectOf(wrapRef.current),
    inside: () => [wrapRef.current],
    onDismiss: reset,
  });
  useEffect(() => { if (active >= shown.length) setActive(Math.max(0, shown.length - 1)); }, [shown, active]);

  return (
    <div ref={wrapRef} className={cx("amo-combobox", className)} style={style}>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && shown.length ? `${listId}-${active}` : undefined}
        autoComplete="off"
        className="amo-input"
        placeholder={placeholder}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setTyping(true); setActive(0); setOpen(true); }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.defaultPrevented) return;
          const move = (i: number) => { e.preventDefault(); if (!open) setOpen(true); setActive(i); };
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); openAll(); return; }
          if (e.key === "ArrowDown") return move(nextEnabled(shown, active, 1));
          if (e.key === "ArrowUp") return move(nextEnabled(shown, active, -1));
          if (e.key === "Enter" && open) { e.preventDefault(); const o = shown[active]; if (o && !o.disabled) pick(o.value); return; }
          if (e.key === "Escape") {
            if (open) { e.preventDefault(); reset(); }
            else if (query) { e.preventDefault(); setQuery(""); setTyping(true); }
          }
        }}
        onBlur={(e) => { onBlur?.(e); if (!wrapRef.current?.contains(e.relatedTarget as Node)) reset(); }}
        {...rest}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={t.toggle}
        className="amo-combobox__toggle"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => { if (open) reset(); else { openAll(); inputRef.current?.focus(); } }}
      >
        <span aria-hidden="true">▾</span>
      </button>
      {name !== undefined && <input type="hidden" name={name} value={value ?? ""} />}
      {open && (
        <div ref={floating} popover="manual" className="amo-pop">
          <Listbox id={listId} options={shown} value={value} active={active} setActive={setActive} onPick={pick} empty={empty} label={props["aria-label"]} />
        </div>
      )}
    </div>
  );
}

/* ============================================================
   SearchList: a search field over a listbox, for a Popover
   ============================================================ */
export interface SearchListProps<T extends string = string> extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Names the search field and the list for screen readers: "Search members". */
  label: string;
  /**
   * The choices, also in groups (`{ type: "group", label, options }`) and with lines between them
   * (`{ type: "separator" }`), as in SelectMenu. A group without a match is left out.
   */
  options: readonly ListEntry<T>[];
  /** The current choice. It gets the ✓, and the highlight starts on it. Leave it out when a pick is an action. */
  value?: T;
  /** Called with the option that was clicked or picked with Enter. Close the Popover here. */
  onPick: (value: T) => void;
  /** Controlled search text. */
  query?: string;
  /** Called with the new search text, for example to load results. */
  onQueryChange?: (query: string) => void;
  /**
   * Custom matching. Default: the option text contains the query, case-insensitive. `false` shows `options`
   * as they are, when you or your server filter them.
   */
  filter?: ((option: ListOption<T>, query: string) => boolean) | false;
  /** More options are on their way: shows a busy row under the ones that are there. */
  loading?: boolean;
  /** Shown when there are no options. It may hold a button, such as "Retry" after an error. */
  empty?: ReactNode;
  /** Shown while the search field is empty. */
  placeholder?: string;
}
/**
 * A search field over a list, to put in a `<Popover flush>` behind a button. It can load its options, and a
 * pick can set a value or run an action.
 * ```tsx
 * <Popover flush label="Add member" trigger={<Button>Add member</Button>} open={open} onOpenChange={setOpen}>
 *   <SearchList label="Search members" options={members} onPick={(id) => { add(id); setOpen(false); }} />
 * </Popover>
 * ```
 */
export function SearchList<T extends string = string>({
  label, options, value, onPick, query: queryProp, onQueryChange, filter, loading, empty, placeholder, className, ...rest
}: SearchListProps<T>) {
  const { combobox: t, dataState } = useWords().labels;
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [typed, setTyped] = useState("");
  const query = queryProp ?? typed;
  const search = query.trim();

  const shown = useMemo(() => filterEntries(options, filter === false ? undefined : matcher(query, filter)), [options, query, filter]);
  const flat = useMemo(() => optionsOf(shown), [shown]);

  // The highlight is an option, not a place in the list: results that load later must not slip another one under Enter.
  const [held, setHeld] = useState<{ search: string; value: T } | null>(null);
  const heldAt = held?.search === search ? flat.findIndex((o) => o.value === held.value) : -1;
  const chosenAt = search ? -1 : flat.findIndex((o) => o.value === value && !o.disabled);
  const active = heldAt >= 0 ? heldAt : chosenAt >= 0 ? chosenAt : flat.findIndex((o) => !o.disabled);
  const setActive = (i: number) => { if (flat[i]) setHeld({ search, value: flat[i].value }); };
  useLayoutEffect(() => {
    if (heldAt < 0 && active >= 0) setActive(active);
  });
  // Rows that move under a resting pointer also send events. Only a pointer that moves picks a row.
  const pointer = useRef("");
  const moved = (e: PointerEvent) => {
    const before = pointer.current;
    pointer.current = `${e.clientX} ${e.clientY}`;
    return before !== "" && before !== pointer.current;
  };

  // A pick usually closes the panel around it, which would drop focus: give it back to what had it before.
  const gaveBack = useRef(false);
  useLayoutEffect(() => {
    const input = inputRef.current!;
    const root = input.parentElement!;
    const before = document.activeElement;
    if (gaveBack.current) input.focus({ preventScroll: true }); // StrictMode runs effects twice
    return () => {
      if (!root.contains(document.activeElement)) return;
      gaveBack.current = true;
      if (before instanceof HTMLElement && before !== document.body) before.focus({ preventScroll: true });
    };
  }, []);
  // A Retry button in `empty` goes away once it is pressed. Focus then belongs in the field, not on the page.
  const inStatus = useRef(false);
  const statusRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!inStatus.current || statusRef.current?.contains(document.activeElement)) return;
    inStatus.current = false;
    inputRef.current?.focus({ preventScroll: true });
  });

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Enter and the arrows belong to the input method. Safari ends composition before the Enter that did it: 229.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(nextEnabled(flat, active, 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(nextEnabled(flat, active, -1)); }
    else if (e.key === "Enter") {
      e.preventDefault(); // never submits a form around it
      const o = flat[active];
      if (o && !o.disabled && !e.repeat) onPick(o.value); // a repeat is the Enter that opened the popover, still held
    }
  };

  return (
    <div className={cx("amo-search-list", className)} {...rest}>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={flat.length > 0}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        data-autofocus=""
        className="amo-search-list__input"
        placeholder={placeholder ?? t.placeholder}
        value={query}
        onChange={(e) => { setTyped(e.target.value); onQueryChange?.(e.target.value); }}
        onKeyDown={onKeyDown}
      />
      <Listbox
        id={listId}
        options={shown}
        value={value}
        active={active}
        setActive={setActive}
        onPick={onPick}
        label={label}
        search={{ query: search, busy: loading, moved }}
      />
      <div
        ref={statusRef}
        role="status"
        className="amo-search-list__status"
        onFocus={() => { inStatus.current = true; }}
        onBlur={() => { inStatus.current = false; }}
      >
        {loading
          ? <div className="amo-search-list__busy"><Spinner size="sm" label={null} />{dataState.loading}</div>
          : flat.length === 0 && empty !== null && <div className="amo-search-list__empty">{empty === undefined ? t.empty : empty}</div>}
      </div>
    </div>
  );
}

/* ============================================================
   Sheet and Drawer (modal side panels on <dialog>)
   ============================================================ */
export interface SheetProps extends Omit<ComponentPropsWithRef<"dialog">, "open" | "title"> {
  /** Is it shown? Always controlled. */
  open: boolean;
  /**
   * Called with false before the user closes it, and why: `details.reason`. It stays open until you
   * set `open` to false.
   */
  onOpenChange: OpenChangeHandler;
  /** Edge it slides from. Default "end": right in English, left in Arabic. left and right never flip. */
  side?: "start" | "end" | "left" | "right" | "top" | "bottom";
  /** The heading, and the accessible name. */
  title: ReactNode;
  /** Mono label in the header bar. Default "Panel". `false` shows none; the ✕ stays. */
  label?: ReactNode | false;
  /** A line of text under the title, and the accessible description. */
  description?: ReactNode;
  /**
   * Your own head in place of the title and description, such as a title with a button beside it. `title` and
   * `description` are still there for screen readers, so they still name and describe the panel.
   */
  header?: ReactNode;
  /** Keep the title for screen readers only. It still names the panel. */
  hideTitle?: boolean;
  /** Keep the description for screen readers only. It still describes the panel. */
  hideDescription?: boolean;
  /** Below the content, usually buttons. */
  footer?: ReactNode;
  /** Width (left/right) or height (top/bottom). Default 420px. */
  size?: string | number;
  /** Esc, backdrop click and ✕ close it. Default true. */
  dismissible?: boolean;
}
/** A modal panel that slides in from an edge: filters, details, mobile navigation. */
export function Sheet({
  open, onOpenChange, side = "end", title, label, description, header, hideTitle, hideDescription, footer, size, dismissible = true,
  className, style, children, onCancel, onClose, onClick, ...rest
}: SheetProps) {
  const { labels: t } = useWords();
  const ref = useRef<HTMLDialogElement>(null);
  const closing = useDialogClose(open, onOpenChange, dismissible);
  const titleId = useId();
  const descId = useId();
  useEffect(() => {
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  const sizeVar = typeof size === "number" ? `${size}px` : size;
  return (
    <dialog
      ref={ref}
      className={cx("amo-sheet", `amo-sheet--${side}`, className)}
      style={sizeVar ? ({ "--sheet-size": sizeVar, ...style } as CSSProperties) : style}
      aria-labelledby={titleId}
      aria-describedby={description != null ? descId : undefined}
      onCancel={(e) => { onCancel?.(e); closing.onCancel(e); }}
      onClose={(e) => { onClose?.(e); closing.onClose(e); }}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && dismissible && e.target === e.currentTarget) closing.ask("outside", e.nativeEvent);
      }}
      {...rest}
    >
      {open && (
        <>
          {side === "bottom" && <span className="amo-sheet__handle" aria-hidden="true" />}
          <DialogHead onClose={dismissible ? (e) => closing.ask("close-button", e) : undefined}>
            {label === undefined ? t.sheet.label : label === false ? null : label}
          </DialogHead>
          <div className="amo-sheet__body">
            <DialogHeading
              titleId={titleId} descId={descId} titleClass="amo-sheet__title" title={title} description={description}
              header={header} hideTitle={hideTitle} hideDescription={hideDescription}
            />
            {children}
          </div>
          {footer != null && <div className="amo-dialog__foot amo-sheet__foot">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

/** A bottom sheet with a grab handle: the mobile-friendly modal. */
export function Drawer(props: Omit<SheetProps, "side">) {
  return <Sheet side="bottom" {...props} />;
}

/* ============================================================
   Alert dialog: a confirmation that must be answered
   ============================================================ */
export interface AlertDialogProps {
  /** Is it shown? Always controlled. */
  open: boolean;
  /** Called with false for Cancel and Esc, and why: `details.reason` is `"cancel-button"` or `"escape"`. */
  onOpenChange: OpenChangeHandler;
  /** The question, and the accessible name. */
  title: ReactNode;
  /** A line of text under the title. */
  description?: ReactNode;
  /** More content under the description. */
  children?: ReactNode;
  /** Text of the button that goes ahead. */
  confirmLabel?: ReactNode;
  /** Text of the safe button. */
  cancelLabel?: ReactNode;
  /** Called by the confirm button. Close it yourself. */
  onConfirm: () => void;
  /** "fault" for destructive actions (default), "accent" for important but safe ones. */
  tone?: "fault" | "accent" | "default";
  /** Mono text in the header bar. `false` shows none. */
  label?: ReactNode | false;
  /** Shows a busy confirm button and blocks closing, while the action runs. */
  busy?: boolean;
}
/**
 * role="alertdialog": no ✕ and no backdrop close, so the user picks an answer.
 * Esc still means Cancel, and Cancel has focus first, so the safe choice is the default.
 */
export function AlertDialog({
  open, onOpenChange, title, description, children, confirmLabel, cancelLabel,
  onConfirm, tone = "fault", label, busy,
}: AlertDialogProps) {
  const { alertDialog: t } = useWords().labels;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      role="alertdialog"
      size="sm"
      tone={tone}
      title={title}
      description={description}
      label={label === false ? false : label ?? (tone === "fault" ? t.faultLabel : t.label)}
      dismissible={false}
      onCancel={(e) => { if (!busy) askOpen(onOpenChange, false, "escape", e.nativeEvent); }}
      footer={
        <>
          <Button autoFocus disabled={busy} onClick={(e) => askOpen(onOpenChange, false, "cancel-button", e.nativeEvent)}>{cancelLabel ?? t.cancel}</Button>
          <Button variant={tone === "fault" ? "danger" : tone === "accent" ? "accent" : "ink"} busy={busy} onClick={onConfirm}>
            {confirmLabel ?? t.confirm}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
