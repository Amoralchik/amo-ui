import {
  createContext, useContext, useId, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type ComponentPropsWithRef, type MouseEvent, type ReactNode, type RefCallback, type RefObject,
} from "react";
import { createRegistry, useUnsavedGuard, type Registry, type SectionInfo, type UseNavigationBlock } from "../unsaved";
import { cx } from "../utils";
import { Button } from "./Button";
import { AlertDialog } from "./Overlay";
import { useWords } from "./Provider";

/* ============================================================
   Save bar
   ============================================================ */
export interface SaveBarProps extends Omit<ComponentPropsWithRef<"section">, "children"> {
  /** Is there anything to save? Keep the bar mounted and change this: that is how screen readers hear of it. */
  open: boolean;
  /** How many sections changed. Without it the bar only says that something did. */
  count?: number;
  /** A line below: the names of the sections, for example. */
  detail?: ReactNode;
  /** Default: the button submits the form around the bar. */
  onSave?: () => void;
  /** Without it there is no Discard button. */
  onDiscard?: () => void;
  /** While saving. Both buttons wait. */
  busy?: boolean;
  /** Why it can't be saved yet. Shown beside the button, which is off as long as there is a reason. */
  blockedReason?: ReactNode;
  /** What went wrong with the last save. Read out at once. */
  error?: ReactNode;
}
/**
 * A bar with Discard and Save that sticks to the bottom while there are unsaved changes. Put it last in the page
 * or in the box that scrolls. `<UnsavedChanges>` brings its own.
 */
export function SaveBar({ open, count, detail, onSave, onDiscard, busy, blockedReason, error, className, ref: outerRef, ...rest }: SaveBarProps) {
  const { saveBar: t } = useWords().labels;
  const ref = useRef<HTMLElement | null>(null);
  const reasonId = useId();
  useClearance(ref, open);
  const focus = useFocusBefore(ref, open);
  const blocked = blockedReason != null && blockedReason !== false && blockedReason !== "";
  const hasError = error != null && error !== false && error !== "";
  return (
    <>
      {/* Says it once. The count may change with every key, so it is not in here. */}
      <p role="status" className="amo-sr-only">{open ? t.unsaved : ""}</p>
      {open && (
        <section
          aria-label={t.region}
          className={cx("amo-save-bar", className)}
          {...rest}
          ref={(el) => {
            ref.current = el;
            if (typeof outerRef === "function") outerRef(el);
            else if (outerRef) outerRef.current = el;
          }}
          onFocus={(e) => { rest.onFocus?.(e); focus.came(e.relatedTarget); }}
          onBlur={(e) => { rest.onBlur?.(e); focus.went(e.relatedTarget); }}
        >
          <div className="amo-save-bar__text">
            <p className="amo-save-bar__title">{count === undefined ? t.unsaved : t.changed(count)}</p>
            {hasError ? <p role="alert" className="amo-save-bar__error">{error}</p>
              : blocked ? <p id={reasonId} className="amo-save-bar__reason">{blockedReason}</p>
              : detail != null && <p className="amo-save-bar__detail">{detail}</p>}
          </div>
          <div className="amo-save-bar__actions">
            {/* aria-disabled, not disabled: that would drop the focus, and hide the reason from the keyboard. */}
            {onDiscard && <Button size="sm" variant="ghost" aria-disabled={busy || undefined} onClick={() => { if (!busy) onDiscard(); }}>{t.discard}</Button>}
            <Button
              size="sm"
              variant="accent"
              type={onSave ? "button" : "submit"}
              busy={busy}
              aria-disabled={busy || blocked || undefined}
              aria-describedby={blocked && !hasError ? reasonId : undefined}
              onClick={(e: MouseEvent) => {
                if (busy || blocked) e.preventDefault();
                else onSave?.();
              }}
            >
              {busy ? t.saving : t.save}
            </Button>
          </div>
        </section>
      )}
    </>
  );
}

