import type { ReactNode } from "react";
import type { FeedbackTone } from "./components/Feedback";

export interface ToastOptions {
  /** What happened. */
  title: ReactNode;
  /** More about it, below the title. */
  description?: ReactNode;
  /** busy: work is under way. It stays until you replace it by `id` or dismiss it. */
  tone?: FeedbackTone;
  /** Mono state label. Default from tone. Pass null to hide: then the title has to say how it went. */
  state?: ReactNode;
  /** ms before it hides; paused on hover and focus. Infinity keeps it. Default 5000 (fault and busy: Infinity). */
  duration?: number;
  /** One action button. */
  action?: { label: ReactNode; onClick: () => void };
  /** Reuse an id to replace an existing toast. */
  id?: string;
}
/** Everything but the title and the tone. */
export type ToastDetails = Omit<ToastOptions, "title" | "tone">;

export interface Toast {
  /** Shows a toast and returns its id. */
  (options: ToastOptions): string;
  (title: ReactNode, options?: Omit<ToastOptions, "title">): string;
  /** A toast with this tone. */
  info: (title: ReactNode, options?: ToastDetails) => string;
  /** A toast with this tone. */
  ok: (title: ReactNode, options?: ToastDetails) => string;
  /** A toast with this tone. */
  warn: (title: ReactNode, options?: ToastDetails) => string;
  /** Stays until dismissed, and is announced at once. */
  fault: (title: ReactNode, options?: ToastDetails) => string;
  /** Stays until you replace it by `id` or dismiss it. */
  busy: (title: ReactNode, options?: ToastDetails) => string;
  /** Hides one toast, or all of them. */
  dismiss: (id?: string) => void;
}

/** @internal `rev` is new for every call, so a replaced toast starts its countdown again. */
export interface ToastItem extends ToastOptions { id: string; rev: number; leaving?: boolean }
/** @internal A mounted <ToastProvider>. */
export interface Toaster { max: number }

// Replaced by the app's bundler. Where nothing replaces it and `process` is missing, reading it throws.
declare const process: { env: { NODE_ENV?: string } };
function isDev() {
  try { return process.env.NODE_ENV !== "production"; } catch { return false; }
}

const NONE: readonly ToastItem[] = [];
const WAITING = 20; // the most calls kept for a provider that isn't there yet
const LEAVE = 180; // ms, longer than the exit animation

let items = NONE;
let drawn = NONE; // what the provider on screen has rendered
let toasters: readonly Toaster[] = [];
let seq = 0;
let warned = false;
const listeners = new Set<() => void>();

function set(next: readonly ToastItem[]) {
  items = next.length ? next : NONE;
  listeners.forEach((fn) => fn());
}
const trim = (list: readonly ToastItem[]) => list.slice(-(toasters.at(-1)?.max ?? WAITING));

function warnWithoutProvider() {
  if (warned || toasters.length || !isDev()) return;
  warned = true;
  setTimeout(() => {
    if (!toasters.length) console.warn("AMO/UI: toast() was called, but no <ToastProvider> is mounted. Toasts wait until there is one.");
  }, 2000);
}

const isOptions = (x: unknown): x is ToastOptions => typeof x === "object" && x !== null && "title" in x && !("$$typeof" in x);

function show(options: ToastOptions): string {
  const rev = ++seq;
  const id = options.id ?? `t${rev}`;
  // A server has one module for everybody: a toast kept here would reach another visitor.
  if (typeof document === "undefined") return id;
  const item = { ...options, id, rev };
  const at = items.findIndex((x) => x.id === id);
  set(trim(at < 0 ? [...items, item] : items.map((x, i) => (i === at ? item : x))));
  warnWithoutProvider();
  return id;
}

function dismiss(id?: string) {
  const picked = (x: ToastItem) => id === undefined || x.id === id;
  if (!items.some(picked)) return;
  if (!toasters.length) return set(items.filter((x) => !picked(x)));
  const leaving: ToastItem[] = [];
  set(items.map((x) => {
    if (!picked(x) || x.leaving) return x;
    const gone = { ...x, leaving: true };
    leaving.push(gone);
    return gone;
  }));
  const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(() => set(items.filter((x) => !leaving.includes(x))), reduce ? 0 : LEAVE);
}

const tone = (tone: FeedbackTone) => (title: ReactNode, options?: ToastDetails) => show({ ...options, title, tone });

// The PURE marks let a bundler drop all this from apps without toasts.
/**
 * Show a toast from anywhere: a component, an API client, a plain function. Needs one
 * `<ToastProvider>` in the app; calls made before it mounts wait for it. Does nothing on the server.
 * ```ts
 * toast.ok("Saved");
 * const id = toast.busy("Uploading…");
 * toast.ok("Uploaded", { id }); // takes its place
 * ```
 */
export const toast: Toast = /* @__PURE__ */ Object.assign(
  (first: ReactNode | ToastOptions, options?: Omit<ToastOptions, "title">) => show(isOptions(first) ? first : { ...options, title: first }),
  {
    info: /* @__PURE__ */ tone("info"),
    ok: /* @__PURE__ */ tone("ok"),
    warn: /* @__PURE__ */ tone("warn"),
    fault: /* @__PURE__ */ tone("fault"),
    busy: /* @__PURE__ */ tone("busy"),
    dismiss,
  },
);

/** @internal What <ToastProvider> needs. The one mounted last shows the toasts. */
export const toastStore = {
  /** One object, so effects that depend on it don't run again. */
  api: { toast, dismiss },
  subscribe(fn: () => void) { listeners.add(fn); return () => void listeners.delete(fn); },
  items: () => items,
  none: () => NONE,
  isActive: (toaster: Toaster) => toasters.at(-1) === toaster,
  mount(toaster: Toaster) {
    toasters = [...toasters, toaster];
    set(trim(items));
    return () => {
      toasters = toasters.filter((x) => x !== toaster);
      // Nobody is left to time them out, so they would come back stale. Those still waiting stay.
      if (!toasters.length) { const old = drawn; drawn = NONE; set(items.filter((x) => !old.includes(x))); }
      else set(items);
    };
  },
  setMax(toaster: Toaster, max: number) {
    toaster.max = max;
    if (toasters.at(-1) === toaster && items.length > max) set(trim(items));
  },
  drew(list: readonly ToastItem[]) { drawn = list; },
  remove(item: ToastItem) { set(items.filter((x) => x !== item)); },
};
