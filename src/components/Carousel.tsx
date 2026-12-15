import { Children, useCallback, useEffect, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent, type ReactNode } from "react";
import { cx, px, vars, type Length, inlineKey, isRtl } from "../utils";
import { IconButton } from "./Button";
import { useWords } from "./Provider";

export interface CarouselProps extends Omit<ComponentPropsWithRef<"section">, "children"> {
  /** Accessible name: "Recent posters". */
  label: string;
  /** Each child is one slide. */
  children: ReactNode;
  /** Slide width: "100%" (default), 280, "min(80%, 320px)". Narrower shows several at once. */
  slideWidth?: Length;
  /** Space between slides. Default 16. */
  gap?: Length;
  /** Where a slide stops. Default "start". */
  align?: "start" | "center";
  /** Prev on the first slide goes to the last, and back. */
  loop?: boolean;
  /** Milliseconds per slide. Adds a pause button; stops on hover, focus, hidden tabs and reduced motion. */
  autoplay?: number;
  /** Markers under the track. Default true. */
  markers?: boolean;
  /** "02 / 05" readout. Default true. */
  counter?: boolean;
  /** Called with the stop that came into view. */
  onIndexChange?: (index: number) => void;
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const two = (n: number) => String(n).padStart(2, "0");

/**
 * Slides on a native scroll-snap track, so touch, trackpad and find-in-page work. Buttons, markers
 * and arrow keys move between stops; with several slides in view, the last stop shows the final ones.
 */
export function Carousel({
  label, children, slideWidth = "100%", gap = 16, align = "start", loop, autoplay, markers = true, counter = true,
  onIndexChange, className, style, onPointerEnter, onPointerLeave, onFocus, onBlur, ...rest
}: CarouselProps) {
  const { carousel: t } = useWords().labels;
  const slides = Children.toArray(children);
  const track = useRef<HTMLDivElement>(null);
  const [stops, setStops] = useState(slides.length);
  const [index, setIndex] = useState(0);
  const [said, setSaid] = useState("");
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  // Where a button press is heading, so quick presses count from there, not from mid-scroll.
  const target = useRef<number | null>(null);

  /** Distances from the first slide the track can rest at; slides that can't reach the edge share the last one. */
  const offsets = useCallback((): number[] => {
    const el = track.current;
    if (!el) return [0];
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    const rtl = isRtl(el);
    const out: number[] = [];
    for (const s of Array.from(el.children) as HTMLElement[]) {
      const shift = align === "center" ? (el.clientWidth - s.offsetWidth) / 2 : 0;
      const lead = rtl ? el.clientWidth - s.offsetLeft - s.offsetWidth : s.offsetLeft;
      const at = Math.min(max, Math.max(0, lead - shift));
      if (!out.length || at - out[out.length - 1]! > 1) out.push(at);
    }
    return out.length ? out : [0];
  }, [align]);

  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const at = offsets();
    setStops(at.length);
    const now = Math.abs(el.scrollLeft); // runs negative in right-to-left
    let near = 0;
    at.forEach((o, i) => { if (Math.abs(o - now) < Math.abs(at[near]! - now)) near = i; });
    if (target.current !== null) {
      if (near !== target.current) return;
      target.current = null;
    }
    setIndex(near);
  }, [offsets]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [sync, slides.length]);

  const notify = useRef(onIndexChange);
  const reported = useRef(0);
  useEffect(() => { notify.current = onIndexChange; });
  useEffect(() => {
    if (reported.current === index) return;
    reported.current = index;
    notify.current?.(index);
  }, [index]);

  const go = (to: number, auto = false) => {
    const at = offsets();
    const next = loop || auto ? (to + at.length) % at.length : Math.min(at.length - 1, Math.max(0, to));
    target.current = next;
    setIndex(next);
    if (!auto) setSaid(t.moved(next + 1, at.length));
    const el = track.current;
    el?.scrollTo({ left: at[next]! * (isRtl(el) ? -1 : 1), behavior: reduced() ? "auto" : "smooth" });
  };

  const step = (by: number) => go((target.current ?? index) + by);

  const running = !!autoplay && playing && !held && stops > 1;
  const goRef = useRef(go);
  useEffect(() => { goRef.current = go; });
  useEffect(() => {
    if (!running || reduced()) return;
    const timer = setInterval(() => { if (!document.hidden) goRef.current(index + 1, true); }, autoplay);
    return () => clearInterval(timer);
  }, [running, autoplay, index]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return; // arrow keys inside a slide belong to the slide
    const to = { ArrowLeft: (target.current ?? index) - 1, ArrowRight: (target.current ?? index) + 1, Home: 0, End: stops - 1 }[inlineKey(e)];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };
  const release = () => { target.current = null; };
  const atStart = !loop && index === 0;
  const atEnd = !loop && index >= stops - 1;

  return (
    <section
      className={cx("amo-carousel", align === "center" && "amo-carousel--center", className)}
      aria-roledescription={t.carousel}
      aria-label={label}
      style={vars(style, { "--_slide": px(slideWidth), "--_gap": px(gap) })}
      onPointerEnter={(e) => { onPointerEnter?.(e); if (e.pointerType === "mouse") setHeld(true); }}
      onPointerLeave={(e) => { onPointerLeave?.(e); if (e.pointerType === "mouse") setHeld(false); }}
      onFocus={(e) => { onFocus?.(e); setHeld(true); }}
      onBlur={(e) => { onBlur?.(e); if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
      {...rest}
    >
      <div
        ref={track}
        className="amo-carousel__track"
        tabIndex={0}
        role="group"
        aria-label={t.slides(label)}
        onScroll={sync}
        onScrollEnd={() => { release(); sync(); }} // wherever it came to rest is the truth
        onWheel={release}
        onPointerDown={release}
        onKeyDown={onKeyDown}
      >
        {slides.map((s, i) => (
          <div key={i} className="amo-carousel__slide" role="group" aria-roledescription={t.slide} aria-label={t.position(i + 1, slides.length)}>{s}</div>
        ))}
      </div>
      {stops > 1 && (
        <div className="amo-carousel__bar">
          {counter && <span className="amo-carousel__count" aria-hidden="true">{two(index + 1)} / {two(stops)}</span>}
          {markers && (
            <div className="amo-carousel__marks">
              {Array.from({ length: stops }, (_, i) => (
                <button key={i} type="button" aria-label={t.goTo(i + 1)} aria-current={i === index ? "true" : undefined} onClick={() => go(i)} />
              ))}
            </div>
          )}
          <div className="amo-carousel__nav">
            {!!autoplay && (
              <IconButton
                size="sm"
                label={playing ? t.pause : t.play}
                icon={playing ? "❚❚" : "▶"}
                // An explicit Play runs even though the button still has focus.
                onClick={() => { setPlaying(!playing); setHeld(false); }}
              />
            )}
            {/* aria-disabled, not disabled: focus stays on the button when it reaches an end. */}
            <IconButton size="sm" label={t.previous} icon={<span className="amo-mirror" aria-hidden="true">←</span>} aria-disabled={atStart || undefined} onClick={() => step(-1)} />
            <IconButton size="sm" label={t.next} icon={<span className="amo-mirror" aria-hidden="true">→</span>} aria-disabled={atEnd || undefined} onClick={() => step(1)} />
          </div>
        </div>
      )}
      <span className="amo-sr-only" aria-live="polite">{said}</span>
    </section>
  );
}
