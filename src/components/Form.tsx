import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithRef,
  type FormEvent,
  type ReactNode,
  type Ref,
} from "react";
import { formatNumber } from "../format";
import type { AmoLabels } from "../labels";
import { cx, vars } from "../utils";
import { useWords } from "./Provider";

/* ============================================================
   Field: label + control + hint/error, wired automatically.
   Any AMO control inside a <Field> picks up its id, name,
   aria-describedby and aria-invalid from context.
   It checks its control with the browser's own rules and an
   optional validate(), and says what is wrong in the app's words.
   ============================================================ */
interface FieldContextValue {
  id: string;
  name?: string;
  describedBy?: string;
  invalid: boolean;
  required?: boolean;
}
const FieldContext = createContext<FieldContextValue | null>(null);

/** Read the surrounding Field's wiring (id, name, describedBy, invalid). */
export const useField = () => useContext(FieldContext);

/** The values of a form by `name`, as it would send them. A name used twice gives an array. */
export type FormValues = Record<string, FormDataEntryValue | FormDataEntryValue[]>;
/** When a Field checks its control: on submit only, when focus leaves it, or on every change. */
export type ValidateOn = "submit" | "blur" | "change";
/**
 * Checks a value on top of the browser's rules. Return a message when it is wrong, and nothing
 * (or `false`) when it is right: `(v) => v.includes(" ") && "No spaces"`.
 */
export type FieldValidate = (value: string, values: FormValues) => ReactNode;

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement;
interface Check { valid: boolean; control?: Control }

interface FormContextValue {
  errors?: Record<string, ReactNode>;
  validateOn: ValidateOn;
  register: (check: () => Check) => () => void;
}
const FormContext = createContext<FormContextValue | null>(null);

const valueOf = (el: Control) =>
  el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio") ? (el.checked ? el.value : "") : el.value;

function valuesOf(form: HTMLFormElement | null): FormValues {
  const out: FormValues = {};
  if (!form) return out;
  for (const [key, value] of new FormData(form)) {
    const had = out[key];
    out[key] = had === undefined ? value : Array.isArray(had) ? [...had, value] : [had, value];
  }
  return out;
}

const shown = (node: ReactNode) => node != null && node !== false && node !== "";

/** What the browser found wrong, in the app's words. Length is checked here too: browsers only check text the user typed. */
function problem(el: Control, t: AmoLabels["field"], locale: string): string | null {
  const v = el.validity;
  const text = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : "";
  const num = (n: number) => formatNumber(n, locale);
  const bound = (raw: string) => (el instanceof HTMLInputElement && (el.type === "number" || el.type === "range") && raw !== "" && Number.isFinite(+raw) ? num(+raw) : raw);
  if (v.valueMissing) return t.valueMissing;
  if (v.typeMismatch) return el.type === "url" ? t.url : t.email;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    if (v.tooShort || (el.minLength > 0 && text !== "" && text.length < el.minLength)) return t.tooShort(el.minLength, num);
    if (v.tooLong || (el.maxLength >= 0 && text.length > el.maxLength)) return t.tooLong(el.maxLength, num);
  }
  if (el instanceof HTMLInputElement) {
    if (v.rangeUnderflow) return t.rangeUnderflow(bound(el.min));
    if (v.rangeOverflow) return t.rangeOverflow(bound(el.max));
  }
  if (v.stepMismatch) return t.stepMismatch;
  if (v.patternMismatch) return t.patternMismatch;
  if (v.badInput) return t.badInput;
  return null;
}

export interface FieldProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Linked to the control. */
  label: ReactNode;
  /** Right-aligned note in the label row: "Required", "0 / 280". */
  note?: ReactNode;
  /** Help under the control. */
  hint?: ReactNode;
  /** Error message. Marks the control aria-invalid, and wins over what the Field finds itself. */
  error?: ReactNode;
  /** Passed on to the control. */
  required?: boolean;
  /** Control id. Generated when omitted. */
  id?: string;
  /** Passed on to the control. A `Form` shows its `errors[name]` here. */
  name?: string;
  /** Checks the value after the browser's own rules pass. Return the message, or nothing when it is right. */
  validate?: FieldValidate;
  /**
   * When to check: `"submit"` (default, or the Form's), `"blur"` or `"change"`. Once it shows an
   * error, it checks on every change, so the message goes as soon as the value is right.
   */
  validateOn?: ValidateOn;
  /** One control: an `Input`, a `Select`, a `DatePicker`… */
  children: ReactNode;
}

