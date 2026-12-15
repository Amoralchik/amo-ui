import {
  useEffect, useId, useLayoutEffect, useRef, useState,
  type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type PointerEvent,
} from "react";
import { readableOn } from "../accent";
import { hexToHsv, hsvToHex, parseHex, type HSV } from "../color";
import { useTriggerFocus } from "../layer";
import { cx, inlineKey, isRtl, roveFocus, vars } from "../utils";
import { useFieldProps } from "./Form";
import { Popover, type Align, type Side } from "./Overlay";
import { useWords } from "./Provider";
import { useTheme } from "./ThemeProvider";
import { useTip } from "./Tooltip";

/* ============================================================
   Swatch
   ============================================================ */
export interface SwatchProps extends Omit<ComponentPropsWithRef<"span">, "color" | "children"> {
  /** Any CSS color, or two for a square split in half. */
  color: string | readonly [string, string];
  /** A tick, in ink or white, whichever reads better. For that the color has to be a hex one. */
  checked?: boolean;
  /** Says what the color means when nothing next to it does. Without it screen readers skip the swatch. */
  label?: string;
  /** Default: as tall as the text around it. */
  size?: "sm" | "md" | "lg";
}
/** A small square of a color: in a list of roles or tags, next to a name, on a button. */
export function Swatch({ color, checked, label, size, className, style, ...rest }: SwatchProps) {
  const [a, b] = typeof color === "string" ? [color, undefined] : color;
  const hexes = [a, b ?? a].map(parseHex).filter((c) => c !== null);
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx("amo-swatch", size && `amo-swatch--${size}`, checked && "is-checked", className)}
      style={vars(style, { "--_a": a, "--_b": b, "--_on": checked && hexes.length === 2 ? readableOn(...hexes) : undefined })}
      {...rest}
    />
  );
}

/* ============================================================
   Color editor
   ============================================================ */
export interface ColorEditorProps extends Omit<ComponentPropsWithRef<"div">, "onChange" | "defaultValue" | "color"> {
  /** A hex color, or null for none yet. */
  value?: string | null;
  /** First color, when uncontrolled. */
  defaultValue?: string | null;
  /** Called with "#rrggbb" for every step of a drag. */
  onChange?: (color: string) => void;
  /** Called once a change is finished: the pointer or the key is let go, or the hex field is left. Save to a server here. */
  onChangeEnd?: (color: string) => void;
}

const START: HSV = { h: 0, s: 100, v: 100 };
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

/** Saturation and brightness on a square, hue on a strip, and a hex field. In a form, use ColorPicker. */
export function ColorEditor({ value, defaultValue = null, onChange, onChangeEnd, className, style, ...rest }: ColorEditorProps) {
  const { colorEditor: t } = useWords().labels;
  const [inner, setInner] = useState(() => parseHex(defaultValue));
  const color = value !== undefined ? parseHex(value) : inner;
  // Not only the hex: on the way through gray or black it would forget the hue.
  const [kept, setHsv] = useState<HSV>(() => (color ? hexToHsv(color) : START));
  let hsv = kept;
  if (color && hsvToHex(kept) !== color) setHsv(hsv = hexToHsv(color, kept));
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const unfinished = useRef<string | null>(null);
  const hexId = useId();

  const emit = (hex: string) => {
    if (hex === color) return;
    if (value === undefined) setInner(hex);
    unfinished.current = hex;
    onChange?.(hex);
  };
  const set = (patch: Partial<HSV>) => {
    const next = { ...hsv, ...patch };
    setHsv(next);
    emit(hsvToHex(next));
  };
  const end = () => {
    const hex = unfinished.current;
    unfinished.current = null;
    if (hex) onChangeEnd?.(hex);
  };
  const commitDraft = () => {
    const hex = draft === null ? null : parseHex(draft);
    if (hex) emit(hex);
    end();
    return draft === null || hex !== null;
  };
  // Closing the panel around it takes the editor away before anything is let go or left.
  const leave = useRef(commitDraft);
  useLayoutEffect(() => { leave.current = commitDraft; });
  useEffect(() => () => { leave.current(); }, []);

  const area = useDrag((x, y) => set({ s: x * 100, v: (1 - y) * 100 }), end);
  const strip = useDrag((x) => set({ h: x * 360 }), end);
  const keys = (moves: (key: string, step: number) => Partial<HSV> | undefined) => ({
    onKeyDown: (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const patch = moves(inlineKey(e), e.shiftKey ? 10 : 1);
      if (!patch) return;
      e.preventDefault();
      set(patch);
    },
    onKeyUp: end,
    onBlur: end,
  });
  const [h, s, v] = [hsv.h, hsv.s, hsv.v].map(Math.round) as [number, number, number];
  const areaKeys = keys((key, step) => ({
    ArrowRight: { s: clamp(s + step, 100) }, ArrowLeft: { s: clamp(s - step, 100) },
    ArrowUp: { v: clamp(v + step, 100) }, ArrowDown: { v: clamp(v - step, 100) },
    PageUp: { v: clamp(v + 10, 100) }, PageDown: { v: clamp(v - 10, 100) },
    Home: { s: 0 }, End: { s: 100 },
  })[key]);
  const hueKeys = keys((key, step) => ({
    ArrowRight: { h: clamp(h + step, 360) }, ArrowUp: { h: clamp(h + step, 360) },
    ArrowLeft: { h: clamp(h - step, 360) }, ArrowDown: { h: clamp(h - step, 360) },
    PageUp: { h: clamp(h + 10, 360) }, PageDown: { h: clamp(h - 10, 360) },
    Home: { h: 0 }, End: { h: 360 },
  })[key]);

  return (
    <div
      role="group"
      aria-label={t.label}
      className={cx("amo-color-editor", className)}
      style={vars(style, { "--_h": hsv.h, "--_s": hsv.s, "--_v": hsv.v, "--_color": hsvToHex(hsv) })}
      {...rest}
    >
      <div className="amo-color-editor__area" {...area}>
        <span
          role="slider"
          tabIndex={0}
          data-autofocus
          className="amo-color-editor__thumb"
          aria-label={t.area}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={s}
          aria-valuetext={t.areaValue(s, v)}
          {...areaKeys}
        />
      </div>
      <div className="amo-color-editor__hue" {...strip}>
        <span
          role="slider"
          tabIndex={0}
          className="amo-color-editor__thumb"
          aria-label={t.hue}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={h}
          aria-valuetext={t.hueValue(h)}
          {...hueKeys}
        />
      </div>
      <div className="amo-color-editor__hex">
        <Swatch color={color ?? "transparent"} size="lg" />
        <label htmlFor={hexId} className="amo-field__label">{t.hex}</label>
        <input
          id={hexId}
          className="amo-input amo-input--sm amo-input--mono"
          dir="ltr"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          placeholder="#000000"
          value={draft ?? color ?? ""}
          aria-invalid={wrong || undefined}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            setWrong(false);
            // Three digits may be the start of six: those wait for Enter.
            const hex = parseHex(text);
            if (hex && text.trim().replace("#", "").length === 6) emit(hex);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // not the form around it
            if (commitDraft()) setDraft(null);
            else setWrong(true);
          }}
          onBlur={() => { commitDraft(); setDraft(null); setWrong(false); }}
        />
      </div>
    </div>
  );
}

