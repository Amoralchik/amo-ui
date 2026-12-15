import {
  Children, isValidElement, useEffect, useId, useRef, useState,
  type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type ReactNode,
} from "react";
import { cx, frameClass, inlineKey, px, seededRandom, vars, type Frame, type Length } from "../utils";
import { useLink } from "../link";
import { Button } from "./Button";
import { useWords } from "./Provider";
import type { Tone } from "./Primitives";

/* ============================================================
   Accordion: native <details>, so it works with no JS
   ============================================================ */
export interface AccordionItem {
  /** Also the element's id, so links to #id work. */
  id: string;
  /** The row that opens it. */
  title: ReactNode;
  /** What it opens. */
  content: ReactNode;
  /** Mono note on the right of the header: "3 RULES", "BETA". */
  meta?: ReactNode;
  /** Can't be opened. */
  disabled?: boolean;
}
export interface AccordionProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onChange"> {
  /** What it shows, in order. */
  items: readonly AccordionItem[];
  /** single: opening one closes the others (native `<details name>`). Default "multiple". */
  type?: "single" | "multiple";
  /** Ids open on first render. */
  defaultOpen?: readonly string[];
  /** Called when the user opens or closes an item. */
  onOpenChange?: (id: string, open: boolean) => void;
  /** Two-digit numbers before the titles: 01, 02… */
  numbered?: boolean;
}
/**
 * Ruled disclosure list. Built on `<details>`/`<summary>`: keyboard, find-in-page and
 * prerendered pages work without any script.
 */
export function Accordion({
  items, type = "multiple", defaultOpen = [], onOpenChange, numbered, className, ...rest
}: AccordionProps) {
  const group = useId();
  return (
    <div className={cx("amo-accordion", numbered && "amo-accordion--numbered", className)} {...rest}>
      {items.map((item, i) => (
        <details
          key={item.id}
          id={item.id}
          name={type === "single" ? group : undefined}
          open={defaultOpen.includes(item.id) || undefined}
          className="amo-accordion__item"
          onToggle={(e) => onOpenChange?.(item.id, e.currentTarget.open)}
          aria-disabled={item.disabled || undefined}
        >
          <summary
            className="amo-accordion__head"
            tabIndex={item.disabled ? -1 : undefined}
            onClick={item.disabled ? (e) => e.preventDefault() : undefined}
          >
            {numbered && <span className="amo-accordion__num">{String(i + 1).padStart(2, "0")}</span>}
            <span className="amo-accordion__title">{item.title}</span>
            {item.meta != null && <span className="amo-accordion__meta">{item.meta}</span>}
            <span className="amo-accordion__icon" aria-hidden="true" />
          </summary>
          <div className="amo-accordion__body">{item.content}</div>
        </details>
      ))}
    </div>
  );
}

/* ============================================================
   Collapsible: one disclosure, controlled or not
   ============================================================ */
export interface CollapsibleProps extends Omit<ComponentPropsWithRef<"details">, "open" | "onToggle"> {
  /** The always-visible row that toggles it. */
  summary: ReactNode;
  /** Controlled state. */
  open?: boolean;
  /** Open at first, when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
}
/** Show-more section on `<details>`. Pass `open` to control it. */
export function Collapsible({ summary, open, defaultOpen, onOpenChange, className, children, ...rest }: CollapsibleProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (open !== undefined && ref.current && ref.current.open !== open) ref.current.open = open;
  }, [open]);
  return (
    <details
      ref={ref}
      className={cx("amo-collapsible", className)}
      open={(open ?? defaultOpen) || undefined}
      onToggle={(e) => {
        const now = e.currentTarget.open;
        if (now !== open) onOpenChange?.(now);
      }}
      {...rest}
    >
      <summary className="amo-collapsible__head">
        <span className="amo-collapsible__icon" aria-hidden="true" />
        {summary}
      </summary>
      <div className="amo-collapsible__body">{children}</div>
    </details>
  );
}

