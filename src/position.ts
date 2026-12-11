/**
 * Floating placement for popovers, menus and listboxes. No dependencies.
 * The floating element is `position: fixed`; we compute viewport coordinates,
 * flip to the opposite side when it would overflow, and clamp on the cross axis.
 */
export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";

export interface PlaceOptions {
  side?: Side;
  align?: Align;
  /** Gap between anchor and floating element. Default 6. */
  offset?: number;
  /** Minimum distance from the viewport edge. Default 8. */
  padding?: number;
  /** Make the floating element at least as wide as the anchor (listboxes). */
  matchWidth?: boolean;
}

/** A rectangle to place against: an element's box, or a point (context menus). */
export interface AnchorRect { left: number; top: number; width: number; height: number }

const opposite: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/** Position `el` next to `anchor`. Returns the side actually used (after flipping). */
export function place(anchor: AnchorRect, el: HTMLElement, opts: PlaceOptions = {}): Side {
  const { align = "start", offset = 6, padding = 8, matchWidth } = opts;
  let side = opts.side ?? "bottom";
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  if (matchWidth) el.style.minWidth = `${anchor.width}px`;
  const w = el.offsetWidth;
  const h = el.offsetHeight;

  const room: Record<Side, number> = {
    top: anchor.top - offset - padding,
    bottom: vh - (anchor.top + anchor.height) - offset - padding,
    left: anchor.left - offset - padding,
    right: vw - (anchor.left + anchor.width) - offset - padding,
  };
  const need = side === "top" || side === "bottom" ? h : w;
  if (room[side] < need && room[opposite[side]] > room[side]) side = opposite[side];

  let x: number;
  let y: number;
  if (side === "top" || side === "bottom") {
    y = side === "bottom" ? anchor.top + anchor.height + offset : anchor.top - offset - h;
    x = align === "start" ? anchor.left : align === "end" ? anchor.left + anchor.width - w : anchor.left + (anchor.width - w) / 2;
  } else {
    x = side === "right" ? anchor.left + anchor.width + offset : anchor.left - offset - w;
    y = align === "start" ? anchor.top : align === "end" ? anchor.top + anchor.height - h : anchor.top + (anchor.height - h) / 2;
  }
  x = Math.min(Math.max(x, padding), Math.max(padding, vw - w - padding));
  y = Math.min(Math.max(y, padding), Math.max(padding, vh - h - padding));
  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
  el.dataset.side = side;
  return side;
}