/**
 * A label, one control, and what to say about it. Set rules on the control (`required`,
 * `minLength`, `type="email"`) or pass `validate`; the Field shows what is wrong in the app's words.
 * ```tsx
 * <Field label="Call sign" hint="3–12 characters" validateOn="blur">
 *   <Input required minLength={3} maxLength={12} placeholder="TRS-933" />
 * </Field>
 * ```
 */
export function Field({
  label, note, hint, error, required, id, name, validate, validateOn, className, children, onChange, onBlur, ...rest
}: FieldProps) {
  const auto = useId();
  const { labels, locale } = useWords();
  const form = useContext(FormContext);
  const root = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState<ReactNode>(null);
  const [touched, setTouched] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [answered, setAnswered] = useState(false); // the user changed it since the server's errors came
  const initial = useRef<string | null>(null);
  const controlId = id ?? `amo-${auto}`;
  const when = validateOn ?? form?.validateOn ?? "submit";

  const control = (): Control | undefined => {
    const el = root.current?.ownerDocument.getElementById(controlId);
    return el && root.current?.contains(el) && "setCustomValidity" in el ? (el as Control) : undefined;
  };
  // A SelectMenu, Combobox or picker is a button; its value is in a hidden input with the name.
  const read = (el: Control) => {
    if (!(el instanceof HTMLButtonElement)) return valueOf(el);
    const kept = name ? root.current?.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`) : null;
    return kept?.value ?? "";
  };
  const check = (): Check => {
    const el = control();
    if (!el) return { valid: true };
    el.setCustomValidity("");
    const value = read(el);
    let message: ReactNode = el instanceof HTMLButtonElement
      ? (required && value === "" ? labels.field.valueMissing : null)
      : problem(el, labels.field, locale);
    if (message == null && validate) {
      const own = validate(value, valuesOf(el.form));
      if (shown(own)) message = own;
    }
    // Keep the browser in step, so :invalid and checkValidity() agree with what is shown.
    if (message != null && el.validity.valid) el.setCustomValidity(typeof message === "string" ? message : " ");
    setFound(message);
    return { valid: message == null, control: el };
  };
  const latest = useRef({ check, found });
  latest.current = { check, found };

  useEffect(() => form?.register(() => latest.current.check()), [form]);
  useEffect(() => { setAnswered(false); }, [form?.errors]);
  useEffect(() => {
    const el = control();
    if (!el) return;
    initial.current = read(el);
    const reset = () => {
      setFound(null);
      setTouched(false);
      setDirty(false);
      el.setCustomValidity("");
    };
    el.form?.addEventListener("reset", reset);
    return () => el.form?.removeEventListener("reset", reset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlId]);

  // Picking from a SelectMenu or a picker fires no change event, but writes the hidden input's
  // value attribute: treat that as the change.
  const changed = () => {
    const el = control();
    if (!el) return;
    setDirty(read(el) !== initial.current);
    setAnswered(true);
    if (when === "change" || latest.current.found != null) latest.current.check();
  };
  const onPick = useRef(changed);
  onPick.current = changed;
  useEffect(() => {
    const kept = name ? root.current?.querySelector(`input[type="hidden"][name="${name}"]`) : null;
    if (!kept || typeof MutationObserver === "undefined") return;
    const watch = new MutationObserver(() => onPick.current());
    watch.observe(kept, { attributes: true, attributeFilter: ["value"] });
    return () => watch.disconnect();
  }, [name]);

  const server = name && !answered ? form?.errors?.[name] : undefined;
  const message = shown(error) ? error : shown(server) ? server : found;
  const hintId = hint != null ? `${controlId}-hint` : undefined;
  const errorId = shown(message) ? `${controlId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <FieldContext.Provider value={{ id: controlId, name, describedBy, invalid: !!errorId, required }}>
      <div
        ref={root}
        className={cx("amo-field", className)}
        data-touched={touched || undefined}
        data-dirty={dirty || undefined}
        onChange={(e) => {
          onChange?.(e);
          changed();
        }}
        onBlur={(e) => {
          onBlur?.(e);
          if (root.current?.contains(e.relatedTarget as Node | null)) return;
          setTouched(true);
          if (when !== "submit" && control()) check();
        }}
        {...rest}
      >
        <label className="amo-field__label" htmlFor={controlId}>
          {label}
          {note != null && <small>{note}</small>}
        </label>
        {children}
        {errorId && <p className="amo-field__error" id={errorId}>{message}</p>}
        {hintId && <p className="amo-field__hint" id={hintId}>{hint}</p>}
      </div>
    </FieldContext.Provider>
  );
}

/** Props a control takes from the surrounding Field unless set explicitly. */
export function useFieldProps<P extends { id?: string; name?: string; "aria-describedby"?: string; "aria-invalid"?: unknown; required?: boolean }>(props: P) {
  const f = useField();
  if (!f) return props;
  return {
    ...props,
    id: props.id ?? f.id,
    name: props.name ?? f.name,
    "aria-describedby": props["aria-describedby"] ?? f.describedBy,
    "aria-invalid": props["aria-invalid"] ?? (f.invalid || undefined),
    required: props.required ?? f.required,
  };
}

/* ---------------- Form ---------------- */
export interface FormProps extends ComponentPropsWithRef<"form"> {
  /** Errors from the server by field `name`. Each shows on its Field until the user changes that field. */
  errors?: Record<string, ReactNode>;
  /** When its Fields check, unless a Field says otherwise. Default `"submit"`. */
  validateOn?: ValidateOn;
  /**
   * Called with the values by `name` when every Field is right. The page does not reload: send them
   * yourself. Without it, `onSubmit` or `action` take over as usual, also only when every Field is right.
   */
  onValues?: (values: FormValues, event: FormEvent<HTMLFormElement>) => void;
}

/**
 * A `<form>` that checks its Fields before it sends. When one is wrong, nothing is sent: each Field
 * says what is wrong in the app's words, and focus goes to the first. The browser's own bubbles stay off.
 * ```tsx
 * <Form onValues={(v) => save(v)} errors={serverErrors}>
 *   <Field label="Email" name="email"><Input type="email" required /></Field>
 *   <Button type="submit">Save</Button>
 * </Form>
 * ```
 */
export function Form({ errors, validateOn = "submit", onValues, onSubmit, noValidate = true, className, ...rest }: FormProps) {
  const fields = useRef(new Set<() => Check>());
  const context = useMemo<FormContextValue>(() => ({
    errors,
    validateOn,
    register: (check) => {
      fields.current.add(check);
      return () => { fields.current.delete(check); };
    },
  }), [errors, validateOn]);
  return (
    <FormContext.Provider value={context}>
      <form
        className={cx("amo-form", className)}
        noValidate={noValidate}
        onSubmit={(e) => {
          const wrong = [...fields.current].map((check) => check()).filter((c) => !c.valid);
          // A control outside a Field still counts, as it would for the browser.
          const loose = [...e.currentTarget.elements].find((el) => (el as Control).willValidate && !(el as Control).checkValidity()) as Control | undefined;
          const first = [...wrong.map((c) => c.control), loose].filter((el): el is Control => !!el)
            .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))[0];
          if (wrong.length || loose) {
            e.preventDefault();
            first?.focus();
            return;
          }
          onSubmit?.(e);
          if (onValues && !e.defaultPrevented) {
            e.preventDefault();
            onValues(valuesOf(e.currentTarget), e);
          }
        }}
        {...rest}
      />
    </FormContext.Provider>
  );
}

