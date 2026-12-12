import {
  isValidElement, useCallback, useEffect, useId, useRef, useState,
  type ComponentPropsWithRef, type HTMLAttributes, type PointerEvent, type ReactElement, type ReactNode, type RefAttributes, type SyntheticEvent,
} from "react";
import { FOCUSABLE, rectOf, useLayer, withTrigger } from "../layer";
import type { Side } from "../position";
import { cx, vars } from "../utils";
import { Kbd } from "./Primitives";

/* ============================================================
   Shared by Tooltip, Truncate and the folded Sidebar
   ============================================================ */

/**
 * Did a key just move focus? :focus-visible is not enough: it also matches when a menu or dialog
 * closed with Esc or Enter hands focus back to its trigger.
 */
let byKey = false;
let watching = false;
const MOVES = /^(Tab|Arrow|Home$|End$|Page)/;
function watchKeys() {
  if (watching) return;
  watching = true;
  const reset = () => { byKey = false; };
  document.addEventListener("keydown", (e) => { byKey = MOVES.test(e.key); }, true);
  document.addEventListener("pointerdown", reset, true);
  window.addEventListener("blur", reset); // coming back to the window focuses the same element again
}

/** Hides the tip that is showing. There is only ever one. */
let hideShown: (() => void) | null = null;

/** A tap here already does something, so it doesn't open a hint. */
const ACTS = 'a, button, input, select, textarea, summary, [role="button"], [role="link"], [role^="menuitem"], [role="option"], [role="tab"]';
/** Nothing in or around it takes focus, so the hint needs a tab stop of its own. */
const needsStop = (el: HTMLElement) => !el.parentElement?.closest(ACTS) && !el.querySelector(FOCUSABLE);

const isEmpty = (content: ReactNode) => content == null || content === "" || typeof content === "boolean";

export interface TipOptions {
  content: ReactNode;
  side?: Side;
  delay?: number;
  offset?: number;
  shortcut?: ReactNode;
  className?: string;
  /** Keep it in the page while hidden, for aria-describedby. Otherwise it only repeats visible text. */
  describes?: boolean;
  /** Asked right before showing. */
  canShow?: () => boolean;
}

/** @internal Put `on` on the trigger, and `tip` next to it or inside. */
export function useTip({ content, side = "top", delay = 250, offset = 8, shortcut, className, describes, canShow }: TipOptions) {
  const id = useId();
  const [wanted, setWanted] = useState(false);
  const open = wanted && !isEmpty(content);
  const anchor = useRef<HTMLElement | null>(null);
  const floating = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setWanted(false);
  }, []);
  const hideSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(hide, 100); // time to move the pointer onto the tip
  };
  const show = (e: SyntheticEvent<HTMLElement>, wait: number) => {
    anchor.current = e.currentTarget;
    clearTimeout(timer.current);
    if (canShow && !canShow()) return;
    timer.current = setTimeout(() => {
      if (hideShown !== hide) hideShown?.();
      hideShown = hide;
      setWanted(true);
    }, wait);
  };
  useEffect(() => {
    watchKeys();
    return () => {
      clearTimeout(timer.current);
      if (hideShown === hide) hideShown = null;
    };
  }, [hide]);
  useLayer({
    open, floating, side, align: "center", offset,
    anchor: () => rectOf(anchor.current),
    track: () => anchor.current,
    inside: () => [anchor.current],
    onDismiss: hide,
  });

  const on = {
    onPointerEnter: (e: PointerEvent<HTMLElement>) => { if (e.pointerType !== "touch") show(e, delay); },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => { if (e.pointerType !== "touch") hideSoon(); },
    onPointerDown: (e: PointerEvent<HTMLElement>) => { if (e.pointerType !== "touch") hide(); },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "touch" || (e.target as Element).closest(ACTS)) return;
      if (open) hide();
      else show(e, 0);
    },
    onFocus: (e: SyntheticEvent<HTMLElement>) => { if (byKey) show(e, 0); },
    onBlur: hide,
  };
  const tip = (open || describes) && !isEmpty(content) && (
    <span
      ref={floating}
      id={id}
      popover="manual"
      role="tooltip"
      aria-hidden={describes ? undefined : true}
      hidden={!open}
      className={cx("amo-tooltip", className)}
      onPointerEnter={() => clearTimeout(timer.current)}
      onPointerLeave={hideSoon}
    >
      {content}
      {!isEmpty(shortcut) && <> <Kbd className="amo-tooltip__key">{shortcut}</Kbd></>}
    </span>
  );
  return { id, on, tip, anchor };
}

