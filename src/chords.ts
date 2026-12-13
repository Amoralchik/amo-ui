import { useEffect, useRef } from "react";

/** Inputs that don't take text. */
const NO_TEXT = /^(button|checkbox|color|file|image|radio|range|reset|submit)$/;

/** @internal Is the user writing? Then a key belongs to the text, and Ctrl+B means bold. */
export function isTyping(e: KeyboardEvent): boolean {
  const el = e.composedPath()[0]; // the field itself, also inside a web component
  if (!(el instanceof Element)) return false;
  if (el instanceof HTMLInputElement) return !NO_TEXT.test(el.type);
  return el.closest('textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"]') !== null;
}

/** @internal Is it this key? On a layout that types other letters there, such as Cyrillic, the place on the keyboard counts. */
export function isKey(e: KeyboardEvent, key: string): boolean {
  if (e.key.toLowerCase() === key) return true;
  if (/^[a-z]$/.test(key)) return !/^[a-z]$/i.test(e.key) && e.code === `Key${key.toUpperCase()}`;
  return /^\d$/.test(key) && e.code === `Digit${key}`;
}

/** Keys go to these first: typing in an open menu or list jumps to an item. */
const TAKES_KEYS = '[role="menu"], [role="menubar"], [role="listbox"], [role="tree"], [role="grid"]';
const isModal = (el: Element) => { try { return el.matches(":modal"); } catch { return false; } };

export interface ChordOptions {
  /** Time for the next key, in ms. Default 1000. */
  timeout?: number;
  /** Turns them off. Let users do that: single keys get in the way of speech input. */
  disabled?: boolean;
}

/**
 * Keyboard shortcuts of one key or several in a row: `"g 1"` is G, then 1. They do nothing while the user
 * types, holds Ctrl, ⌘ or Alt, or has a menu or a modal dialog open.
 *
 * ```tsx
 * useChords({ "g 1": () => navigate("/"), "g m": () => navigate("/members"), "?": () => setHelp(true) });
 * ```
 */
export function useChords(chords: Readonly<Record<string, () => void>>, { timeout = 1000, disabled = false }: ChordOptions = {}): void {
  const latest = useRef(chords);
  useEffect(() => { latest.current = chords; });
  useEffect(() => {
    if (disabled) return;
    let held: string[] = []; // the keys so far
    let at = 0;
    const onKey = (e: KeyboardEvent) => {
      if (/^(Shift|Control|Alt|AltGraph|Meta|CapsLock)$/.test(e.key)) return; // on the way to another key
      const before = e.timeStamp - at > timeout ? [] : held;
      held = [];
      if (e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      if ((e.target instanceof Element && e.target.closest(TAKES_KEYS)) || [...document.querySelectorAll("dialog[open]")].some(isModal)) return;
      const entries = Object.entries(latest.current).map(([chord, run]) => ({ keys: chord.toLowerCase().trim().split(/\s+/), run }));
      // A key that doesn't go on with the last ones may start anew.
      for (const start of before.length ? [before, []] : [[]]) {
        const next = entries.filter(({ keys }) => start.every((key, i) => keys[i] === key) && keys[start.length] !== undefined
          // Shift+G is not G. For "?" the Shift is part of typing it.
          && isKey(e, keys[start.length]!) && !(e.shiftKey && /^[a-z\d]$/.test(keys[start.length]!)));
        if (!next.length) continue;
        e.preventDefault();
        const done = next.find(({ keys }) => keys.length === start.length + 1);
        if (done) done.run();
        else { held = [...start, next[0]!.keys[start.length]!]; at = e.timeStamp; }
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [timeout, disabled]);
}
