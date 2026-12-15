import {
  cloneElement, useLayoutEffect, useRef, type ReactElement, type Ref, type RefObject,
} from "react";
import { place, type AnchorRect, type PlaceOptions } from "./position";

// Shared by everything that floats: overlays, tooltips and the shell's menus.

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

type AnyProps = Record<string, unknown>;
type Handler = (e: { defaultPrevented: boolean }) => void;

/** @internal Clone the trigger element, composing our handlers after its own and merging refs. */
export function withTrigger(trigger: ReactElement, ref: Ref<HTMLElement> | undefined, props: AnyProps) {
  const own = trigger.props as AnyProps;
  const merged: AnyProps = { ...props };
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on") && typeof v === "function" && typeof own[k] === "function") {
      merged[k] = (e: { defaultPrevented: boolean }) => {
        (own[k] as Handler)(e);
        if (!e.defaultPrevented) (v as Handler)(e);
      };
    }
  }
  const ownRef = own.ref as Ref<HTMLElement> | undefined;
  merged.ref = (node: HTMLElement | null) => {
    assignRef(ref, node);
    assignRef(ownRef, node);
  };
  return cloneElement(trigger as ReactElement<AnyProps>, merged);
}

/** @internal Trigger ref that also feeds the caller's ref; after a pick, focus goes back to the field. */
export function useTriggerFocus(outer: Ref<HTMLButtonElement> | undefined) {
  const node = useRef<HTMLButtonElement | null>(null);
  const ref = (el: HTMLButtonElement | null) => {
    node.current = el;
    assignRef(outer, el);
  };
  const refocus = () => requestAnimationFrame(() => node.current?.focus());
  return { ref, refocus };
}

/** @internal */
export const rectOf = (el: Element | null | undefined): AnchorRect | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

export interface LayerOptions extends PlaceOptions {
  open: boolean;
  floating: RefObject<HTMLElement | null>;
  /** The box to place against. Read on every reposition. */
  anchor: () => AnchorRect | null;
  /** Place again when this changes size. */
  track?: () => Element | null;
  /** Clicks inside these do not count as "outside". */
  inside?: () => Array<Element | null>;
  onDismiss: (reason: "outside" | "escape", event: Event) => void;
}

/** Open layers, the newest last. Esc goes to that one only. */
const layers: HTMLElement[] = [];

/**
 * @internal Show a floating element in the top layer (Popover API, when available),
 * keep it placed while scrolling and resizing, and report outside clicks and Esc.
 */
export function useLayer({ open, floating, anchor, track, inside, onDismiss, side, align, offset, padding, matchWidth }: LayerOptions) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useLayoutEffect(() => {
    const el = floating.current;
    if (!open || !el) return;
    try { el.showPopover?.(); } catch { /* already open or unsupported */ }
    const update = () => {
      const a = anchor();
      if (a) place(a, el, { side, align, offset, padding, matchWidth });
    };
    update();
    let frame = 0;
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(el);
    const tracked = track?.();
    if (tracked) ro?.observe(tracked);
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);

    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (el.contains(t)) return;
      if (inside?.().some((n) => n?.contains(t))) return;
      dismiss.current("outside", e);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || layers.at(-1) !== el) return;
      // Preventing the key also keeps the browser from closing a <dialog> this layer sits in.
      e.preventDefault();
      e.stopImmediatePropagation();
      dismiss.current("escape", e);
    };
    layers.push(el);
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      layers.splice(layers.indexOf(el), 1);
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey, true);
      try { el.hidePopover?.(); } catch { /* not shown */ }
    };
    // anchor / track / inside are read through closures on purpose: they are fresh per call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, side, align, offset, padding, matchWidth]);
}

/** @internal */
export const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