/* ============================================================
   Avatar
   ============================================================ */
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
const AVATAR_PX: Record<AvatarSize, number> = { xs: 24, sm: 32, md: 40, lg: 56, xl: 80 };

export interface AvatarProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** Person or thing it shows. Used for the alt text and the initials fallback. */
  name: string;
  /** The picture. Without one, or when it fails to load, the initials show. */
  src?: string;
  /** 24, 32, 40, 56 or 80px. */
  size?: AvatarSize;
  /** Square by default, like the rest of the system. */
  shape?: "square" | "round";
  /** Small status square in the corner. */
  status?: "ok" | "warn" | "fault" | "accent" | "idle";
  /** Hide from screen readers when the name is already next to it. */
  decorative?: boolean;
}
const initials = (name: string) =>
  name.replace(/^[@#]/, "").split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
const FALLBACK_TONES = ["ink", "accent", "paper"] as const;

/** Image with an initials fallback (also used when the image fails to load). */
export function Avatar({
  name, src, size = "md", shape = "square", status, decorative, className, style, ...rest
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const tone = FALLBACK_TONES[Math.floor(seededRandom(name)() * FALLBACK_TONES.length)];
  const showImg = src && !failed;
  return (
    <span
      className={cx("amo-avatar", shape === "round" && "amo-avatar--round", !showImg && `amo-avatar--${tone}`, className)}
      style={vars(style, { "--avatar": `${AVATAR_PX[size]}px` })}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      {...rest}
    >
      {showImg ? <img src={src} alt="" onError={() => setFailed(true)} /> : <span aria-hidden="true">{initials(name)}</span>}
      {status && <span className={`amo-avatar__status amo-avatar__status--${status}`} aria-hidden="true" />}
    </span>
  );
}

export interface AvatarGroupProps extends ComponentPropsWithRef<"div"> {
  /** Show at most this many, then "+N". */
  max?: number;
  /** Accessible summary, e.g. "12 members in voice". */
  label?: string;
}
/** Overlapping stack of Avatars. */
export function AvatarGroup({ max, label, className, children, ...rest }: AvatarGroupProps) {
  const { labels: t } = useWords();
  const all = Children.toArray(children).filter(isValidElement);
  const shown = max !== undefined ? all.slice(0, max) : all;
  const extra = all.length - shown.length;
  const size = (all[0]?.props as AvatarProps | undefined)?.size ?? "md";
  return (
    <div role="group" aria-label={label} className={cx("amo-avatar-group", className)} {...rest}>
      {shown}
      {extra > 0 && (
        <span className="amo-avatar amo-avatar--more" style={{ "--avatar": `${AVATAR_PX[size]}px` } as CSSProperties} aria-label={t.avatarGroup.more(extra)} role="img">
          <span aria-hidden="true">+{extra}</span>
        </span>
      )}
    </div>
  );
}

/* ============================================================
   Badge: compact counts and markers
   ============================================================ */
export interface BadgeProps extends ComponentPropsWithRef<"span"> {
  /** Accent by default. */
  tone?: Tone;
  /** Show a number; above `max` it reads "99+". */
  count?: number;
  /** A higher count reads "99+". */
  max?: number;
  /** A bare square marker, no text (pair it with visible or sr-only text). */
  dot?: boolean;
}
/** Solid count or short marker: "3", "99+", "NEW". For labels with borders, use Tag. */
export function Badge({ tone = "accent", count, max = 99, dot, className, children, ...rest }: BadgeProps) {
  const text = count !== undefined ? (count > max ? `${max}+` : String(count)) : children;
  return (
    <span className={cx("amo-badge", `amo-badge--${tone}`, dot && "amo-badge--dot", className)} {...rest}>
      {!dot && text}
    </span>
  );
}

/* ============================================================
   Skeleton
   ============================================================ */
export interface SkeletonProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** A number is px. */
  width?: Length;
  /** A number is px. */
  height?: Length;
  /** "rect" by default. */
  shape?: "rect" | "text" | "circle";
  /** For text: number of lines; the last one is shorter. */
  lines?: number;
}
/**
 * Placeholder while data loads. Decorative: mark the region `aria-busy="true"`
 * and keep a text status for screen readers.
 */
export function Skeleton({ width, height, shape = "rect", lines = 1, className, style, ...rest }: SkeletonProps) {
  if (shape === "text" && lines > 1) {
    return (
      <span className={cx("amo-skeleton-lines", className)} style={vars(style, { width: px(width) })} aria-hidden="true" {...rest}>
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className="amo-skeleton amo-skeleton--text" style={i === lines - 1 ? { width: "62%" } : undefined} />
        ))}
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cx("amo-skeleton", `amo-skeleton--${shape}`, className)}
      style={{ width: px(width), height: px(height), ...style }}
      {...rest}
    />
  );
}

