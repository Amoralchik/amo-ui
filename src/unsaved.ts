import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/* ============================================================
   The sections of a page
   ============================================================ */
type Save = () => unknown;
export interface SectionInfo {
  /** The one you gave it. */
  id: string;
  /** Its name in the bar. */
  label: string;
  /** Save all skips it. */
  manual: boolean;
}
/** @internal What useDirtySection() registers. */
export interface Entry extends SectionInfo {
  dirty: boolean;
  blockedReason: string | undefined;
  node: RefObject<Element | null>;
  run: RefObject<{ save: Save; discard: () => void }>;
}
/** @internal */
export interface RegistryState {
  /** The dirty ones, in page order. */
  sections: readonly (Entry & { key: string })[];
  /** Key of the section being saved. */
  saving: string | null;
  failed: { key: string; section: SectionInfo; error: unknown } | null;
}
/** @internal */
export interface RegistryEvents {
  onSaved?: () => void;
  onSaveError?: (error: unknown, section: SectionInfo) => void;
}

const info = ({ id, label, manual }: SectionInfo): SectionInfo => ({ id, label, manual });
/** Page order, if every section has put its `ref` somewhere. Otherwise the order they were mounted in. */
const sort = <T extends Entry>(list: T[]) => list.every((s) => s.node.current)
  ? list.sort((a, b) => (a.node.current!.compareDocumentPosition(b.node.current!) & 4 /* following */ ? -1 : 1))
  : list;

/** @internal Lives outside React, so typing in one section doesn't render the others. */
export function createRegistry() {
  const entries = new Map<string, Entry>();
  const listeners = new Set<() => void>();
  let state: RegistryState = { sections: [], saving: null, failed: null };
  let queue: Promise<unknown> = Promise.resolve();
  let all: Promise<boolean> | null = null;

  const update = (patch: Partial<RegistryState> = {}) => {
    const sections = sort([...entries].filter(([, e]) => e.dirty).map(([key, e]) => ({ ...e, key })));
    const next = { ...state, sections, ...patch };
    if (next.failed && !entries.get(next.failed.key)?.dirty) next.failed = null;
    state = next;
    for (const listener of listeners) listener();
  };
  const automatic = () => state.sections.filter((s) => !s.manual);

  const saveOne = async (key: string): Promise<boolean> => {
    const entry = entries.get(key);
    if (!entry?.dirty) return true;
    if (entry.blockedReason) return false;
    update({ saving: key, failed: null });
    let error: unknown;
    try {
      if ((await entry.run.current.save()) !== false) return true;
    } catch (e) { error = e; }
    update({ failed: { key, section: info(entry), error } });
    registry.events.onSaveError?.(error, info(entry));
    return false;
  };
  /** One at a time: two saves at once could overwrite each other. */
  const enqueue = (job: () => Promise<boolean>): Promise<boolean> => {
    const done = queue.then(job).finally(async () => {
      // What the save changed is on screen a moment later. Until then the bar would flash as if nothing was saved.
      await new Promise((resolve) => { setTimeout(resolve); });
      update({ saving: null });
    });
    queue = done.catch(() => {});
    return done;
  };

  const registry = {
    events: {} as RegistryEvents,
    release: () => {},
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    read: () => state,
    put(key: string, entry: Entry) { entries.set(key, entry); update(); },
    remove(key: string) { entries.delete(key); update(); },
    isDirty: () => state.sections.length > 0,
    save: (key: string) => enqueue(() => saveOne(key)),
    saveAll: () => (all ??= enqueue(async () => {
      update(); // the page may have been reordered
      const list = automatic();
      if (list.some((s) => s.blockedReason)) return false;
      for (const { key } of list) if (!(await saveOne(key))) return false;
      if (list.length) registry.events.onSaved?.();
      return true;
    }).finally(() => { all = null; })),
    discardAll() {
      if (state.saving) return;
      for (const s of automatic()) s.run.current.discard();
      update({ failed: null });
    },
  };
  return registry;
}
/** @internal */
export type Registry = ReturnType<typeof createRegistry>;

/* ============================================================
   Leaving the page
   ============================================================ */
export interface BlockedNavigation {
  /** Go where the user wanted to. */
  leave: () => void;
  /** Stay on the page. */
  stay: () => void;
}
/**
 * A hook that asks your router to wait. Each time the user is about to go to another page, call `shouldBlock()`;
 * if it says yes, stop the router and call `onBlocked` with the two ways on. Both functions stay the same between renders.
 * The setup guides have one for React Router and one for Next.js.
 */
export type UseNavigationBlock = (shouldBlock: () => boolean, onBlocked: (navigation: BlockedNavigation) => void) => void;

export interface UnsavedGuard extends BlockedNavigation {
  /** The user wants to leave: ask, then call `leave()` or `stay()`. */
  blocked: boolean;
  /** Lets the next navigation through, for a save that goes to another page. Call it right before. The guard is back with the next change. */
  release: () => void;
}
export interface UnsavedGuardOptions {
  /** For links inside the app. Without it only closing, reloading and leaving the site ask. Pass the same hook on every render. */
  useNavigationBlock?: UseNavigationBlock;
}
const noBlock: UseNavigationBlock = () => {};

/**
 * Asks before unsaved changes are lost. On closing or reloading the browser asks, in its own words. For the
 * router's links you get `blocked`, and show a question of your own. `<UnsavedChanges>` does all this for you.
 */
export function useUnsavedGuard(dirty: boolean, { useNavigationBlock = noBlock }: UnsavedGuardOptions = {}): UnsavedGuard {
  const [pending, setPending] = useState<BlockedNavigation | null>(null);
  const open = useRef(false); // released
  const latest = useRef(dirty);
  useLayoutEffect(() => {
    latest.current = dirty;
    open.current = false;
  }, [dirty]);

  useEffect(() => {
    if (!dirty) return; // a page that listens for this can't be kept for the Back button
    const onUnload = (e: BeforeUnloadEvent) => {
      if (open.current) return;
      e.preventDefault();
      e.returnValue = ""; // older browsers
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [dirty]);

  const shouldBlock = useCallback(() => latest.current && !open.current, []);
  const onBlocked = useCallback((navigation: BlockedNavigation) => setPending(navigation), []);
  useNavigationBlock(shouldBlock, onBlocked);

  // Saved while the question was open: nothing to ask any more.
  useEffect(() => {
    if (dirty || !pending) return;
    pending.stay();
    setPending(null);
  }, [dirty, pending]);

  const release = useCallback(() => { open.current = true; }, []);
  return {
    blocked: pending !== null,
    release,
    leave: () => {
      release();
      setPending(null);
      pending?.leave();
      // The changes may outlive this page, in a layout around it.
      setTimeout(() => { open.current = false; }, 1000);
    },
    stay: () => {
      setPending(null);
      pending?.stay();
    },
  };
}