/* ---------------- Fieldset ---------------- */
export interface FieldsetProps extends ComponentPropsWithRef<"fieldset"> {
  /** Name of the group. */
  legend: ReactNode;
}
/** Group of checkboxes, radios or switches with a mono legend. */
export function Fieldset({ legend, className, children, ...rest }: FieldsetProps) {
  return (
    <fieldset className={cx("amo-fieldset", className)} {...rest}>
      <legend className="amo-field__label">{legend}</legend>
      {children}
    </fieldset>
  );
}

/* ---------------- Input ---------------- */
export interface InputProps extends Omit<ComponentPropsWithRef<"input">, "size"> {
  /** Monospace text, for IDs, commands, hashes. */
  mono?: boolean;
  /** How big it is. */
  size?: "sm" | "md";
}
/** A one-line text field, for inside a `Field`. */
export function Input({ mono, size = "md", className, ...props }: InputProps) {
  const p = useFieldProps(props);
  return <input className={cx("amo-input", mono && "amo-input--mono", size === "sm" && "amo-input--sm", className)} {...p} />;
}

/** Input with prefix/suffix cells or an attached button. */
export function InputGroup({ className, ...rest }: ComponentPropsWithRef<"div">) {
  return <div className={cx("amo-input-group", className)} {...rest} />;
}
/** Prefix/suffix cell inside an InputGroup: "https://", "$", "MS". */
export function InputAddon({ className, ...rest }: ComponentPropsWithRef<"span">) {
  return <span className={cx("amo-input-group__addon", className)} {...rest} />;
}