/* ============================================================
   Empty state
   ============================================================ */
export interface EmptyProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  /** What is missing. */
  title: ReactNode;
  /** Why, and what to do about it. */
  description?: ReactNode;
  /** Glyph or small illustration. Default "∅", and "✕" for a fault. */
  icon?: ReactNode;
  /** Buttons under the text. */
  actions?: ReactNode;
  /** Mono code above the title: "ERR 0 / NO DATA". */
  label?: ReactNode;
  /** How big it is. */
  size?: "sm" | "md";
  /** "fault": something failed, rather than nothing to show. */
  tone?: "neutral" | "fault";
  /** Dashed frame around it. Default true. */
  framed?: boolean;
  /** "brackets" swaps the dashes for a hairline box with corner brackets. Default: what the skin sets. */
  frame?: Frame;
}
/** "Nothing here yet", or "this failed", with one clear next step. */
export function Empty({
  title, description, tone = "neutral", icon = tone === "fault" ? "✕" : "∅", actions, label, size = "md", framed = true, frame, className, ...rest
}: EmptyProps) {
  return (
    <div className={cx("amo-empty", size === "sm" && "amo-empty--sm", tone === "fault" && "amo-empty--fault", framed && "amo-empty--framed", frameClass(frame), className)} {...rest}>
      <span className="amo-empty__icon" aria-hidden="true">{icon}</span>
      {label != null && <span className="amo-empty__label">{label}</span>}
      <p className="amo-empty__title">{title}</p>
      {description != null && <p className="amo-empty__desc">{description}</p>}
      {actions != null && <div className="amo-empty__actions">{actions}</div>}
    </div>
  );
}

/** @internal What to tell the user about an error: its own words, if it has any. */
export const errorText = (error: unknown): string | undefined =>
  error instanceof Error ? error.message : typeof error === "string" ? error : undefined;

/* ============================================================
   Data state
   ============================================================ */
export interface DataStateProps<T = unknown> {
  /** "pending" and "loading" mean the same, so a query's own status fits. */
  status: "pending" | "loading" | "error" | "success";
  /**
   * The loaded data. With it, what is on screen stays through a refetch and through a failed one,
   * and null or an empty list shows `empty`. Without it, use `isEmpty`.
   */
  data?: T;
  /** Overrides what counts as empty: null and empty lists. */
  isEmpty?: boolean;
  /** An Error or a sentence, shown under the title. An element replaces the whole message. */
  error?: unknown;
  /** Adds a "Try again" button to the error. */
  onRetry?: () => void;
  /** Nothing to show: an <Empty>. */
  empty?: ReactNode;
  /** Placeholder for the first load, best in the shape of the content. Default: one skeleton block. */
  loading?: ReactNode;
  /** The content. As a function it only runs when there is data. */
  children: ReactNode | ((data: NonNullable<T>) => ReactNode);
}
/**
 * Loading, then an error, an empty state or the content. Draws no element around them.
 * ```tsx
 * <DataState status={query.status} data={query.data} error={query.error} onRetry={query.refetch}
 *   loading={<MembersSkeleton />} empty={<Empty title="No members yet" />}>
 *   {(members) => <Table columns={columns} rows={members} />}
 * </DataState>
 * ```
 */
