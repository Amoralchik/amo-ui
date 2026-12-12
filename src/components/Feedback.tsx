import {
  cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ComponentPropsWithRef, type FocusEvent, type PointerEvent, type ReactElement, type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { formatPercent } from "../format";
import { cx, px, vars, type Length } from "../utils";
import { useWords } from "./Provider";

export type FeedbackTone = "neutral" | "info" | "ok" | "warn" | "fault" | "busy";

/* ============================================================
   Alert
   ============================================================ */
export interface AlertProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  /** busy = INITIALIZING (striped bar, blinking cursor). Default neutral. */
  tone?: FeedbackTone;
  /** Mono state label. Default from tone: NOTE / NOTICE / STABLE / FAULT / INITIALIZING. Pass null to hide. */
  state?: ReactNode;
  title?: ReactNode;
  /** Buttons under the text. */
  actions?: ReactNode;
  /** Shows a close button. */
  onDismiss?: () => void;
  /** Accessible name for the close button. Default "Dismiss". */
  dismissLabel?: string;
}
/** Inline system message. Fault alerts use role="alert", the rest role="status". */
export function Alert({
  tone = "neutral", state, title, actions, onDismiss, dismissLabel, className, children, role, ...rest
}: AlertProps) {
  const { labels: t } = useWords();
  const label = state === undefined ? t.tone[tone] : state;
  return (
    <div role={role ?? (tone === "fault" ? "alert" : "status")} className={cx("amo-alert", `amo-alert--${tone}`, className)} {...rest}>
      <div className="amo-alert__head" style={{ gridColumn: 2, display: "grid", gap: 4 }}>
        {label !== null && <span className="amo-alert__state">[ {label} ]</span>}
        {title != null && <p className="amo-alert__title">{title}</p>}
      </div>
      {onDismiss && (
        <button type="button" className="amo-btn amo-icon-btn amo-btn--sm amo-alert__close" aria-label={dismissLabel ?? t.alert.dismiss} onClick={onDismiss}>
          <span aria-hidden="true">✕</span>
        </button>
      )}
      {children != null && <div className="amo-alert__body">{children}</div>}
      {actions != null && <div className="amo-alert__actions">{actions}</div>}
    </div>
  );
}

/* ============================================================
   Progress
   ============================================================ */
