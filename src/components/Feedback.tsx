import {
  createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type ComponentPropsWithRef, type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { formatPercent } from "../format";
import { cx, px, vars, type Length } from "../utils";
import { useToastHost } from "../toast-host";
import { toast, toastStore, type Toast, type Toaster } from "../toast-store";
import { useDialogClose, type OpenChangeHandler } from "../open-change";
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
  /** The message in a few words. */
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
  /** What counts as full. Default 100. */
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
  /** Color of the filled part. */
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
  /** How big it is. */
  size?: "sm" | "md" | "lg";
  /** `"blocks"`: four squares stepping clockwise. `"dots"`: three dots lighting in turn, as when someone is typing. */
  variant?: "blocks" | "dots";
  /** Color of the blocks or dots. */
  tone?: "ink" | "accent";
  /** Screen-reader text. Default "Loading". Pass null when a visible label already says it. */
  label?: string | null;
}
/** Shows that something is loading: four quarter-blocks stepping clockwise, or three dots in a row. */
export function Spinner({ size = "md", variant = "blocks", tone = "ink", label: labelProp, className, ...rest }: SpinnerProps) {
  const { labels: t } = useWords();
  const label = labelProp === undefined ? t.spinner.label : labelProp;
  return (
    <span
      role={label ? "status" : undefined}
      aria-hidden={label ? undefined : true}
      className={cx("amo-spinner", variant === "dots" && "amo-spinner--dots", size !== "md" && `amo-spinner--${size}`, tone === "accent" && "amo-spinner--accent", className)}
      {...rest}
    >
      <i /><i /><i />{variant === "blocks" && <i />}
      {label && <span className="amo-sr-only">{label}</span>}
    </span>
  );
}
/** Inline | / – \ text spinner, sized to the surrounding text. Decorative. */
export function SpinnerText({ className, ...rest }: Omit<ComponentPropsWithRef<"span">, "children">) {
  return <span aria-hidden="true" className={cx("amo-spinner-text", className)} {...rest} />;
}

/* ============================================================
   Dialog
   ============================================================ */
export interface DialogProps extends Omit<ComponentPropsWithRef<"dialog">, "open" | "title"> {
  /** Is it shown? Always controlled. */
  open: boolean;
  /**
   * Called with false before the user closes it, and why: `details.reason`. It stays open until you
   * set `open` to false.
   */
  onOpenChange: OpenChangeHandler;
  /** Big uppercase heading (the accessible name). */
  title: ReactNode;
  /** Mono label in the header bar: "SYS / CONFIRM". `false` shows none; the ✕ stays. */
  label?: ReactNode | false;
  /** A line under the title, and the accessible description. */
  description?: ReactNode;
  /**
   * Your own head in place of the title and description, such as a title with a button beside it. `title` and
   * `description` are still there for screen readers, so they still name and describe the dialog.
   */
  header?: ReactNode;
  /** Keep the title for screen readers only. It still names the dialog. */
  hideTitle?: boolean;
  /** Keep the description for screen readers only. It still describes the dialog. */
  hideDescription?: boolean;
  /** Buttons, right-aligned. */
  footer?: ReactNode;
  /** Color of the header bar. */
  tone?: "default" | "accent" | "fault";
  /** How wide it is. */
  size?: "sm" | "md" | "lg";
  /** Esc, backdrop click and the ✕ button close it. Default true. */
  dismissible?: boolean;
}
/**
 * @internal The header bar of Dialog and Sheet, which also opens the <dialog> around it.
 * React focuses an autoFocus field in the same pass that runs layout effects, in tree order. The
 * dialog has to be open by then or the browser ignores it, so this must come before the content.
 */
export function DialogHead({ onClose, children }: { onClose?: (event: Event) => void; children: ReactNode }) {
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
        <button type="button" className="amo-btn amo-icon-btn amo-btn--sm" aria-label={t.dialog.close} onClick={(e) => onClose(e.nativeEvent)}>
          <span aria-hidden="true">✕</span>
        </button>
      )}
    </div>
  );
}
/**
 * @internal The title and description of Dialog and Sheet, or your own header with them kept for
 * screen readers.
 */
export function DialogHeading({ titleId, descId, title, description, header, hideTitle, hideDescription, titleClass }: {
  titleId: string; descId: string; titleClass: string;
} & Pick<DialogProps, "title" | "description" | "header" | "hideTitle" | "hideDescription">) {
  const own = header != null;
  return (
    <>
      {header}
      <h2 id={titleId} className={own || hideTitle ? "amo-sr-only" : titleClass}>{title}</h2>
      {description != null && <p id={descId} className={own || hideDescription ? "amo-sr-only" : "amo-dialog__desc"}>{description}</p>}
    </>
  );
}