/** Keeps the focused field, and toasts, out from under the bar. */
function useClearance(ref: RefObject<HTMLElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!open || !bar) return;
    const root = document.documentElement;
    let scroller = bar.parentElement;
    while (scroller && scroller !== document.body && scroller !== root && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    const box = scroller && scroller !== document.body ? scroller : root;
    const old = box.style.scrollPaddingBottom;
    const measure = () => {
      const height = bar.offsetHeight + (parseFloat(getComputedStyle(bar).bottom) || 0);
      box.style.scrollPaddingBottom = `${height + 12}px`;
      if (box === root) root.style.setProperty("--save-bar-h", `${height}px`);
    };
    measure();
    // It opens with the first change, so the field being typed in may be right below it.
    const field = document.activeElement;
    if (field && field !== document.body && !bar.contains(field) && box.contains(field)) {
      const a = field.getBoundingClientRect(), b = bar.getBoundingClientRect();
      if (a.bottom > b.top && a.top < b.bottom) field.scrollIntoView?.({ block: "nearest" });
    }
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(bar);
    return () => {
      ro?.disconnect();
      box.style.scrollPaddingBottom = old;
      if (box === root) root.style.removeProperty("--save-bar-h");
    };
  }, [ref, open]);
}

/** The bar goes away under the button that was just pressed. Its focus returns to where it came from. */
function useFocusBefore(ref: RefObject<HTMLElement | null>, open: boolean) {
  const from = useRef<Element | null>(null);
  const inside = useRef(false);
  useLayoutEffect(() => {
    if (!open) return;
    return () => {
      const lost = !document.activeElement || document.activeElement === document.body;
      if (inside.current && lost) (from.current as HTMLElement | null)?.focus({ preventScroll: true });
      inside.current = false;
    };
  }, [open]);
  return {
    came(other: Element | null) {
      inside.current = true;
      if (other && !ref.current?.contains(other)) from.current = other;
    },
    went(other: Element | null) {
      if (other && !ref.current?.contains(other)) inside.current = false;
    },
  };
}

/* ============================================================
   Unsaved changes: several forms, one bar
   ============================================================ */
const RegistryContext = /* @__PURE__ */ createContext<Registry | null>(null);
function useRegistry(name: string) {
  const registry = useContext(RegistryContext);
  if (!registry) throw new Error(`amo-ui: ${name}() needs an <UnsavedChanges> above it`);
  return registry;
}

export interface UnsavedChangesProps {
  /** The forms. */
  children?: ReactNode;
  /** A hook that blocks your router, so that links inside the app ask too. The setup guides have one for React Router and Next.js. */
  useNavigationBlock?: UseNavigationBlock;
  /** `false` hides the bar, to draw your own with `useUnsavedChanges()`. Default true. */
  bar?: boolean;
  /** After Save all got through every section. */
  onSaved?: () => void;
  /** After a section failed to save, with what its `save` threw. The bar already names the section. */
  onSaveError?: (error: unknown, section: SectionInfo) => void;
}
/**
 * Collects the unsaved changes of the forms inside it: one bar with Discard and Save, and a question before
 * the user leaves. Each form reports itself with `useDirtySection()`.
 */
export function UnsavedChanges({ children, useNavigationBlock, bar = true, onSaved, onSaveError }: UnsavedChangesProps) {
  const [registry] = useState(createRegistry);
  useLayoutEffect(() => { registry.events = { onSaved, onSaveError }; });
  return (
    <RegistryContext.Provider value={registry}>
      {children}
      <Watch registry={registry} bar={bar} useNavigationBlock={useNavigationBlock} />
    </RegistryContext.Provider>
  );
}

/** Apart from the provider, so a change in one form doesn't render the whole page. */
function Watch({ registry, bar, useNavigationBlock }: { registry: Registry; bar: boolean; useNavigationBlock?: UseNavigationBlock }) {
  const { labels: { saveBar: t }, locale } = useWords();
  const { sections, saving, failed } = useSyncExternalStore(registry.subscribe, registry.read, registry.read);
  const guard = useUnsavedGuard(sections.length > 0, { useNavigationBlock });
  useLayoutEffect(() => { registry.release = guard.release; }, [registry, guard.release]);
  const listed = sections.filter((s) => !s.manual);
  return (
    <>
      {bar && (
        <SaveBar
          open={listed.length > 0}
          count={listed.length}
          detail={new Intl.ListFormat(locale, { type: "conjunction" }).format(listed.map((s) => s.label))}
          busy={saving !== null}
          blockedReason={listed.find((s) => s.blockedReason)?.blockedReason}
          error={failed && !failed.section.manual && t.failed(failed.section.label)}
          onSave={() => { void registry.saveAll(); }}
          onDiscard={registry.discardAll}
        />
      )}
      <AlertDialog
        open={guard.blocked}
        onOpenChange={(open) => { if (!open) guard.stay(); }}
        title={t.leaveTitle}
        description={t.leaveText}
        cancelLabel={t.stay}
        confirmLabel={t.leave}
        onConfirm={guard.leave}
      />
    </>
  );
}