/* ---------------- Textarea ---------------- */
/** A text field with several lines. */
export function Textarea({ className, ...props }: ComponentPropsWithRef<"textarea">) {
  const p = useFieldProps(props);
  return <textarea className={cx("amo-textarea", className)} {...p} />;
}

/* ---------------- Select ---------------- */
export type SelectOption = string | { value: string; label?: ReactNode; disabled?: boolean };
export interface SelectProps extends ComponentPropsWithRef<"select"> {
  /** Shorthand for <option> children. */
  options?: readonly SelectOption[];
  /** Props for the wrapper that draws the chevron. */
  wrapperClassName?: string;
}
/** Native select with a square chevron. The option list stays native. */
export function Select({ options, wrapperClassName, children, ...props }: SelectProps) {
  const p = useFieldProps(props);
  return (
    <div className={cx("amo-select", wrapperClassName)}>
      <select {...p}>
        {options?.map((o) =>
          typeof o === "string" ? (
            <option key={o} value={o}>{o}</option>
          ) : (
            <option key={o.value} value={o.value} disabled={o.disabled}>{o.label ?? o.value}</option>
          ),
        )}
        {children}
      </select>
    </div>
  );
}

/* ---------------- Checkbox / Radio / Switch ---------------- */
type ToggleBase = Omit<ComponentPropsWithRef<"input">, "type"> & {
  /** Visible label. Omit only if you pass aria-label. */
  label?: ReactNode;
  /** On the `<label>` around it. `className` goes on the input. */
  labelClassName?: string;
};

function mergeRefs<T>(...refs: (Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const r of refs) {
      if (typeof r === "function") r(node);
      else if (r) (r as { current: T | null }).current = node;
    }
  };
}

export interface CheckboxProps extends ToggleBase {
  /**
   * Visible label. Without it, only the checkbox is rendered, with no `<label>` around it, so it can sit in
   * a label of yours (a table row, a card). Then name it with that label or `aria-label`.
   */
  label?: ReactNode;
  /** Mixed state ("some selected"). */
  indeterminate?: boolean;
}
/** A native checkbox with its label, or on its own for a label of yours. */
export function Checkbox({ label, labelClassName, indeterminate, ref, className, ...props }: CheckboxProps) {
  const inner = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (inner.current) inner.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  // A label inside another label is invalid, and a click on it toggles twice.
  if (label == null) return <input type="checkbox" ref={mergeRefs(ref, inner)} className={cx("amo-check__box", className)} {...props} />;
  return (
    <label className={cx("amo-check", labelClassName)}>
      <input type="checkbox" ref={mergeRefs(ref, inner)} className={className} {...props} />
      <span>{label}</span>
    </label>
  );
}