export function DataState<T = unknown>(props: DataStateProps<T>) {
  const { status, data, isEmpty, error, onRetry, empty, loading, children } = props;
  const { labels: { dataState: t } } = useWords();
  // Without `data`: content was shown, and no new load has started since.
  const [shown, setShown] = useState(false);
  const next = status === "success" || (status === "error" && shown);
  if (next !== shown) setShown(next);
  const ready = status === "success" || ("data" in props ? data != null : next);

  let view: ReactNode;
  if (ready) {
    const none = isEmpty ?? ("data" in props && (data == null || (Array.isArray(data) && data.length === 0 && empty !== undefined)));
    view = none ? empty : typeof children === "function" ? children(data as NonNullable<T>) : children;
  } else if (status === "error") {
    view = isValidElement(error) ? error : (
      <Empty
        role="alert"
        tone="fault"
        title={t.error}
        description={errorText(error)}
        actions={onRetry && <Button size="sm" onClick={() => onRetry()}>{t.retry}</Button>}
      />
    );
  } else view = loading ?? <Skeleton height={160} />;
  return (
    <>
      <span className="amo-sr-only" role="status">{!ready && status !== "error" ? t.loading : ""}</span>
      {view}
    </>
  );
}

/* ============================================================
   Item: a row with media, text and actions
   ============================================================ */
export interface ItemProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  /** In front, usually an `Avatar` or an icon. */
  media?: ReactNode;
  /** The heading. */
  title: ReactNode;
  /** A line of text under the title. */
  description?: ReactNode;
  /** Right side, before actions: a value, a date, a Tag. */
  meta?: ReactNode;
  /** Buttons on the right. They stay clickable when the row is a link. */
  actions?: ReactNode;
  /** Makes the whole row a link (the title is the link; actions stay separate). */
  href?: string;
  /** Passed to the link. */
  target?: string;
  /** Passed to the link. */
  rel?: string;
  /** How big it is. */
  size?: "sm" | "md";
  /** "outline" and "muted" stand alone, for settings rows. */
  variant?: "plain" | "outline" | "muted";
}
/** One row: avatar or icon, title and description, meta, actions. Lists, settings, search results. */
export function Item({
  media, title, description, meta, actions, href, target, rel, size = "md", variant = "plain", className, ...rest
}: ItemProps) {
  const link = useLink();
  return (
    <div
      className={cx("amo-item", size === "sm" && "amo-item--sm", variant !== "plain" && `amo-item--${variant}`, href !== undefined && "amo-item--link", className)}
      {...rest}
    >
      {media != null && <span className="amo-item__media">{media}</span>}
      <span className="amo-item__body">
        <span className="amo-item__title">
          {href !== undefined ? link({ href, target, rel: rel ?? (target === "_blank" ? "noopener" : undefined), className: "", children: title }) : title}
        </span>
        {description != null && <span className="amo-item__desc">{description}</span>}
      </span>
      {meta != null && <span className="amo-item__meta">{meta}</span>}
      {actions != null && <span className="amo-item__actions">{actions}</span>}
    </div>
  );
}

export interface ItemGroupProps extends ComponentPropsWithRef<"ul"> {}
/** A ruled list of Items. Wrap each Item in nothing: the group adds the list markup. */
export function ItemGroup({ className, children, ...rest }: ItemGroupProps) {
  return (
    <ul role="list" className={cx("amo-item-group", className)} {...rest}>
      {Children.map(children, (child) => (child == null || child === false ? null : <li>{child}</li>))}
    </ul>
  );
}

/* ============================================================
   Aspect ratio
   ============================================================ */