export interface ProgressProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** 0…max. Omit for indeterminate (bar variant only). */
  value?: number;
  max?: number;
  /** bar: continuous. segments: discrete cells. dots: ●●●○○ readout. */
  variant?: "bar" | "segments" | "dots";
  /** Cells for segments / dots. Default 20 / 10. */
  steps?: number;
  /** Visible label (also the accessible name). */
  label?: ReactNode;
  /** Show the value on the right. Default true when there is a label. */
  showValue?: boolean;
  /** Format the value text. Default: rounded percent. */
  format?: (value: number, max: number) => ReactNode;
  tone?: "accent" | "ink" | "ok" | "warn" | "fault";
  /** Bar / segment height. */
  height?: Length;
}
/** Progress bar with role="progressbar". */
export function Progress({
  value, max = 100, variant = "bar", steps, label, showValue, format, tone = "accent", height,
  className, style, "aria-label": ariaLabel, ...rest
}: ProgressProps) {
  const { labels: t, locale } = useWords();
  const labelId = useId();
  const indeterminate = value === undefined;
  const ratio = indeterminate ? 0 : Math.min(1, Math.max(0, value / max));
  const n = steps ?? (variant === "dots" ? 10 : 20);
  const on = Math.round(ratio * n);
  const text = indeterminate ? null : format ? format(value, max) : formatPercent(ratio, locale);
  const show = showValue ?? label != null;
  return (
    <div
      className={cx("amo-progress", tone !== "accent" && `amo-progress--${tone}`, indeterminate && "amo-progress--indeterminate", className)}
      style={vars(style, { "--progress-h": px(height) })}
      {...rest}
    >
      {(label != null || (show && text)) && (
        <div className="amo-progress__head">
          <span id={labelId}>{label}</span>
          {show && text != null && <span className="amo-progress__value">{text}</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-labelledby={label != null ? labelId : undefined}
        aria-label={label == null ? ariaLabel ?? t.progress.label : undefined}
        aria-valuemin={indeterminate ? undefined : 0}
        aria-valuemax={indeterminate ? undefined : max}
        aria-valuenow={indeterminate ? undefined : value}
        aria-valuetext={typeof text === "string" ? text : undefined}
        aria-busy={indeterminate || undefined}
        className={variant === "bar" ? "amo-progress__track" : variant === "segments" ? "amo-progress__segments" : "amo-progress__dots"}
        style={variant === "bar" ? vars(undefined, { "--_pct": `${ratio * 100}%` }) : variant === "segments" ? vars(undefined, { "--_n": String(n) }) : undefined}
      >
        {variant === "bar"
          ? <span className="amo-progress__fill" />
          : Array.from({ length: n }, (_, i) => <i key={i} data-on={i < on ? "" : undefined} />)}
      </div>
    </div>
  );
}

/* ============================================================
   Spinner
   ============================================================ */
export interface SpinnerProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  size?: "sm" | "md" | "lg";
  tone?: "ink" | "accent";
  /** Screen-reader text. Default "Loading". Pass null when a visible label already says it. */
  label?: string | null;
}
/** Four quarter-blocks stepping clockwise. */
export function Spinner({ size = "md", tone = "ink", label: labelProp, className, ...rest }: SpinnerProps) {
  const { labels: t } = useWords();
  const label = labelProp === undefined ? t.spinner.label : labelProp;
  return (
    <span
      role={label ? "status" : undefined}
      aria-hidden={label ? undefined : true}
      className={cx("amo-spinner", size !== "md" && `amo-spinner--${size}`, tone === "accent" && "amo-spinner--accent", className)}
      {...rest}
    >
      <i /><i /><i /><i />
      {label && <span className="amo-sr-only">{label}</span>}
    </span>
  );
}
/** Inline | / – \ text spinner, sized to the surrounding text. Decorative. */
export function SpinnerText({ className, ...rest }: Omit<ComponentPropsWithRef<"span">, "children">) {
  return <span aria-hidden="true" className={cx("amo-spinner-text", className)} {...rest} />;
}

/* ============================================================
   Tooltip
   ============================================================ */
type TriggerProps = {
  "aria-describedby"?: string;
  onPointerEnter?: (e: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (e: PointerEvent<HTMLElement>) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onBlur?: (e: FocusEvent<HTMLElement>) => void;
};
export interface TooltipProps {
  content: ReactNode;
  /** One focusable element (button, link, input). */
  children: ReactElement<TriggerProps>;
  /** Default "top". start and end follow the text direction; left and right never flip. */
  side?: "top" | "bottom" | "start" | "end" | "left" | "right";
  /** Hover delay in ms. Focus shows it at once. Default 250. */
  delay?: number;
  className?: string;
}
/**
 * Short hint on hover and keyboard focus; Esc hides it. Wired with aria-describedby,
 * so keep essential information out of it.
 */
export function Tooltip({ content, children, side = "top", delay = 250, className }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = (wait: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), wait);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setOpen(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  if (!isValidElement(children)) return children;
  const p = children.props;
  const trigger = cloneElement(children, {
    "aria-describedby": cx(p["aria-describedby"], id) || undefined,
    onPointerEnter: (e) => { p.onPointerEnter?.(e); show(delay); },
    onPointerLeave: (e) => { p.onPointerLeave?.(e); hide(); },
    onFocus: (e) => { p.onFocus?.(e); show(0); },
    onBlur: (e) => { p.onBlur?.(e); hide(); },
  });
  return (
    <span className={cx("amo-tooltip-anchor", className)}>
      {trigger}
      <span role="tooltip" id={id} className="amo-tooltip" data-side={side} hidden={!open}>{content}</span>
    </span>
  );
}

/* ============================================================
   Dialog
   ============================================================ */
export interface DialogProps extends Omit<ComponentPropsWithRef<"dialog">, "open" | "title"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Big uppercase heading (the accessible name). */
  title: ReactNode;
  /** Mono label in the header bar: "SYS / CONFIRM". */
  label?: ReactNode;
  description?: ReactNode;
  /** Buttons, right-aligned. */
  footer?: ReactNode;
  tone?: "default" | "accent" | "fault";
  size?: "sm" | "md" | "lg";
  /** Esc, backdrop click and the ✕ button close it. Default true. */
  dismissible?: boolean;
}
/**
 * @internal The header bar of Dialog and Sheet, which also opens the <dialog> around it.
 * React focuses an autoFocus field in the same pass that runs layout effects, in tree order. The
 * dialog has to be open by then or the browser ignores it, so this must come before the content.
 */
export function DialogHead({ onClose, children }: { onClose?: () => void; children: ReactNode }) {
  const { labels: t } = useWords();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current?.closest("dialog");
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <div ref={ref} className="amo-dialog__head">
      <span>{children}</span>
      {onClose && (
        <button type="button" className="amo-btn amo-icon-btn amo-btn--sm" aria-label={t.dialog.close} onClick={onClose}>
          <span aria-hidden="true">✕</span>
        </button>
      )}
    </div>
  );
}
/** Modal on the native <dialog>: focus trap, Esc and focus return come from the browser. */
export function Dialog({
  open, onOpenChange, title, label, description, footer, tone = "default", size = "md", dismissible = true,
  className, children, ...rest
}: DialogProps) {
  const { labels: t } = useWords();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  useEffect(() => {
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={cx("amo-dialog", tone !== "default" && `amo-dialog--${tone}`, size !== "md" && `amo-dialog--${size}`, className)}
      aria-labelledby={titleId}
      aria-describedby={description != null ? descId : undefined}
      onCancel={(e) => { if (!dismissible) e.preventDefault(); }}
      onClose={() => { if (open) onOpenChange(false); }}
      onClick={(e) => { if (dismissible && e.target === e.currentTarget) onOpenChange(false); }}
      {...rest}
    >
      {open && (
        <>
          <DialogHead onClose={dismissible ? () => onOpenChange(false) : undefined}>
            {label ?? (tone === "fault" ? t.dialog.faultLabel : t.dialog.label)}
          </DialogHead>
          <div className="amo-dialog__body">
            <h2 id={titleId} className="amo-dialog__title">{title}</h2>
            {description != null && <p id={descId} className="amo-dialog__desc">{description}</p>}
            {children}
          </div>
          {footer != null && <div className="amo-dialog__foot">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

/* ============================================================
   Toast
   ============================================================ */
export interface ToastOptions {
  title: ReactNode;
  description?: ReactNode;
  tone?: Exclude<FeedbackTone, "busy">;
  /** Mono state label. Default from tone. */
  state?: ReactNode;
  /** ms before it hides; paused on hover and focus. Infinity keeps it. Default 5000 (fault: Infinity). */
  duration?: number;
  /** One action button. */
  action?: { label: ReactNode; onClick: () => void };
  /** Reuse an id to replace an existing toast. */
  id?: string;
}
interface ToastItem extends ToastOptions { id: string; leaving?: boolean }
interface ToastApi {
  /** Shows a toast and returns its id. */
  toast: (opts: ToastOptions) => string;
  dismiss: (id?: string) => void;
}
const ToastContext = createContext<ToastApi | null>(null);

/** Access toast() / dismiss(). Must be inside <ToastProvider>. */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast() needs a <ToastProvider> above it.");
  return ctx;
}

export interface ToastProviderProps {
  children?: ReactNode;
  /** Default "bottom-end". start and end follow the text direction; left and right never flip. */
  position?: `${"top" | "bottom"}-${"start" | "end" | "left" | "right"}`;
  /** Most toasts on screen; older ones leave first. Default 4. */
  max?: number;
  /** Accessible name of the region. Default "Notifications". */
  label?: string;
}
/** Renders the toast stack in a portal and provides useToast(). */
export function ToastProvider({ children, position = "bottom-end", max = 4, label }: ToastProviderProps) {
  const { labels: t } = useWords();
  const [items, setItems] = useState<ToastItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const seq = useRef(0);
  useEffect(() => setMounted(true), []);

  const remove = useCallback((id: string) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const dismiss = useCallback((id?: string) => {
    setItems((xs) => xs.map((x) => (id === undefined || x.id === id ? { ...x, leaving: true } : x)));
    const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => setItems((xs) => xs.filter((x) => !(x.leaving && (id === undefined || x.id === id)))), reduce ? 0 : 180);
  }, []);
  const toast = useCallback((opts: ToastOptions) => {
    const id = opts.id ?? `t${++seq.current}`;
    setItems((xs) => {
      const rest = xs.filter((x) => x.id !== id);
      return [...rest, { ...opts, id }].slice(-max);
    });
    return id;
  }, [max]);
  const api = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {mounted && createPortal(
        <section aria-label={label ?? t.toast.region}>
          <ol className="amo-toaster" data-position={position} aria-live="polite">
            {items.map((item) => {
              const tone = item.tone ?? "neutral";
              const duration = item.duration ?? (tone === "fault" ? Infinity : 5000);
              return (
                <li
                  key={item.id}
                  className={cx("amo-toast", `amo-toast--${tone}`)}
                  role={tone === "fault" ? "alert" : undefined}
                  data-leaving={item.leaving || undefined}
                  onAnimationEnd={(e) => { if (item.leaving && e.target === e.currentTarget) remove(item.id); }}
                >
                  <span className="amo-toast__state">[ {item.state ?? t.tone[tone]} ]</span>
                  <p className="amo-toast__title">{item.title}</p>
                  {item.description != null && <p className="amo-toast__desc">{item.description}</p>}
                  {item.action && (
                    <button
                      type="button"
                      className="amo-btn amo-btn--sm amo-toast__action"
                      onClick={() => { item.action?.onClick(); dismiss(item.id); }}
                    >
                      {item.action.label}
                    </button>
                  )}
                  <button type="button" className="amo-btn amo-icon-btn amo-btn--sm amo-btn--ghost amo-toast__close" aria-label={t.toast.dismiss} onClick={() => dismiss(item.id)}>
                    <span aria-hidden="true">✕</span>
                  </button>
                  {Number.isFinite(duration) && !item.leaving && (
                    // The bar's animation is the timer: hover/focus pauses it in CSS, its end dismisses.
                    <span
                      className="amo-toast__timer"
                      aria-hidden="true"
                      style={vars(undefined, { "--_dur": `${duration}ms` })}
                      onAnimationEnd={(e) => { e.stopPropagation(); dismiss(item.id); }}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </section>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}
