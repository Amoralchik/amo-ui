import { Children, Fragment, isValidElement, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from "react";
import { useLink } from "../link";
import { useWords } from "./Provider";
import { cx, isolate, space, vars, type Space } from "../utils";

/* ---------------- Link ---------------- */
export interface LinkProps extends ComponentPropsWithRef<"a"> {
  /** `arrow` → stays on the site, `ext` ↗ leaves it. Default: `ext` when target="_blank", else plain. */
  kind?: "plain" | "arrow" | "ext";
  /** No underline until hover. */
  quiet?: boolean;
  /** Accent-colored text (AA-safe). */
  accent?: boolean;
}

/** Underlined link. External links (`target="_blank"`) get ↗ and rel="noopener noreferrer". */
export function Link({ kind, quiet, accent, className, target, rel, href, ...rest }: LinkProps) {
  const link = useLink();
  const external = target === "_blank";
  const k = kind ?? (external ? "ext" : "plain");
  const props = {
    target,
    rel: rel ?? (external ? "noopener noreferrer" : undefined),
    className: cx("amo-link", k !== "plain" && `amo-link--${k}`, quiet && "amo-link--quiet", accent && "amo-link--accent", className) ?? "",
    ...rest,
  };
  return href === undefined ? <a {...props} /> : link({ href, ...props });
}

/* ---------------- Tag & Dot ---------------- */
export type Tone = "default" | "accent" | "ink" | "ok" | "warn" | "fault";

export interface TagProps extends ComponentPropsWithRef<"span"> {
  /** Color of the label. */
  tone?: Tone;
  /** How big it is. */
  size?: "md" | "lg";
  /** Leading status dot. */
  dot?: boolean;
}
/** Mono label in a hairline box: categories, versions, states. */
export function Tag({ tone = "default", size = "md", dot, className, children, ...rest }: TagProps) {
  return (
    <span className={cx("amo-tag", tone !== "default" && `amo-tag--${tone}`, size === "lg" && "amo-tag--lg", className)} {...rest}>
      {dot && <span className="amo-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

/* ---------------- Chip ---------------- */
export interface ChipProps extends ComponentPropsWithRef<"span"> {
  /** Leading icon. Decorative: hidden from screen readers. */
  icon?: ReactNode;
  /** A number or short value before the text: "+1", "12". Signs stay in front under right to left. */
  value?: ReactNode;
  /** Color of `value`. The text keeps the chip's color, so the value has to make sense without it. */
  valueTone?: Exclude<Tone, "default" | "ink">;
  /** Adds a remove button after the text. Pressing it moves focus to the next chip's button, or the one before. */
  onRemove?: () => void;
  /** Name of the remove button. Default: "Remove" and the text. Give it when the children aren't plain text. */
  removeLabel?: string;
}
/** Before a chip goes, focus the remove button of the next chip, or else the one before, so focus isn't lost. */
function handOnFocus(button: HTMLButtonElement) {
  if (button.ownerDocument.activeElement !== button) return;
  const chip = button.closest(".amo-chip");
  const next = (el: Element | null | undefined, step: "next" | "prev"): HTMLElement | null => {
    for (let c = el; c; c = step === "next" ? c.nextElementSibling : c.previousElementSibling) {
      const b = c !== chip && c.matches(".amo-chip") ? c.querySelector<HTMLElement>(":scope > .amo-chip__remove") : null;
      if (b) return b;
    }
    return null;
  };
  (next(chip?.nextElementSibling, "next") ?? next(chip?.previousElementSibling, "prev"))?.focus();
}
/**
 * A sentence-case label in a hairline box, with an optional icon, value and remove button: a filter that is on,
 * a picked item, "+1 Reputation". For uppercase categories and states, use Tag.
 */
export function Chip({ icon, value, valueTone, onRemove, removeLabel, className, children, ...rest }: ChipProps) {
  const { labels: { chip: t } } = useWords();
  const name = typeof children === "string" || typeof children === "number" ? String(children) : "";
  return (
    <span className={cx("amo-chip", onRemove && "amo-chip--removable", className)} {...rest}>
      {icon != null && <span className="amo-chip__icon" aria-hidden="true">{icon}</span>}
      {value != null && <span className={cx("amo-chip__value", valueTone && `amo-chip__value--${valueTone}`)}>{isolate(value)}</span>}
      {children != null && <span className="amo-chip__text">{children}</span>}
      {onRemove && (
        <button type="button" className="amo-chip__remove" aria-label={removeLabel ?? t.remove(name)} onClick={(e) => { handOnFocus(e.currentTarget); onRemove(); }}>
          <span aria-hidden="true">×</span>
        </button>
      )}
    </span>
  );
}

export interface DotProps extends ComponentPropsWithRef<"span"> {
  /** Color of the square. */
  tone?: Exclude<Tone, "ink">;
  /** Stepped blink, for "in progress". */
  live?: boolean;
}
/** Square status "LED". Decorative: pair it with a text label. */
export function Dot({ tone = "default", live, className, ...rest }: DotProps) {
  return <span aria-hidden="true" className={cx("amo-dot", tone !== "default" && `amo-dot--${tone}`, live && "amo-dot--live", className)} {...rest} />;
}

export interface StatusProps extends ComponentPropsWithRef<"span"> {
  /** Color of the square. The text has to say it too. */
  tone?: DotProps["tone"];
  /** Reads out changes. */
  live?: boolean;
}
/** Dot + mono label: "● ONLINE". */
export function Status({ tone, live, className, children, style, ...rest }: StatusProps) {
  return (
    <span className={cx("amo-label amo-cluster", className)} style={vars(style, { "--gap": "8px" })} {...rest}>
      <Dot tone={tone} live={live} />
      {children}
    </span>
  );
}

/* ---------------- Meta line ---------------- */
export interface MetaProps extends ComponentPropsWithRef<"p"> {
  /** Separator between items. */
  sep?: "dot" | "slash" | "rule";
  /** Items; alternatively pass children (each child becomes an item). */
  items?: ReactNode[];
}
/** "DISCORD BOT · TYPESCRIPT · POSTGRESQL" */
export function Meta({ sep = "dot", items, className, children, ...rest }: MetaProps) {
  const list = items ?? Children.toArray(children);
  return (
    <p className={cx("amo-meta", sep === "slash" && "amo-meta--slash", sep === "rule" && "amo-meta--rule", className)} {...rest}>
      {list.map((item, i) => (isValidElement(item) && item.type === "span" ? item : <span key={i}>{item}</span>))}
    </p>
  );
}

/* ---------------- Key / value ---------------- */
export interface KeyValueProps extends ComponentPropsWithRef<"dl"> {
  /** Pairs of name and value. */
  items: ReadonlyArray<readonly [ReactNode, ReactNode]> | Record<string, ReactNode>;
  /** "> KEY:" prompt markers. */
  prompt?: boolean;
  /** Key above value instead of side by side. */
  stack?: boolean;
}
/** Mono spec list: DATE / TIME / ID / MODE. */
export function KeyValue({ items, prompt, stack, className, ...rest }: KeyValueProps) {
  const rows = Array.isArray(items) ? items : Object.entries(items);
  return (
    <dl className={cx("amo-kv", prompt && "amo-kv--prompt", stack && "amo-kv--stack", className)} {...rest}>
      {rows.map(([k, v], i) => (
        <Fragment key={i}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

/* ---------------- Kbd ---------------- */
/** Keycap. */
export function Kbd({ className, ...rest }: ComponentPropsWithRef<"kbd">) {
  return <kbd className={cx("amo-kbd", className)} {...rest} />;
}

/* ---------------- Divider ---------------- */
export interface DividerProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** A hairline, a 2px ink rule or a hazard strip. */
  variant?: "hair" | "strong" | "stripes";
  /** Text in the rule: "SEC. 04 / TOPOLOGY". */
  label?: ReactNode;
  /** Put the label near the start instead of centered. */
  labelStart?: boolean;
  /** Vertical margin. */
  space?: Space;
}
/** Horizontal rule: hairline, strong, labelled or hazard stripes. */
export function Divider({ variant = "hair", label, labelStart, space: s, className, style, ...rest }: DividerProps) {
  const st = vars(style, { "--space": space(s) }) as CSSProperties | undefined;
  if (label != null) {
    return (
      <div role="separator" className={cx("amo-divider amo-divider--label", labelStart && "amo-divider--start", className)} style={st} {...rest}>
        <span>{label}</span>
      </div>
    );
  }
  return (
    <div
      role="separator"
      className={cx("amo-divider", variant === "strong" && "amo-divider--strong", variant === "stripes" && "amo-divider--stripes", className)}
      style={st}
      {...rest}
    />
  );
}

/* ============================================================
   Steps: ruled, numbered instructions (01, 02, 03…)
   ============================================================ */
export interface StepsProps extends Omit<ComponentPropsWithRef<"ol">, "children"> {
  /** One node per step. Use <p>s inside for several paragraphs. */
  items: readonly ReactNode[];
}
/** Numbered how-to list: two-digit mono counters, rule under each step. */
export function Steps({ items, start, className, style, ...rest }: StepsProps) {
  return (
    <ol
      className={cx("amo-steps", className)}
      start={start}
      style={start !== undefined ? { counterReset: `amo-step ${start - 1}`, ...style } : style}
      {...rest}
    >
      {items.map((item, i) => <li key={i}><div>{item}</div></li>)}
    </ol>
  );
}