export interface AspectRatioProps extends ComponentPropsWithRef<"div"> {
  /** Width / height. Default 16 / 9. */
  ratio?: number;
}
/** Box with a fixed shape; media inside fills it. */
export function AspectRatio({ ratio = 16 / 9, className, style, ...rest }: AspectRatioProps) {
  return <div className={cx("amo-ratio", className)} style={{ aspectRatio: String(ratio), ...style }} {...rest} />;
}

/* ============================================================
   Scroll area
   ============================================================ */
export interface ScrollAreaProps extends ComponentPropsWithRef<"div"> {
  /** Scrolls from this height on. */
  maxHeight?: Length;
  /** Which way it scrolls. Default "vertical". */
  orientation?: "vertical" | "horizontal" | "both";
  /** Accessible name; it is focusable so keyboard users can scroll it. */
  label: string;
}
/** A focusable scroll region with thin ink scrollbars and fading edges. */
export function ScrollArea({ maxHeight, orientation = "vertical", label, className, style, ...rest }: ScrollAreaProps) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cx("amo-scroll", `amo-scroll--${orientation}`, className)}
      style={{ maxHeight: px(maxHeight), ...style }}
      {...rest}
    />
  );
}

/* ============================================================
   Toggle and toggle group
   ============================================================ */
export interface ToggleProps extends Omit<ComponentPropsWithRef<"button">, "onChange"> {
  /** Controlled state. */
  pressed?: boolean;
  /** On at first, when uncontrolled. */
  defaultPressed?: boolean;
  /** Called when it is switched. */
  onPressedChange?: (pressed: boolean) => void;
  /** How big it is. */
  size?: "sm" | "md";
}
/** A button that stays on: aria-pressed. For icon-only toggles pass aria-label. */
export function Toggle({ pressed, defaultPressed, onPressedChange, size = "md", className, onClick, type = "button", ...rest }: ToggleProps) {
  const [inner, setInner] = useState(defaultPressed ?? false);
  const on = pressed ?? inner;
  return (
    <button
      type={type}
      aria-pressed={on}
      className={cx("amo-toggle", size === "sm" && "amo-toggle--sm", className)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (pressed === undefined) setInner(!on);
        onPressedChange?.(!on);
      }}
      {...rest}
    />
  );
}

export interface ToggleGroupItem<T extends string = string> {
  /** Controlled value. */
  value: T;
  /** The visible text. */
  label: ReactNode;
  /** Needed when label is only an icon. */
  "aria-label"?: string;
  /** Can't be used. */
  disabled?: boolean;
}
interface ToggleGroupBase<T extends string> extends Omit<ComponentPropsWithRef<"div">, "defaultValue" | "onChange"> {
  /** The buttons. */
  items: readonly ToggleGroupItem<T>[];
  /** Accessible name of the group. */
  label: string;
  /** How big it is. */
  size?: "sm" | "md";
  /** "pills": separate boxes that wrap onto more lines, for filters with many options. Default "joined". */
  variant?: "joined" | "pills";
}
export interface ToggleGroupSingleProps<T extends string = string> extends ToggleGroupBase<T> {
  /** One button at a time, or any number of them. */
  type: "single";
  /** Pressing the active button keeps it on. */
  required?: false;
  /** Controlled value. */
  value?: T | null;
  /** First value, when uncontrolled. */
  defaultValue?: T | null;
  /** Called with what is on: one value or null, or a list for "multiple". */
  onValueChange?: (value: T | null) => void;
}
/** Like single, but once a button is on, one always is. */
export interface ToggleGroupRequiredProps<T extends string = string> extends ToggleGroupBase<T> {
  type: "single";
  required: true;
  value?: T | null;
  defaultValue?: T | null;
  onValueChange?: (value: T) => void;
}
export interface ToggleGroupMultipleProps<T extends string = string> extends ToggleGroupBase<T> {
  type: "multiple";
  /** The most that can be on. At the limit the others are disabled, and a line under the buttons says why. */
  max?: number;
  value?: readonly T[];
  defaultValue?: readonly T[];
  onValueChange?: (value: T[]) => void;
}
export type ToggleGroupProps<T extends string = string> = ToggleGroupSingleProps<T> | ToggleGroupRequiredProps<T> | ToggleGroupMultipleProps<T>;

