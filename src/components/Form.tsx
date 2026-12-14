import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithRef,
  type ReactNode,
  type Ref,
} from "react";
import { cx, vars } from "../utils";

/* ============================================================
   Field: label + control + hint/error, wired automatically.
   Any AMO control inside a <Field> picks up its id,
   aria-describedby and aria-invalid from context.
   ============================================================ */
interface FieldContextValue {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required?: boolean;
}
const FieldContext = createContext<FieldContextValue | null>(null);

/** Read the surrounding Field's wiring (id, describedBy, invalid). */
export const useField = () => useContext(FieldContext);

export interface FieldProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Linked to the control. */
  label: ReactNode;
  /** Right-aligned note in the label row: "Required", "0 / 280". */
  note?: ReactNode;
  /** Help under the control. */
  hint?: ReactNode;
  /** Error message. Marks the control aria-invalid. */
  error?: ReactNode;
  /** Passed on to the control. */
  required?: boolean;
  /** Control id. Generated when omitted. */
  id?: string;
  /** One control: an `Input`, a `Select`, a `DatePicker`… */
  children: ReactNode;
}

/**
 * ```tsx
 * <Field label="Call sign" hint="3–12 characters" error={err}>
 *   <Input placeholder="TRS-933" />
 * </Field>
 * ```
 */
export function Field({ label, note, hint, error, required, id, className, children, ...rest }: FieldProps) {
  const auto = useId();
  const controlId = id ?? `amo-${auto}`;
  const hintId = hint != null ? `${controlId}-hint` : undefined;
  const errorId = error != null && error !== false ? `${controlId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <FieldContext.Provider value={{ id: controlId, describedBy, invalid: !!errorId, required }}>
      <div className={cx("amo-field", className)} {...rest}>
        <label className="amo-field__label" htmlFor={controlId}>
          {label}
          {note != null && <small>{note}</small>}
        </label>
        {children}
        {errorId && <p className="amo-field__error" id={errorId}>{error}</p>}
        {hintId && <p className="amo-field__hint" id={hintId}>{hint}</p>}
      </div>
    </FieldContext.Provider>
  );
}

/** Props a control takes from the surrounding Field unless set explicitly. */
export function useFieldProps<P extends { id?: string; "aria-describedby"?: string; "aria-invalid"?: unknown; required?: boolean }>(props: P) {
  const f = useField();
  if (!f) return props;
  return {
    ...props,
    id: props.id ?? f.id,
    "aria-describedby": props["aria-describedby"] ?? f.describedBy,
    "aria-invalid": props["aria-invalid"] ?? (f.invalid || undefined),
    required: props.required ?? f.required,
  };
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
  /** Mixed state ("some selected"). */
  indeterminate?: boolean;
}
/** A native checkbox with its label. */
export function Checkbox({ label, labelClassName, indeterminate, ref, ...props }: CheckboxProps) {
  const inner = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (inner.current) inner.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <label className={cx("amo-check", labelClassName)}>
      <input type="checkbox" ref={mergeRefs(ref, inner)} {...props} />
      {label != null && <span>{label}</span>}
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