/** A native radio with its label. Radios with the same `name` belong together. */
export function Radio({ label, labelClassName, ...props }: ToggleBase) {
  return (
    <label className={cx("amo-radio", labelClassName)}>
      <input type="radio" {...props} />
      {label != null && <span>{label}</span>}
    </label>
  );
}

export interface SwitchProps extends ToggleBase {
  /** Show the mono ON/OFF readout. Default true. */
  showState?: boolean;
}
/** Checkbox with role="switch", for settings that apply immediately. */
export function Switch({ label, labelClassName, showState = true, ...props }: SwitchProps) {
  return (
    <label className={cx("amo-switch", labelClassName)}>
      <input type="checkbox" role="switch" {...props} />
      {showState && <span className="amo-switch__state" aria-hidden="true" />}
      {label != null && <span>{label}</span>}
    </label>
  );
}

/* ---------------- Range ---------------- */
export interface RangeProps extends Omit<ComponentPropsWithRef<"input">, "type"> {}
/** Thin track, square thumb, accent fill up to the value. */
export function Range({ className, style, onChange, ...props }: RangeProps) {
  const p = useFieldProps(props);
  const min = Number(p.min ?? 0);
  const max = Number(p.max ?? 100);
  const [uncontrolled, setUncontrolled] = useState(() => Number(p.defaultValue ?? (min + max) / 2));
  const value = p.value !== undefined ? Number(p.value) : uncontrolled;
  const pct = ((value - min) / (max - min || 1)) * 100;
  const handle = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setUncontrolled(Number(e.target.value));
      onChange?.(e);
    },
    [onChange],
  );
  return (
    <input
      type="range"
      className={cx("amo-range", className)}
      style={vars(style, { "--_pct": `${pct}%` })}
      onChange={handle}
      {...p}
    />
  );
}

/* ---------------- Segmented ---------------- */
export interface SegmentedOption<V extends string = string> {
  /** What onChange gives back. */
  value: V;
  /** The visible text. */
  label: ReactNode;
  /** Can't be used. */
  disabled?: boolean;
}
export interface SegmentedProps<V extends string = string>
  extends Omit<ComponentPropsWithRef<"div">, "onChange" | "defaultValue"> {
  /** The choices, two or more. */
  options: readonly SegmentedOption<V>[];
  /** Controlled value. */
  value?: V;
  /** First value, when uncontrolled. */
  defaultValue?: V;
  /** Called with the new value. */
  onChange?: (value: V) => void;
  /** Radio group name. Generated when omitted. */
  name?: string;
  /** How big it is. */
  size?: "md" | "lg";
  /** "pills": separate boxes that wrap onto more lines, for filters with many options. Default "joined". */
  variant?: "joined" | "pills";
  /** Accessible name for the group. Required unless aria-labelledby is set. */
  "aria-label"?: string;
}
/**
 * One-of-N picker built from native radios: arrow keys work, no JS needed for the look.
 * ```tsx
 * <Segmented aria-label="Period" options={[{value:"7d",label:"7D"}, …]} value={p} onChange={setP} />
 * ```
 */
export function Segmented<V extends string = string>({
  options, value, defaultValue, onChange, name, size = "md", variant = "joined", className, ...rest
}: SegmentedProps<V>) {
  const auto = useId();
  const groupName = name ?? `amo-seg-${auto}`;
  return (
    <div role="radiogroup" className={cx("amo-segmented", size === "lg" && "amo-segmented--lg", variant === "pills" && "amo-segmented--pills", className)} {...rest}>
      {options.map((o) => (
        <label key={o.value}>
          <input
            type="radio"
            name={groupName}
            value={o.value}
            disabled={o.disabled}
            {...(value !== undefined
              ? { checked: value === o.value, onChange: () => onChange?.(o.value) }
              : { defaultChecked: defaultValue === o.value, onChange: () => onChange?.(o.value) })}
          />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}