/**
 * Toggle buttons, joined or as pills. single: one or none on (pressing the active one turns it off, unless `required`);
 * multiple: any combination. One tab stop; arrow keys move between buttons.
 * For a required one-of-N choice with form semantics, use Segmented.
 */
export function ToggleGroup<T extends string = string>(props: ToggleGroupProps<T>) {
  const {
    items, label, size = "md", variant = "joined", className, onKeyDown,
    type: _type, value: _value, defaultValue: _default, onValueChange: _change, required: _required, max: _max, ...rest
  } = props as ToggleGroupProps<T> & { required?: boolean; max?: number };
  const { toggleGroup: t } = useWords().labels;

  const initial: T[] = props.type === "single"
    ? (props.defaultValue != null ? [props.defaultValue] : [])
    : [...(props.defaultValue ?? [])];
  const [inner, setInner] = useState<T[]>(initial);
  const controlled = props.value !== undefined;
  const current: readonly T[] = props.type === "single"
    ? (controlled ? (props.value != null ? [props.value] : []) : inner)
    : (controlled ? props.value! : inner);
  const [focus, setFocus] = useState(() => Math.max(0, items.findIndex((it) => current.includes(it.value))));
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const max = props.type === "multiple" ? props.max : undefined;
  const full = max !== undefined && current.length >= max;
  const isOff = (it: ToggleGroupItem<T>) => !!it.disabled || (full && !current.includes(it.value));
  // The tab stop can't be a disabled button.
  const stop = items[focus] && !isOff(items[focus]) ? focus : items.findIndex((it) => !isOff(it));

  const press = (v: T) => {
    if (props.type === "single") {
      if (props.required) {
        if (current.includes(v)) return;
        if (!controlled) setInner([v]);
        props.onValueChange?.(v);
        return;
      }
      const next = current.includes(v) ? null : v;
      if (!controlled) setInner(next === null ? [] : [next]);
      props.onValueChange?.(next);
    } else {
      const next = current.includes(v) ? current.filter((x) => x !== v) : [...current, v];
      if (!controlled) setInner(next);
      props.onValueChange?.(next);
    }
  };
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let step = keys[inlineKey(e)];
    if (e.key === "Home" || e.key === "End") step = 0;
    if (step === undefined) return;
    e.preventDefault();
    const n = items.length;
    const from = refs.current.indexOf(document.activeElement as HTMLButtonElement);
    let i = e.key === "Home" ? -1 : e.key === "End" ? n : from >= 0 ? from : stop;
    const dir = e.key === "End" ? -1 : step || 1;
    for (let k = 0; k < n; k++) {
      i = (i + dir + n) % n;
      if (!isOff(items[i]!)) break;
    }
    setFocus(i);
    refs.current[i]?.focus();
  };

  return (
    <div role="group" aria-label={label} className={cx("amo-toggle-group", variant === "pills" && "amo-toggle-group--pills", className)} onKeyDown={move} {...rest}>
      {items.map((it, i) => (
        <button
          key={it.value}
          ref={(el) => { refs.current[i] = el; }}
          type="button"
          tabIndex={i === stop ? 0 : -1}
          aria-pressed={current.includes(it.value)}
          aria-label={it["aria-label"]}
          disabled={isOff(it)}
          className={cx("amo-toggle", size === "sm" && "amo-toggle--sm")}
          onFocus={() => setFocus(i)}
          onClick={() => press(it.value)}
        >
          {it.label}
        </button>
      ))}
      {max !== undefined && <p role="status" className="amo-toggle-group__note">{full && t.limit(max)}</p>}
    </div>
  );
}
