import { useEffect, useState } from "react";

/** Opened with showModal(), and still there. */
const isModal = (el: Element) => el.isConnected && el.matches(":modal");

/** An animation that starts over because its element moved: continue where it was, or skip an entrance seen before. */
function keepAnimations(host: HTMLElement) {
  const name = (a: Animation) => (a as Partial<CSSAnimation>).animationName;
  const onCancel = (e: AnimationEvent) => {
    const again = (e.target as Element).getAnimations?.().find((a) => name(a) === e.animationName);
    if (again) again.currentTime = Math.max(Number(again.currentTime ?? 0), e.elapsedTime * 1000);
  };
  host.addEventListener("animationcancel", onCancel);
  return () => {
    for (const a of host.getAnimations?.({ subtree: true }) ?? []) {
      if (name(a) === "amo-pop-in" && !a.currentTime) a.finish();
    }
  };
}

/**
 * @internal The element the toasts render into. Everything outside an open modal <dialog> is covered
 * and can't be clicked, so this element moves into the newest one, and back to <body> afterwards.
 * It is the same element all along: rendering the toasts anew would restart their countdowns.
 */
export function useToastHost(active: boolean): HTMLElement | null {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!active) return;
    const el = document.createElement("div");
    el.className = "amo-toaster-host";
    const skipEntrances = keepAnimations(el);
    let modals = [...document.querySelectorAll("dialog[open]")];

    const sync = () => {
      modals = modals.filter(isModal);
      const home = modals.at(-1) ?? document.body;
      if (el.parentNode === home) return;
      const moved = el.isConnected || el.childNodes.length > 0;
      // moveBefore() keeps animations and focus. Not every browser has it, and it needs both ends in the page.
      const parent = home as Element & { moveBefore?: (node: Node, before: Node | null) => void };
      if (parent.moveBefore && el.isConnected) parent.moveBefore(el, null);
      else parent.append(el);
      if (home === document.body) el.removeAttribute("popover");
      else {
        // The dialog may clip or animate. The top layer gets the toasts out of that, and above it.
        // Coming from another dialog it may still be open, below the new one: open it again.
        el.removeAttribute("popover");
        el.setAttribute("popover", "manual");
        try { el.showPopover(); } catch { /* not supported */ }
      }
      if (moved) skipEntrances();
      // A dialog can leave the page without closing, with any of the elements around it.
      removed.disconnect();
      for (let n: Node | null = home === document.body ? null : home; n; n = n.parentNode) removed.observe(n, { childList: true });
    };

    const removed = new MutationObserver(sync);
    const opened = new MutationObserver((changes) => {
      for (const { target } of changes) {
        if (!(target instanceof HTMLDialogElement)) continue;
        // Closed and opened again counts as new.
        if (target.open && (!modals.includes(target) || changes.some((c) => c.target === target && c.oldValue !== null))) {
          modals = [...modals.filter((m) => m !== target), target];
        }
      }
      sync();
    });
    opened.observe(document, { subtree: true, attributes: true, attributeFilter: ["open"], attributeOldValue: true });
    sync();
    setHost(el);
    return () => {
      opened.disconnect();
      removed.disconnect();
      el.remove();
      setHost(null);
    };
  }, [active]);
  return host;
}