/** Modal on the native <dialog>: focus trap, Esc and focus return come from the browser. */
export function Dialog({
  open, onOpenChange, title, label, description, header, hideTitle, hideDescription, footer, tone = "default", size = "md",
  dismissible = true, className, children, onCancel, onClose, onClick, ...rest
}: DialogProps) {
  const { labels: t } = useWords();
  const ref = useRef<HTMLDialogElement>(null);
  const closing = useDialogClose(open, onOpenChange, dismissible);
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
      onCancel={(e) => { onCancel?.(e); closing.onCancel(e); }}
      onClose={(e) => { onClose?.(e); closing.onClose(e); }}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && dismissible && e.target === e.currentTarget) closing.ask("outside", e.nativeEvent);
      }}
      {...rest}
    >
      {open && (
        <>
          <DialogHead onClose={dismissible ? (e) => closing.ask("close-button", e) : undefined}>
            {label === false ? null : label ?? (tone === "fault" ? t.dialog.faultLabel : t.dialog.label)}
          </DialogHead>
          <div className="amo-dialog__body">
            <DialogHeading
              titleId={titleId} descId={descId} titleClass="amo-dialog__title" title={title} description={description}
              header={header} hideTitle={hideTitle} hideDescription={hideDescription}
            />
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
const ToastContext = /* @__PURE__ */ createContext(false);

/** toast() and dismiss() for components. The same as importing `toast`, but it checks that there is a <ToastProvider>. */
export function useToast(): { toast: Toast; dismiss: Toast["dismiss"] } {
  if (!useContext(ToastContext)) throw new Error("useToast() needs a <ToastProvider> above it.");
  return toastStore.api;
}

export interface ToastProviderProps {
  /** The app. */
  children?: ReactNode;
  /** Default "bottom-end". start and end follow the text direction; left and right never flip. */
  position?: `${"top" | "bottom"}-${"start" | "end" | "left" | "right"}`;
  /** Most toasts on screen; older ones leave first. Default 4. */
  max?: number;
  /** Show the mono state label, such as [ STABLE ]. Default true. A toast with its own `state` always shows it. */
  stateLabels?: boolean;
  /** Accessible name of the region. Default "Notifications". */
  label?: string;
}
/** Shows the toasts, in a portal. Put one around the app; with several, only the one mounted last shows them. */
export function ToastProvider({ children, position = "bottom-end", max = 4, stateLabels = true, label }: ToastProviderProps) {
  const { labels: t } = useWords();
  const [me] = useState<Toaster>(() => ({ max }));
  const active = useSyncExternalStore(toastStore.subscribe, () => toastStore.isActive(me), () => false);
  const host = useToastHost(active);
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.items, toastStore.none);
  useEffect(() => toastStore.mount(me), [me]);
  useEffect(() => toastStore.setMax(me, max), [me, max]);
  useEffect(() => { if (active && host) toastStore.drew(items); }, [active, host, items]);

  return (
    <ToastContext.Provider value>
      {children}
      {host && createPortal(
        <section aria-label={label ?? t.toast.region}>
          <ol className="amo-toaster" data-position={position} aria-live="polite">
            {items.map((item) => {
              const tone = item.tone ?? "neutral";
              const duration = item.duration ?? (tone === "fault" || tone === "busy" ? Infinity : 5000);
              const state = item.state === undefined && stateLabels ? t.tone[tone] : item.state;
              return (
                <li
                  key={item.id}
                  className={cx("amo-toast", `amo-toast--${tone}`)}
                  role={tone === "fault" ? "alert" : undefined}
                  data-leaving={item.leaving || undefined}
                  onAnimationEnd={(e) => { if (item.leaving && e.target === e.currentTarget) toastStore.remove(item); }}
                >
                  {state != null && <span className="amo-toast__state">[ {state} ]</span>}
                  <p className="amo-toast__title">{item.title}</p>
                  {item.description != null && <p className="amo-toast__desc">{item.description}</p>}
                  {item.action && (
                    <button
                      type="button"
                      className="amo-btn amo-btn--sm amo-toast__action"
                      onClick={() => { toast.dismiss(item.id); item.action?.onClick(); }} // in this order, so the action may replace it
                    >
                      {item.action.label}
                    </button>
                  )}
                  <button type="button" className="amo-btn amo-icon-btn amo-btn--sm amo-btn--ghost amo-toast__close" aria-label={t.toast.dismiss} onClick={() => toast.dismiss(item.id)}>
                    <span aria-hidden="true">✕</span>
                  </button>
                  {Number.isFinite(duration) && !item.leaving && (
                    // The bar's animation is the timer: hover/focus pauses it in CSS, its end dismisses.
                    <span
                      key={item.rev}
                      className="amo-toast__timer"
                      aria-hidden="true"
                      style={vars(undefined, { "--_dur": `${duration}ms` })}
                      onAnimationEnd={(e) => { e.stopPropagation(); toast.dismiss(item.id); }}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </section>,
        host,
      )}
    </ToastContext.Provider>
  );
}
