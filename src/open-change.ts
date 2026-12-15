import { useRef, type SyntheticEvent } from "react";

/**
 * Why an overlay is opening or closing.
 * - `"trigger"`: its trigger was clicked, or a menu trigger got an arrow key.
 * - `"outside"`: a press outside it, or on the backdrop of a modal.
 * - `"escape"`: Esc, or the system's back gesture on a modal.
 * - `"close-button"`: the ✕ in the header of a Dialog or Sheet.
 * - `"cancel-button"`: the Cancel button of an AlertDialog.
 * - `"select"`: a menu item or a command was picked.
 * - `"tab"`: Tab moved focus out of a menu.
 * - `"close"`: the `<dialog>` was closed another way, such as a `<form method="dialog">` button.
 */
export type OpenChangeReason =
  | "trigger" | "outside" | "escape" | "close-button" | "cancel-button" | "select" | "tab" | "close";

/** The second argument of `onOpenChange`: why it happened, and a way to stop it. */
export interface OpenChangeDetails {
  /** What opened or closed it. */
  reason: OpenChangeReason;
  /** The DOM event behind it, when there is one. */
  event: Event | undefined;
  /**
   * Keep it as it is. An uncontrolled overlay then stays open (or closed), and focus stays where it is.
   * A controlled one stays as it is when you don't change `open`; calling this also keeps focus in place.
   */
  cancel(): void;
  /** True once `cancel()` was called. */
  readonly isCanceled: boolean;
}

/** `onOpenChange` of the overlays: the new state, and why. */
export type OpenChangeHandler = (open: boolean, details: OpenChangeDetails) => void;

/** @internal Calls onOpenChange, if there is one. False when it canceled. */
export function askOpen(onOpenChange: OpenChangeHandler | undefined, open: boolean, reason: OpenChangeReason, event?: Event): boolean {
  let canceled = false;
  onOpenChange?.(open, {
    reason,
    event,
    cancel() { canceled = true; },
    get isCanceled() { return canceled; },
  });
  return !canceled;
}

/**
 * @internal Closing a modal `<dialog>` asks the app first. The browser closes one on Esc before anyone
 * can answer, so the cancel event is stopped and the app's answer decides. When the browser closes
 * it anyway (a second Esc without a click in between, `<form method="dialog">`), the app is told,
 * and the dialog opens again if `open` is still true.
 */
export function useDialogClose(open: boolean, onOpenChange: OpenChangeHandler, dismissible: boolean) {
  const latest = useRef(open);
  latest.current = open;
  const asked = useRef(false);
  const ask = (reason: OpenChangeReason, event?: Event) => askOpen(onOpenChange, false, reason, event);
  return {
    ask,
    onCancel(e: SyntheticEvent<HTMLDialogElement>) {
      if (e.defaultPrevented) return;
      asked.current = !e.cancelable;
      e.preventDefault();
      if (dismissible) ask("escape", e.nativeEvent);
    },
    onClose(e: SyntheticEvent<HTMLDialogElement>) {
      if (!open) return; // closed because open became false
      const dialog = e.currentTarget;
      if (!asked.current) ask("close", e.nativeEvent);
      asked.current = false;
      requestAnimationFrame(() => {
        if (latest.current && dialog.isConnected && !dialog.open) dialog.showModal();
      });
    },
  };
}
