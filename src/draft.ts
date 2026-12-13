import { useCallback, useState } from "react";

const isPlain = (v: unknown): v is Record<string, unknown> => {
  if (typeof v !== "object" || v === null) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};
/** Objects, lists and dates by what is in them; a key set to undefined counts as missing. Anything else, like a File, by identity. */
function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => sameValue(v, b[i]));
  if (!isPlain(a) || !isPlain(b)) return false;
  return Object.keys({ ...a, ...b }).every((key) => sameValue(a[key], b[key]));
}

type Patch<T> = T extends readonly unknown[] ? T : T extends object ? Partial<T> : T;

export interface Draft<T> {
  /** What the form shows. */
  value: T;
  /** Is it different from what is saved? Typing a change back makes it false again. */
  dirty: boolean;
  /** Fields of an object to change, or a whole new value. A function gets the current value and returns the whole new one. */
  set: (change: Patch<T> | ((value: T) => T)) => void;
  /** Back to what is saved. */
  reset: () => void;
  /** This is saved now. Pass what you sent, so that what was typed while it was saving stays dirty. Default: the current value. */
  commit: (saved?: T) => void;
  /** Start over with another value: the row to edit, or null to close. */
  open: (value: T) => void;
}

/**
 * The state of a form: what is saved, what the user made of it, and whether the two differ.
 * When `saved` changes later, such as after a refetch, the fields the user hasn't touched follow it.
 *
 * ```tsx
 * const draft = useDraft(settings);
 * <Input value={draft.value.name} onChange={(e) => draft.set({ name: e.target.value })} />
 * ```
 */
export function useDraft<T>(saved: T, isEqual: (a: T, b: T) => boolean = sameValue): Draft<T> {
  const [state, setState] = useState({ source: saved, base: saved, value: saved });
  let now = state;
  if (!isEqual(saved, state.source)) {
    const { base, value } = state;
    let next = saved;
    if (!isEqual(base, value)) {
      // Edited: lay the edits over the new version. Only the fields of an object can be told apart.
      next = isPlain(base) && isPlain(value) && isPlain(saved)
        ? { ...saved, ...Object.fromEntries(Object.entries(value).filter(([key, v]) => !sameValue(v, base[key]))) }
        : value;
    }
    setState(now = { source: saved, base: saved, value: next });
  }

  const set = useCallback((change: Patch<T> | ((value: T) => T)) => setState((s) => {
    const value = typeof change === "function" ? (change as (value: T) => T)(s.value)
      : isPlain(change) && isPlain(s.value) ? { ...s.value, ...change }
      : change as T;
    return { ...s, value };
  }), []);
  const reset = useCallback(() => setState((s) => ({ ...s, value: s.base })), []);
  const commit = useCallback((...sent: [saved?: T]) => setState((s) => ({ ...s, base: sent.length ? sent[0] as T : s.value })), []);
  const open = useCallback((value: T) => setState((s) => ({ ...s, base: value, value })), []);
  return { value: now.value, dirty: !isEqual(now.base, now.value), set, reset, commit, open };
}