export interface DirtySectionOptions {
  /** Yours, to tell the sections apart in `onSaveError`. */
  id: string;
  /** Names it in the bar. */
  label: string;
  /** Is there anything to save? */
  dirty: boolean;
  /** Return a promise. If it rejects, or gives `false`, the section counts as not saved. `dirty` has to turn false by itself. */
  save: () => unknown;
  /** Puts the saved values back. */
  discard: () => void;
  /**
   * Save all and Discard skip it, and it is not in the bar, but leaving still asks. For actions that do more than store
   * a value, like posting a message: give it a button of its own that calls `save()`.
   */
  manual?: boolean;
  /** Why it can't be saved yet: a field is missing. Save all waits until no section has one. */
  blockedReason?: string | null | false;
}
export interface DirtySection {
  /** Put it on the element around the form. Save all goes through the sections in page order. */
  ref: RefCallback<Element>;
  /** Saves only this one. False if it failed. */
  save: () => Promise<boolean>;
  /** Its save is running. */
  saving: boolean;
  /** The last save failed, and nothing was saved or discarded since. */
  failed: boolean;
  /** What `save` threw. */
  error: unknown;
}
/** Reports a form to the `<UnsavedChanges>` around it. `useDraft()` has the other half: `dirty`, and what to discard. */
export function useDirtySection({ id, label, dirty, save, discard, manual = false, blockedReason }: DirtySectionOptions): DirtySection {
  const registry = useRegistry("useDirtySection");
  const key = useId();
  const node = useRef<Element | null>(null);
  const run = useRef({ save, discard });
  useLayoutEffect(() => { run.current = { save, discard }; });
  useLayoutEffect(
    () => registry.put(key, { id, label, dirty, manual, blockedReason: blockedReason || undefined, node, run }),
    [registry, key, id, label, dirty, manual, blockedReason],
  );
  useLayoutEffect(() => () => registry.remove(key), [registry, key]);
  const { saving, failed } = useSyncExternalStore(registry.subscribe, registry.read, registry.read);
  const [stable] = useState(() => ({
    ref: (el: Element | null) => { node.current = el; },
    save: () => registry.save(key),
  }));
  const mine = failed?.key === key;
  return { ...stable, saving: saving === key, failed: mine, error: mine ? failed.error : undefined };
}

export interface UnsavedChangesState {
  /** Is anything unsaved, `manual` sections included? */
  dirty: boolean;
  /** The sections with changes, in page order. */
  sections: readonly SectionInfo[];
  /** A save is running. */
  busy: boolean;
  /** Saves every section that isn't `manual`, in page order, and stops at the first that fails. True if all got through. */
  saveAll: () => Promise<boolean>;
  /** Discards every section that isn't `manual`. */
  discardAll: () => void;
  /** Lets the next navigation through without asking, for a save that goes to another page. */
  release: () => void;
}
/** The state of the `<UnsavedChanges>` above, for a bar or a button of your own. */
export function useUnsavedChanges(): UnsavedChangesState {
  const registry = useRegistry("useUnsavedChanges");
  const { sections, saving } = useSyncExternalStore(registry.subscribe, registry.read, registry.read);
  const [stable] = useState(() => ({ saveAll: registry.saveAll, discardAll: registry.discardAll, release: () => registry.release() }));
  return { ...stable, dirty: sections.length > 0, sections: sections.map(({ id, label, manual }) => ({ id, label, manual })), busy: saving !== null };
}