/** Drag anywhere on an element that holds one slider. `x` and `y` are 0 to 1, from the start and the top. */
function useDrag(move: (x: number, y: number) => void, end: () => void) {
  const pointer = useRef<number | null>(null);
  const read = (e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget, box = el.getBoundingClientRect();
    const x = clamp((e.clientX - box.left - el.clientLeft) / (el.clientWidth || 1), 1);
    move(isRtl(el) ? 1 - x : x, clamp((e.clientY - box.top - el.clientTop) / (el.clientHeight || 1), 1));
  };
  const stop = (e: PointerEvent<HTMLElement>) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    end();
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || pointer.current !== null) return;
      e.preventDefault(); // the focus goes to the slider instead
      pointer.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.querySelector<HTMLElement>("[role=slider]")?.focus({ preventScroll: true });
      read(e);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => { if (pointer.current === e.pointerId) read(e); },
    onPointerUp: stop,
    onPointerCancel: stop,
    onLostPointerCapture: stop,
  };
}

/* ============================================================
   Color picker: a field that opens the editor
   ============================================================ */
export interface ColorPickerProps extends Omit<ComponentPropsWithRef<"button">, "value" | "defaultValue" | "onChange" | "color"> {
  /** A hex color, or null for none. */
  value?: string | null;
  /** First color, when uncontrolled. */
  defaultValue?: string | null;
  /** Called with "#rrggbb" for every step of a drag, and with null when cleared. */
  onChange?: (color: string | null) => void;
  /** Called once a change is finished. Save to a server here. */
  onChangeEnd?: (color: string | null) => void;
  /** Shown while it is empty. */
  placeholder?: string;
  /** Submits "#rrggbb" under this name, or an empty value. */
  name?: string;
  /** How big it is. */
  size?: "sm" | "md";
  /** Show a "Clear" action in the panel. */
  clearable?: boolean;
  /** Preferred side of the trigger. Flips when there is no room. */
  side?: Side;
  /** Which edges line up with the trigger. */
  align?: Align;
}
/** A field with a swatch that opens a color editor. Works inside Field (label, hint, error). */
export function ColorPicker(props: ColorPickerProps) {
  const {
    value: valueProp, defaultValue = null, onChange, onChangeEnd, placeholder, name, size = "md", clearable, side, align,
    className, disabled, ref: outerRef, ...rest
  } = useFieldProps(props);
  const trigger = useTriggerFocus(outerRef);
  const { colorPicker: t } = useWords().labels;
  const [inner, setInner] = useState(defaultValue);
  const value = parseHex(valueProp !== undefined ? valueProp : inner);
  const [open, setOpen] = useState(false);
  const set = (color: string | null) => {
    if (valueProp === undefined) setInner(color);
    onChange?.(color);
  };
  return (
    <>
      <Popover
        open={open}
        onOpenChange={setOpen}
        side={side}
        align={align}
        label={t.panel}
        className="amo-colorpicker__panel"
        trigger={
          <button
            ref={trigger.ref}
            type="button"
            disabled={disabled}
            className={cx("amo-select-trigger", size === "sm" && "amo-select-trigger--sm", className)}
            {...rest}
          >
            <Swatch color={value ?? "transparent"} className={value ? undefined : "amo-swatch--none"} />
            {value
              ? <span className="amo-select-trigger__value amo-colorpicker__hex"><bdi dir="ltr">{value}</bdi></span>
              : <span className="amo-select-trigger__value amo-select-trigger__placeholder">{placeholder ?? t.placeholder}</span>}
          </button>
        }
      >
        <ColorEditor value={value} onChange={set} onChangeEnd={onChangeEnd} />
        {clearable && value && (
          <div className="amo-datepicker__foot">
            <button type="button" className="amo-link" onClick={() => { set(null); onChangeEnd?.(null); setOpen(false); trigger.refocus(); }}>{t.clear}</button>
          </div>
        )}
      </Popover>
      {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
    </>
  );
}

/* ============================================================
   Accent picker
   ============================================================ */
export interface AccentPickerProps extends Omit<ComponentPropsWithRef<"div">, "onChange" | "children"> {
  /** What to call the accents, for tooltips and screen readers: `{ acid: "Acid green" }`. Default: the names they have in the provider. */
  names?: Readonly<Record<string, string>>;
  /** `false` leaves only the presets. Default true. */
  custom?: boolean;
  /** Called after a preset is picked, or a change of the custom color is finished. Save to a server here: the provider only remembers it in this browser. */
  onChangeEnd?: (choice: { accent: string; customAccent: string | null }) => void;
}
/** The accents of the `<ThemeProvider>` above as swatches, and one more for the user's own color. */
export function AccentPicker({ names, custom = true, onChangeEnd, className, onKeyDown, ...rest }: AccentPickerProps) {
  const { accentPicker: t } = useWords().labels;
  const { accent, accents, accentVars, customAccent, setAccent, setCustomAccent } = useTheme();
  const [stop, setStop] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState<string | null>(null);
  const customOn = accent === "custom";
  const tabStop = Math.min(stop ?? (customOn ? accents.length : Math.max(0, accents.indexOf(accent))), accents.length - (custom ? 0 : 1));
  const tip = useTip({ content: t.custom });

  return (
    <div
      role="group"
      aria-label={t.label}
      className={cx("amo-accent-picker", className)}
      {...rest}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented) roveFocus(e, [...e.currentTarget.querySelectorAll<HTMLElement>(":scope > button")]);
      }}
    >
      {accents.map((name, i) => (
        <AccentButton
          key={name}
          name={name}
          label={names?.[name] ?? name}
          style={accentVars[name] as CSSProperties}
          pressed={accent === name}
          tabIndex={i === tabStop ? 0 : -1}
          onFocus={() => setStop(i)}
          onPick={() => { setAccent(name); onChangeEnd?.({ accent: name, customAccent }); }}
        />
      ))}
      {custom && (
        <Popover
          open={open}
          onOpenChange={setOpen}
          label={t.custom}
          className="amo-colorpicker__panel"
          trigger={
            <button
              type="button"
              className="amo-accent-picker__item"
              aria-label={t.custom}
              aria-pressed={customOn}
              tabIndex={tabStop === accents.length ? 0 : -1}
              {...tip.on}
              onFocus={(e) => { setStop(accents.length); tip.on.onFocus(e); }}
              onClick={(e) => {
                if (customAccent && !customOn) {
                  setAccent("custom");
                  onChangeEnd?.({ accent: "custom", customAccent });
                }
                // Nothing chosen yet: begin with the accent in use.
                setStart(parseHex(getComputedStyle(e.currentTarget).getPropertyValue("--amo-accent")));
              }}
            >
              <Swatch color={customAccent ?? "transparent"} checked={customOn} className={cx("amo-accent-picker__custom", !customAccent && "is-unset")} />
            </button>
          }
        >
          <ColorEditor
            value={customAccent ?? start}
            onChange={setCustomAccent}
            onChangeEnd={(color) => onChangeEnd?.({ accent: "custom", customAccent: color })}
          />
        </Popover>
      )}
      {custom && !open && tip.tip}
    </div>
  );
}

function AccentButton({ name, label, style, pressed, tabIndex, onFocus, onPick }: {
  name: string; label: string; style: CSSProperties; pressed: boolean; tabIndex: number; onFocus: () => void; onPick: () => void;
}) {
  const tip = useTip({ content: label });
  return (
    <>
      <button
        type="button"
        className="amo-accent-picker__item"
        aria-label={label}
        aria-pressed={pressed}
        tabIndex={tabIndex}
        {...tip.on}
        onFocus={(e) => { onFocus(); tip.on.onFocus(e); }}
        onClick={onPick}
      >
        {/* The accent is set on the swatch only: the button keeps the focus ring of the page. */}
        <Swatch color="var(--amo-accent)" checked={pressed} data-accent={name} style={{ "--_on": "var(--amo-on-accent)", ...style } as CSSProperties} />
      </button>
      {tip.tip}
    </>
  );
}
