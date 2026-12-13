/**
 * Fills in browser APIs that jsdom lacks and AMO/UI components call: modal dialogs, popovers,
 * `matchMedia`, `ResizeObserver`, scrolling and pointer capture. Import it once, before your tests:
 *
 * ```ts
 * // vitest.config.ts → test: { environment: "jsdom", setupFiles: ["amo-ui/test-setup"] }
 * ```
 *
 * Anything that already exists is left alone, so it does no harm in a real browser or once jsdom
 * catches up. These are stand-ins for tests, not polyfills: there is no layout and no focus trap.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/** Add methods to a prototype, skipping the ones it already has. */
function fill(target: object, members: Record<string, unknown>) {
  for (const [name, value] of Object.entries(members)) {
    if (!(name in target)) Object.defineProperty(target, name, { value, configurable: true, writable: true });
  }
}

/* ---- <dialog> ---- */
function installDialog() {
  if ("showModal" in HTMLDialogElement.prototype) return;

  /** Open modals, the top one last, with the element that gets focus back. */
  const modals: { dialog: HTMLDialogElement; back: HTMLElement | null }[] = [];

  // React focuses an autoFocus field while the dialog is still closed. A browser ignores that, jsdom
  // doesn't, so remember where focus was outside closed dialogs.
  let last: HTMLElement | null = null;
  document.addEventListener("focusin", (e) => {
    const el = e.target as HTMLElement;
    if (!el.closest("dialog:not([open])")) last = el;
  }, true);

  fill(HTMLDialogElement.prototype, {
    show(this: HTMLDialogElement) { this.setAttribute("open", ""); },
    showModal(this: HTMLDialogElement) {
      if (this.hasAttribute("open")) return;
      const active = document.activeElement as HTMLElement | null;
      const back = active && active !== document.body ? (this.contains(active) ? last : active) : null;
      this.setAttribute("open", "");
      modals.push({ dialog: this, back });
      const first = this.querySelector<HTMLElement>("[autofocus]") ?? this.querySelector<HTMLElement>(FOCUSABLE);
      if (first) first.focus();
      else { this.tabIndex = -1; this.focus(); }
    },
    close(this: HTMLDialogElement, returnValue?: string) {
      if (!this.hasAttribute("open")) return;
      this.removeAttribute("open");
      if (returnValue !== undefined) this.returnValue = returnValue;
      const i = modals.findIndex((m) => m.dialog === this);
      const [entry] = i < 0 ? [] : modals.splice(i, 1);
      if (entry?.back?.isConnected) entry.back.focus();
      // A browser fires this a moment later. Doing it at once keeps tests free of extra waiting.
      this.dispatchEvent(new Event("close"));
    },
  });

  // jsdom accepts the :modal selector, but it never matches.
  const matches = Element.prototype.matches;
  Object.defineProperty(HTMLDialogElement.prototype, "matches", {
    configurable: true,
    writable: true,
    value(this: HTMLDialogElement, selector: string) {
      return selector === ":modal" ? this.isConnected && modals.some((m) => m.dialog === this) : matches.call(this, selector);
    },
  });

  // Esc closes the top modal unless a handler prevented the key press. As in a browser,
  // stopPropagation() alone does not keep the dialog open.
  let pending: KeyboardEvent | null = null;
  const settle = (e: KeyboardEvent) => {
    if (pending !== e) return;
    pending = null;
    while (modals.length && !modals.at(-1)!.dialog.isConnected) modals.pop();
    const top = modals.at(-1)?.dialog;
    if (!top || e.defaultPrevented) return;
    if (top.dispatchEvent(new Event("cancel", { cancelable: true }))) top.close();
  };
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    pending = e;
    queueMicrotask(() => settle(e)); // for events that never reach the listener below
  }, true);
  window.addEventListener("keydown", settle);
}

/* ---- popover="…" ---- */
function installPopover() {
  if ("showPopover" in HTMLElement.prototype) return;
  // jsdom's own stylesheet hides [popover] elements but has no way to open them, so role queries would
  // never find an open menu. Mark the open ones and show them.
  const OPEN = "data-popover-open";
  const style = document.createElement("style");
  style.textContent = `[popover][${OPEN}] { display: block }`;
  document.head.append(style);

  const toggle = (el: HTMLElement, open: boolean) => {
    if (el.hasAttribute(OPEN) === open) return;
    el.toggleAttribute(OPEN, open);
    el.dispatchEvent(Object.assign(new Event("toggle"), { oldState: open ? "closed" : "open", newState: open ? "open" : "closed" }));
  };
  fill(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { toggle(this, true); },
    hidePopover(this: HTMLElement) { toggle(this, false); },
    togglePopover(this: HTMLElement) { toggle(this, !this.hasAttribute(OPEN)); return this.hasAttribute(OPEN); },
  });
}

/* ---- the rest: present, and quiet ---- */
function installRest() {
  fill(window, {
    /** Matches nothing: a wide screen, a mouse, and no reduced-motion preference. */
    matchMedia: (query: string): MediaQueryList => Object.assign(new EventTarget(), {
      matches: false, media: query, onchange: null, addListener() {}, removeListener() {},
    }),
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
  });
  fill(Element.prototype, {
    scrollIntoView() {}, scrollTo() {}, scrollBy() {},
    setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false,
  });
}

if (typeof window !== "undefined") {
  installDialog();
  installPopover();
  installRest();
}

export {};
