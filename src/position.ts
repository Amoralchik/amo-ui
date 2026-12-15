import { isRtl } from "./utils";

/**
 * Floating placement for popovers, menus and listboxes. No dependencies.
 * The floating element is `position: fixed`; we compute viewport coordinates,
 * flip to the opposite side when it would overflow, and clamp on the cross axis.
 */
type PhysicalSide = "top" | "bottom" | "left" | "right";
/** start and end follow the text direction: end is right in English, left in Arabic. */
export type Side = PhysicalSide | "start" | "end";
export type Align = "start" | "center" | "end";

export interface PlaceOptions {
  /** Preferred side. */
  side?: Side;
  /** Which edges line up. */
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

const opposite: Record<PhysicalSide, PhysicalSide> = { top: "bottom", bottom: "top", left: "right", right: "left" };

const px = (n: number) => `${Math.round(n)}px`;

/**
 * Position `el` next to `anchor`. Returns the physical side actually used (after flipping).
 *
 * Besides `left` and `top`, it writes what CSS may need, on `el`:
 * - `data-side`: the physical side it ended up on. `data-align`: the `align` it was given.
 * - `data-anchor-hidden`: set while the anchor is outside the viewport, scrolled away.
 * - `--amo-available-height`, `--amo-available-width`: the room on that side, inside the padding.
 *   Use them in `max-height` / `max-width` so a tall menu scrolls instead of covering its trigger.
 * - `--amo-anchor-width`, `--amo-anchor-height`: the size of the anchor.
 * - `--amo-transform-origin`: the point facing the anchor's middle, to grow from it.
 */
export function place(anchor: AnchorRect, el: HTMLElement, opts: PlaceOptions = {}): PhysicalSide {
  const { align = "start", offset = 6, padding = 8, matchWidth } = opts;
  const rtl = isRtl(el);
  const asked = opts.side ?? "bottom";
  let side: PhysicalSide = asked === "start" ? (rtl ? "right" : "left") : asked === "end" ? (rtl ? "left" : "right") : asked;
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  if (matchWidth) el.style.minWidth = `${anchor.width}px`;
  el.style.setProperty("--amo-anchor-width", px(anchor.width));
  el.style.setProperty("--amo-anchor-height", px(anchor.height));
  let w = el.offsetWidth;
  let h = el.offsetHeight;
  // The last call may have cut it to the room on its side. Removing that to measure again would
  // also reset a scrolled list, so judge by the content's full height instead.
  const cut = parseFloat(el.style.getPropertyValue("--amo-available-height"));
  const full = el.scrollHeight + h - el.clientHeight;
  const tall = h >= cut - 1 && full > h ? full : h;

  const room: Record<PhysicalSide, number> = {
    top: anchor.top - offset - padding,
    bottom: vh - (anchor.top + anchor.height) - offset - padding,
    left: anchor.left - offset - padding,
    right: vw - (anchor.left + anchor.width) - offset - padding,
  };
  const need = side === "top" || side === "bottom" ? tall : w;
  if (room[side] < need && room[opposite[side]] > room[side]) side = opposite[side];

  const vertical = side === "top" || side === "bottom";
  el.style.setProperty("--amo-available-height", px(Math.max(0, vertical ? room[side] : vh - 2 * padding)));
  el.style.setProperty("--amo-available-width", px(Math.max(0, vertical ? vw - 2 * padding : room[side])));
  w = el.offsetWidth; // the CSS may have just made it smaller
  h = el.offsetHeight;

  let x: number;
  let y: number;
  if (side === "top" || side === "bottom") {
    y = side === "bottom" ? anchor.top + anchor.height + offset : anchor.top - offset - h;
    x = align === "center" ? anchor.left + (anchor.width - w) / 2 : (align === "start") !== rtl ? anchor.left : anchor.left + anchor.width - w;
  } else {
    x = side === "right" ? anchor.left + anchor.width + offset : anchor.left - offset - w;
    y = align === "start" ? anchor.top : align === "end" ? anchor.top + anchor.height - h : anchor.top + (anchor.height - h) / 2;
  }
  x = Math.min(Math.max(x, padding), Math.max(padding, vw - w - padding));
  y = Math.min(Math.max(y, padding), Math.max(padding, vh - h - padding));
  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
  // Where the anchor's middle is along the edge, for an arrow. Differs from 50% after clamping.
  const middle = side === "top" || side === "bottom" ? anchor.left + anchor.width / 2 - x : anchor.top + anchor.height / 2 - y;
  el.style.setProperty("--_arrow", `${Math.round(middle)}px`);
  el.style.setProperty("--amo-transform-origin", vertical
    ? `${Math.round(middle)}px ${side === "bottom" ? "0" : "100%"}`
    : `${side === "right" ? "0" : "100%"} ${Math.round(middle)}px`);
  el.dataset.side = side;
  el.dataset.align = align;
  const hidden = anchor.top + anchor.height < 0 || anchor.top > vh || anchor.left + anchor.width < 0 || anchor.left > vw;
  if (hidden) el.dataset.anchorHidden = "";
  else delete el.dataset.anchorHidden;
  return side;
}