/* ============================================================
   Tooltip
   ============================================================ */
export interface TooltipProps {
  /** The hint. Empty (`null`, `false` or `""`) renders the child as it is. */
  content: ReactNode;
  /** One element that takes `ref` and event props: a button, a link, or plain text in a `<span>`. */
  children: ReactElement;
  /** Default "top". start and end follow the text direction. It flips when there is no room. */
  side?: Side;
  /** Hover delay in ms. Keyboard focus and taps show it at once. Default 250. */
  delay?: number;
  /** A key shown after the text: "Ctrl K". */
  shortcut?: ReactNode;
  /** Text with nothing focusable in it becomes a tab stop, so the hint is reachable by keyboard. false: it's only decoration. */
  focusable?: boolean;
  /** On the tooltip itself. */
  className?: string;
}
/**
 * Short hint on hover, keyboard focus, or a tap on something that isn't a control. Esc hides it.
 * Wired with aria-describedby, so keep essential information out of it.
 *
 * ```tsx
 * <Tooltip content="Search" shortcut="Ctrl K"><IconButton label="Search" icon="⌕" /></Tooltip>
 * <DropdownMenu trigger={<Tooltip content="More"><IconButton label="More" icon="⋯" /></Tooltip>} items={items} />
 * ```
 */
export function Tooltip({ content, children, side, delay, shortcut, focusable = true, className, ...passed }: TooltipProps) {
  const { id, on, tip, anchor } = useTip({ content, side, delay, shortcut, className, describes: true });
  const [stop, setStop] = useState(false);
  const empty = isEmpty(content);
  useEffect(() => {
    const el = anchor.current;
    setStop(!empty && focusable && el !== null && !el.matches(`${ACTS}, [tabindex]`) && needsStop(el));
  }, [anchor, empty, focusable]);
  if (!isValidElement(children)) return children;
  // As the trigger of a menu or popover, it gets that one's props and ref. They belong to the child.
  const { ref, ...props } = passed as HTMLAttributes<HTMLElement> & RefAttributes<HTMLElement>;
  const child = ref || Object.keys(props).length > 0 ? withTrigger(children, ref, props) : children;
  const own = child.props as { "aria-describedby"?: string; title?: string };
  return (
    <>
      {empty ? child : withTrigger(child, anchor, {
        ...on,
        "aria-describedby": cx(own["aria-describedby"], id),
        ...(stop && { tabIndex: 0 }),
        ...(own.title === undefined && { title: undefined }), // IconButton's own title would be a second tooltip
      })}
      {tip}
    </>
  );
}

/* ============================================================
   Truncate
   ============================================================ */
export interface TruncateProps extends ComponentPropsWithRef<"span"> {
  /** Lines to keep. Default 1. */
  lines?: number;
  /** Where the full text shows. Default "top". */
  side?: Side;
  /** Hover delay in ms. Default 250. */
  delay?: number;
  /** Cut text is a tab stop, so the rest is reachable by keyboard. false in long lists, or when the text is shown elsewhere. */
  focusable?: boolean;
}
/**
 * Cuts text to the space it has, and shows all of it in a tooltip only when something is missing.
 * Screen readers always get the full text. In a table cell, give it a `maxWidth`: cells grow with their text.
 * Inside a link or button it adds no tab stop.
 */
export function Truncate({ lines = 1, side, delay, focusable = true, className, style, children, ...rest }: TruncateProps) {
  const [full, setFull] = useState("");
  const [stop, setStop] = useState(false);
  const measure = useCallback(() => {
    const el = anchor.current;
    if (!el) return false;
    const cut = lines > 1 ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth;
    setFull(cut ? el.textContent ?? "" : "");
    setStop(cut && needsStop(el));
    return cut;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines]);
  const { on, tip, anchor } = useTip({ content: full, side, delay, className: "amo-tooltip--text", canShow: measure });
  useEffect(() => { measure(); }, [measure, children]);
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (anchor.current) ro.observe(anchor.current);
    return () => ro.disconnect();
  }, [anchor, measure]);
  return (
    <>
      {withTrigger(
        <span
          className={cx("amo-truncate", lines > 1 && "amo-truncate--lines", className)}
          style={vars(style, { "--_lines": lines > 1 ? lines : undefined })}
          {...rest}
        >
          {children}
        </span>,
        anchor,
        { ...on, ...(stop && focusable && rest.tabIndex === undefined && { tabIndex: 0 }) },
      )}
      {tip}
    </>
  );
}
