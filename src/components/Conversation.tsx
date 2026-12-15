import {
  Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ClipboardEvent, type ComponentPropsWithRef, type DragEvent, type FormEvent, type KeyboardEvent, type ReactNode,
} from "react";
import { formatNumber } from "../format";
import { en, type AmoLabels } from "../labels";
import { useLink, type RenderLink } from "../link";
import { cx, px, type Length } from "../utils";
import { Button, IconButton } from "./Button";
import { CodeBlock } from "./Containers";
import { Progress, SpinnerText } from "./Feedback";
import { Input, Textarea } from "./Form";
import { useWords } from "./Provider";

/* ============================================================
   Message and bubble
   ============================================================ */
export type BubbleTone = "ink" | "accent" | "muted" | "outline" | "plain";
export interface BubbleProps extends ComponentPropsWithRef<"div"> {
  /** "plain" has no surface. Default "muted". */
  tone?: BubbleTone;
}
/** The surface behind a message. Plain strings keep their line breaks. */
export function Bubble({ tone = "muted", className, children, ...rest }: BubbleProps) {
  return (
    <div className={cx("amo-bubble", `amo-bubble--${tone}`, typeof children === "string" && "amo-bubble--text", className)} dir={typeof children === "string" ? "auto" : undefined} {...rest}>
      {children}
    </div>
  );
}

export type MessageFrom = "user" | "assistant" | "system";
export interface MessageProps extends ComponentPropsWithRef<"div"> {
  /** user sits at the end, assistant at the start, system is a centred line ("Today", "Rem joined"). */
  from: MessageFrom;
  /** Who wrote it. Shown when given; without it screen readers still hear "You" or "Assistant". */
  name?: string;
  /** Keep `name` for screen readers only. */
  hideName?: boolean;
  /** Beside the bubble, usually an `Avatar`. */
  avatar?: ReactNode;
  /** Printed after the name. */
  time?: ReactNode;
  /** Surface behind the content. Default: ink for the user, plain for the assistant. */
  tone?: BubbleTone;
  /** Follows a message by the same author: tighter, without avatar and name. */
  continued?: boolean;
  /** Under the content: copy, retry, sources. */
  actions?: ReactNode;
  /** Delivery problem, e.g. "Not sent". */
  error?: ReactNode;
}
/** One turn of a conversation. */
export function Message({
  from, name, hideName, avatar, time, tone, continued, actions, error, className, children, ...rest
}: MessageProps) {
  const { labels: t } = useWords();
  if (from === "system") {
    return <div className={cx("amo-message amo-message--system", className)} {...rest}><span>{children}</span></div>;
  }
  const who = name ?? (from === "user" ? t.message.user : t.message.assistant);
  const showName = name !== undefined && !hideName && !continued;
  const showHead = showName || (time != null && !continued);
  return (
    <div
      className={cx("amo-message", `amo-message--${from}`, continued && "is-continued", avatar != null && "has-avatar", className)}
      {...rest}
    >
      {avatar != null && <div className="amo-message__avatar" aria-hidden="true">{avatar}</div>}
      <div className="amo-message__main">
        {showHead && (
          <div className="amo-message__head">
            {showName && <span className="amo-message__name">{name}</span>}
            {time != null && <span className="amo-message__time">{time}</span>}
          </div>
        )}
        {!showName && <span className="amo-sr-only">{who}: </span>}
        <Bubble tone={tone ?? (from === "user" ? "ink" : "plain")}>{children}</Bubble>
        {error != null && <div className="amo-message__error" role="alert">{error}</div>}
        {actions != null && <div className="amo-message__actions">{actions}</div>}
      </div>
    </div>
  );
}

/* ============================================================
   Message text: the small slice of markdown chat answers use
   ============================================================ */
type Inline = { t: "text" | "bold" | "em" | "code"; s: string } | { t: "link"; s: string; href: string };
type Block = { t: "p"; line: string } | { t: "list"; ordered: boolean; start: number; items: string[] } | { t: "code"; lang: string; code: string };

/** Web, mail and same-site links. Keeps javascript: and data: out. */
const safeHref = (href: string) => /^(https?:\/\/|mailto:|[/#])/i.test(href);

function parseInline(line: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of line.matchAll(/`([^`]+)`|\*\*([^*]+)\*\*|\[([^[\]]+)\]\(([^()\s]+)\)|(?<![\w*])\*(?![\s*])([^*]+)\*(?![\w*])/g)) {
    if (m.index > last) out.push({ t: "text", s: line.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: "code", s: m[1] });
    else if (m[2] !== undefined) out.push({ t: "bold", s: m[2] });
    else if (m[5] !== undefined) out.push({ t: "em", s: m[5] });
    else out.push({ t: "link", s: m[3]!, href: m[4]! });
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push({ t: "text", s: line.slice(last) });
  return out;
}

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let code: { lang: string; lines: string[] } | null = null;
  const flush = () => { if (para.length) blocks.push({ t: "p", line: para.join(" ") }); para = []; };
  const endCode = () => { if (code) blocks.push({ t: "code", lang: code.lang, code: code.lines.join("\n") }); code = null; };
  let gap = true; // a blank line ends a list
  for (const raw of text.split(/\r?\n/)) {
    const fence = /^\s*```\s*([\w+-]*)/.exec(raw);
    if (code) {
      if (fence) endCode();
      else (code as { lines: string[] }).lines.push(raw);
      continue;
    }
    if (fence) { flush(); code = { lang: fence[1]!, lines: [] }; gap = true; continue; }
    const line = raw.trim();
    const item = /^(?:([-*•])|(\d{1,9})[.)])\s+(.*)$/.exec(line);
    if (item) {
      flush();
      const ordered = item[2] !== undefined;
      const prev = blocks[blocks.length - 1];
      // Numbered answers often put a blank line between items; keep counting.
      if (prev?.t === "list" && prev.ordered === ordered && (!gap || ordered)) prev.items.push(item[3]!);
      else blocks.push({ t: "list", ordered, start: ordered ? Number(item[2]) : 1, items: [item[3]!] });
      gap = false;
    } else if (line === "") {
      flush();
      gap = true;
    } else {
      const title = /^#{1,6}\s+(.*)$/.exec(line);
      if (title) { flush(); blocks.push({ t: "p", line: `**${title[1]!.replace(/\*\*/g, "")}**` }); }
      else para.push(line);
      gap = true;
    }
  }
  flush();
  endCode(); // an open fence is still streaming in
  return blocks;
}

export interface MessageTextProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The text, with a little markdown: paragraphs, lists, bold, italic, code and links. */
  children: string;
  /** Which links may be clickable; others become plain text. Default: http(s), mailto, "/" and "#". */
  allowLink?: (href: string) => boolean;
  /** Render in-app links with your router. */
  renderLink?: RenderLink;
}
/**
 * Paragraphs, lists, **bold**, *italic*, `code`, fenced blocks and links. Everything else, HTML included, is
 * shown as text, so model output can't inject markup. Half-arrived text renders too.
 */
export function MessageText({ children, allowLink = () => true, renderLink, className, ...rest }: MessageTextProps) {
  const { labels: t } = useWords();
  const link = useLink();
  const blocks = useMemo(() => parseBlocks(children), [children]);
  const inline = (line: string): ReactNode[] => parseInline(line).map((p, i) => {
    if (p.t === "bold") return <strong key={i}>{inline(p.s)}</strong>;
    if (p.t === "em") return <em key={i}>{inline(p.s)}</em>;
    if (p.t === "code") return <code key={i}>{p.s}</code>;
    if (p.t === "link" && safeHref(p.href) && allowLink(p.href)) {
      const external = /^(https?:)?\/\//i.test(p.href);
      return (
        <Fragment key={i}>
          {renderLink && !external
            ? renderLink({ href: p.href, className: "amo-link", children: p.s })
            : link({ href: p.href, className: "amo-link", ...(external && { target: "_blank", rel: "noopener noreferrer" }), children: p.s })}
        </Fragment>
      );
    }
    return <Fragment key={i}>{p.s}</Fragment>;
  });
  return (
    <div className={cx("amo-message-text", className)} {...rest}>
      {blocks.map((b, i) => {
        if (b.t === "code") return <CodeBlock key={i} code={b.code} label={b.lang || t.code.text} />;
        if (b.t === "p") return <p key={i} dir="auto">{inline(b.line)}</p>;
        const items = b.items.map((it, j) => <li key={j}>{inline(it)}</li>);
        return b.ordered ? <ol key={i} dir="auto" start={b.start}>{items}</ol> : <ul key={i} dir="auto">{items}</ul>;
      })}
    </div>
  );
}

/* ============================================================
   Message scroller
   ============================================================ */
export interface MessageScrollerProps extends ComponentPropsWithRef<"div"> {
  /** Accessible name: "Conversation with Rem". */
  label: string;
  /** An answer is arriving. Screen readers wait and read it once it is complete. */
  busy?: boolean;
  /** Change it when the reader sends something: the view goes back to the end. */
  followKey?: string | number;
  /** Scrolls from this height on. */
  maxHeight?: Length;
  /** Button shown away from the end. Default "Latest". */
  latestLabel?: string;
  /** The same button once something new has arrived. Default "New messages". */
  newLabel?: string;
}
/**
 * Scroll area that stays at the end as messages arrive, but only for a reader who is there.
 * Scroll up and it holds still; a button leads back.
 */
export function MessageScroller({
  label, busy, followKey, maxHeight, latestLabel, newLabel, className, style, children, ...rest
}: MessageScrollerProps) {
  const { messageScroller: t } = useWords().labels;
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const lastTop = useRef(0);
  const [away, setAway] = useState<"no" | "read" | "new">("no");

  const toEnd = () => {
    const el = box.current;
    if (!el) return;
    pinned.current = true;
    el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
    setAway("no");
  };
  const atEnd = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight <= 24;

  useLayoutEffect(toEnd, [followKey]);
  useEffect(() => {
    const el = box.current, content = inner.current;
    if (!el || !content) return;
    let height = content.offsetHeight;
    const ro = new ResizeObserver(() => {
      const grew = content.offsetHeight > height;
      height = content.offsetHeight;
      if (pinned.current || atEnd(el)) toEnd();
      else if (grew) setAway("new");
    });
    ro.observe(content);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onScroll = () => {
    const el = box.current;
    if (!el) return;
    const end = atEnd(el);
    // Only scrolling up lets go. Text that arrived since the last scroll also leaves a gap below.
    pinned.current = end || (pinned.current && el.scrollTop >= lastTop.current);
    lastTop.current = el.scrollTop;
    if (pinned.current) setAway("no");
    else setAway((a) => (a === "new" ? a : "read"));
  };

  return (
    <div className={cx("amo-thread", className)} style={{ maxHeight: px(maxHeight), ...style }} {...rest}>
      <div ref={box} className="amo-thread__box" role="log" aria-label={label} aria-busy={busy || undefined} tabIndex={0} onScroll={onScroll}>
        <div ref={inner} className="amo-thread__inner">{children}</div>
      </div>
      {away !== "no" && (
        <Button
          size="sm"
          variant={away === "new" ? "accent" : "default"}
          className="amo-thread__jump"
          onClick={() => { toEnd(); box.current?.focus({ preventScroll: true }); }}
        >
          <span aria-hidden="true">↓</span> {away === "new" ? newLabel ?? t.new : latestLabel ?? t.latest}
        </Button>
      )}
    </div>
  );
}

/* ============================================================
   Suggestions
   ============================================================ */
export interface SuggestionsProps extends Omit<ComponentPropsWithRef<"ul">, "children"> {
  /** The texts to start from. */
  items: readonly string[];
  /** Called with the text that was clicked. */
  onPick: (text: string) => void;
  /** Can't be used. */
  disabled?: boolean;
}
/** Questions to start from, one tap each. */
export function Suggestions({ items, onPick, disabled, className, ...rest }: SuggestionsProps) {
  return (
    <ul role="list" className={cx("amo-suggestions", className)} {...rest}>
      {items.map((s) => (
        <li key={s}><button type="button" disabled={disabled} onClick={() => onPick(s)}>{s}<span className="amo-mirror" aria-hidden="true">→</span></button></li>
      ))}
    </ul>
  );
}

/* ============================================================
   Trace: what the assistant did to get there
   ============================================================ */
export type TraceStatus = "pending" | "running" | "done" | "failed";
export interface TraceStep {
  /** Tells it apart from the others. Keep it stable. */
  key?: string;
  /** What was done. */
  label: ReactNode;
  /** Default "done". */
  status?: TraceStatus;
  /** Under the label: what it found, or the error. */
  detail?: ReactNode;
  /** Right side: "0.4s", "48 rows". */
  meta?: ReactNode;
}
export interface TraceProps extends Omit<ComponentPropsWithRef<"details">, "children" | "open"> {
  /** The steps, oldest first. */
  steps: readonly TraceStep[];
  /** Closed-state line once all steps ended: "Looked at 3 pages". While one runs, its label shows instead. */
  summary: ReactNode;
  /** Shows the steps at first. */
  defaultOpen?: boolean;
  /** Words for screen readers. */
  statusLabels?: Partial<Record<TraceStatus, string>>;
}
const TRACE_MARKS: Record<Exclude<TraceStatus, "running">, string> = { pending: "·", done: "✓", failed: "×" };

/** Steps and tool calls behind an answer, folded to one line. */
export function Trace({ steps, summary, defaultOpen, statusLabels, className, ...rest }: TraceProps) {
  const { labels: t } = useWords();
  const running = steps.find((s) => s.status === "running");
  const failed = steps.some((s) => s.status === "failed");
  const mark = (s: TraceStatus) => (s === "running" ? <SpinnerText /> : <span aria-hidden="true">{TRACE_MARKS[s]}</span>);
  return (
    <details className={cx("amo-trace", className)} {...(defaultOpen && { open: true })} {...rest}>
      <summary className="amo-trace__head">
        <span className="amo-trace__mark" data-status={running ? "running" : failed ? "failed" : "done"}>
          {mark(running ? "running" : failed ? "failed" : "done")}
        </span>
        <span className="amo-trace__title">{running ? running.label : summary}</span>
        <span className="amo-trace__chev" aria-hidden="true">▾</span>
      </summary>
      <ol className="amo-trace__steps">
        {steps.map((s, i) => {
          const status = s.status ?? "done";
          return (
            <li key={s.key ?? i} data-status={status}>
              <span className="amo-trace__mark" data-status={status}>{mark(status)}</span>
              <div className="amo-trace__body">
                <span>{s.label}</span>
                <span className="amo-sr-only"> ({statusLabels?.[status] ?? t.trace[status]})</span>
                {s.detail != null && <div className="amo-trace__detail">{s.detail}</div>}
              </div>
              {s.meta != null && <span className="amo-trace__meta">{s.meta}</span>}
            </li>
          );
        })}
      </ol>
    </details>
  );
}

/* ============================================================
   Attachment
   ============================================================ */
/** 1536 → "1.5 KB". Pass a locale and units to write it in another language. */
export function formatBytes(n: number, locale?: string, units: AmoLabels["attachment"]["units"] = en.attachment.units): string {
  let i = 0;
  while (n >= 999.5 && i < units.length - 1) { n /= 1024; i++; }
  return `${formatNumber(n, locale, { maximumFractionDigits: i === 0 || n >= 100 ? 0 : 1, useGrouping: false })} ${units[i]}`;
}

export interface AttachmentProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** File name. */
  name: string;
  /** Bytes. */
  size?: number;
  /** Image preview. Otherwise the file extension shows. */
  src?: string;
  /** Makes the name a link. */
  href?: string;
  /** Upload progress, 0–100. */
  progress?: number;
  /** What went wrong: "Too large (max 10 MB)". */
  error?: ReactNode;
  /** Adds a button to try again, next to an error. */
  onRetry?: () => void;
  /** Text of the retry button. */
  retryLabel?: string;
  /** Adds a remove button. */
  onRemove?: () => void;
  /** Default: `Remove ${name}`. */
  removeLabel?: string;
}
/** A file in a message or waiting in the composer. */
export function Attachment({
  name, size, src, href, progress, error, onRetry, retryLabel, onRemove, removeLabel, className, ...rest
}: AttachmentProps) {
  const { labels: { attachment: t }, locale } = useWords();
  const link = useLink();
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1, dot + 5).toUpperCase() : t.file;
  const uploading = error == null && progress !== undefined && progress < 100;
  return (
    <div className={cx("amo-attachment", error != null && "amo-attachment--error", className)} {...rest}>
      <span className="amo-attachment__thumb" aria-hidden="true">{src ? <img src={src} alt="" /> : ext}</span>
      <div className="amo-attachment__main">
        {href
          ? link({ href, title: name, className: "amo-attachment__name", children: name })
          : <span className="amo-attachment__name" title={name}>{name}</span>}
        {error != null ? <span className="amo-attachment__note" role="alert">{error}</span>
          : uploading ? <Progress value={progress} aria-label={t.uploading(name)} className="amo-attachment__bar" />
          : size !== undefined && <span className="amo-attachment__note"><bdi>{formatBytes(size, locale, t.units)}</bdi></span>}
      </div>
      {error != null && onRetry && <Button size="sm" variant="ghost" onClick={onRetry}>{retryLabel ?? t.retry}</Button>}
      {onRemove && (
        <button type="button" className="amo-attachment__remove" aria-label={removeLabel ?? t.remove(name)} onClick={onRemove}>
          <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  );
}
/** Attachments in a wrapping row. */
export function AttachmentList({ className, ...rest }: ComponentPropsWithRef<"div">) {
  return <div className={cx("amo-attachments", className)} {...rest} />;
}

/* ============================================================
   Composer
   ============================================================ */
export interface ComposerProps extends Omit<ComponentPropsWithRef<"form">, "onSubmit" | "children"> {
  /** Accessible name of the input: "Ask Rem". */
  label: string;
  /** Shown while it is empty. */
  placeholder?: string;
  /** Controlled value. */
  value?: string;
  /** First value, when uncontrolled. */
  defaultValue?: string;
  /** Called with every change of the text. */
  onValueChange?: (text: string) => void;
  /** Gets the trimmed text; the input clears. Return false to keep it. */
  onSend: (text: string) => void | false;
  /** An answer is arriving: typing still works, sending waits. */
  busy?: boolean;
  /** Turns the send button into a stop button while busy. */
  onStop?: () => void;
  /** Can't be used. */
  disabled?: boolean;
  /** Allow sending without text (there are attachments, say). */
  canSendEmpty?: boolean;
  /** Receives picked, pasted and dropped files; adds an attach button. */
  onFiles?: (files: File[]) => void;
  /** `accept` of the file picker: "image/*,.pdf". Pasted and dropped files still need your own check. */
  accept?: string;
  /** Above the input: an AttachmentList. */
  attachments?: ReactNode;
  /** Under the input: "12 left today". */
  hint?: ReactNode;
  /** Right of the hint: a "New question" button. */
  actions?: ReactNode;
  /** Most characters. */
  maxLength?: number;
  /** Lines before it scrolls. Default 6. */
  maxRows?: number;
  /** Name of the send button. */
  sendLabel?: string;
  /** Name of the stop button. */
  stopLabel?: string;
  /** Name of the file button. */
  attachLabel?: string;
}
/**
 * Message input that grows with its text. Enter sends and Shift+Enter breaks the line; on touch
 * keyboards Enter breaks the line and the button sends.
 */
export function Composer({
  label, placeholder, value: valueProp, defaultValue = "", onValueChange, onSend, busy, onStop, disabled, canSendEmpty,
  onFiles, accept, attachments, hint, actions, maxLength, maxRows = 6, sendLabel, stopLabel, attachLabel,
  className, ...rest
}: ComposerProps) {
  const { composer: t } = useWords().labels;
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [dropping, setDropping] = useState(false);
  const set = (v: string) => { if (valueProp === undefined) setInner(v); onValueChange?.(v); };

  // Grow with the text; CSS max-height takes over after maxRows. A new width rewraps it.
  const fit = () => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    // Rounding at fractional zoom can leave 1px over; that is not worth a scrollbar.
    el.style.overflowY = el.scrollHeight - el.clientHeight > 2 ? "auto" : "hidden";
  };
  useLayoutEffect(fit, [value]);
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    let width = el.offsetWidth;
    const ro = new ResizeObserver(() => { if (el.offsetWidth !== width) { width = el.offsetWidth; fit(); } });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ready = !disabled && !busy && (value.trim() !== "" || !!canSendEmpty);
  const send = () => {
    if (!ready) return;
    const text = value.trim();
    if (onSend(text) !== false) set("");
    field.current?.focus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    // Enter that confirms an IME suggestion is not a send.
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    e.preventDefault();
    send();
  };
  const take = (list: FileList | null | undefined) => {
    const files = Array.from(list ?? []);
    if (files.length && !disabled) onFiles?.(files);
    return files.length > 0;
  };
  const hasFiles = (e: DragEvent) => !!onFiles && e.dataTransfer.types.includes("Files");

  return (
    <form
      className={cx("amo-composer", dropping && "is-dropping", className)}
      onSubmit={(e: FormEvent) => { e.preventDefault(); send(); }}
      onDragOver={(e) => { if (hasFiles(e)) { e.preventDefault(); setDropping(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false); }}
      onDrop={(e) => { if (hasFiles(e)) { e.preventDefault(); setDropping(false); take(e.dataTransfer.files); } }}
      {...rest}
    >
      {attachments}
      <div className="amo-composer__row">
        {onFiles && (
          <>
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              accept={accept}
              onChange={(e) => { take(e.target.files); e.target.value = ""; }}
            />
            <IconButton size="sm" variant="ghost" icon="+" label={attachLabel ?? t.attach} disabled={disabled} onClick={() => picker.current?.click()} />
          </>
        )}
        <Textarea
          ref={field}
          className="amo-composer__input"
          rows={1}
          aria-label={label}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          value={value}
          dir={value ? "auto" : undefined}
          style={{ maxHeight: `calc(${maxRows} * 1.4em + 16px)` }}
          onChange={(e) => set(e.target.value)}
          onKeyDown={onKeyDown}
          onPaste={(e: ClipboardEvent) => { if (onFiles && take(e.clipboardData.files)) e.preventDefault(); }}
        />
        {busy && onStop
          ? <IconButton size="sm" icon="■" label={stopLabel ?? t.stop} onClick={() => { onStop(); field.current?.focus(); }} />
          : <IconButton size="sm" type="submit" variant={ready ? "accent" : "default"} icon="↑" label={sendLabel ?? t.send} aria-disabled={!ready || undefined} />}
      </div>
      {(hint != null || actions != null) && (
        <div className="amo-composer__foot"><span className="amo-composer__hint">{hint}</span>{actions}</div>
      )}
    </form>
  );
}

/* ============================================================
   Questionnaire
   ============================================================ */
export interface QuestionOption {
  /** What the answer contains. */
  value: string;
  /** The visible text. */
  label: string;
  /** A line under the label. */
  description?: ReactNode;
}
export interface Question {
  /** Tells it apart from the others. Keep it stable. */
  id: string;
  /** The question. */
  title: string;
  /** A line of text under the title. */
  description?: ReactNode;
  /** Default "single". */
  type?: "single" | "multiple" | "text";
  /** The choices, for "single" and "multiple". */
  options?: readonly QuestionOption[];
  /** Adds a free-text choice; its text becomes the answer. */
  allowOther?: boolean;
  /** Can be passed over without an answer. */
  optional?: boolean;
  /** For "text". */
  placeholder?: string;
}
/** single and text questions give a string, multiple gives a list. Skipped questions are left out. */
export type Answers = Record<string, string | string[]>;

export interface QuestionnaireLabels {
  next: string; back: string; submit: string; other: string; otherInput: string;
  required: string; dismiss: string; none: string;
  progress: (step: number, total: number) => string;
}
export interface QuestionnaireProps extends Omit<ComponentPropsWithRef<"div">, "onSubmit" | "children"> {
  /** Accessible name: "Rem has 3 questions". */
  label: string;
  /** Shown one at a time. */
  questions: readonly Question[];
  /** The form then folds into a summary of the answers. */
  onSubmit: (answers: Answers) => void;
  /** Adds a way out without answering. */
  onDismiss?: () => void;
  /** Every word it shows. */
  labels?: Partial<QuestionnaireLabels>;
}
const OTHER = "\u0000other";

/** A few questions asked one at a time, inside the conversation. */
export function Questionnaire({ label, questions, onSubmit, onDismiss, labels, className, ...rest }: QuestionnaireProps) {
  const { questionnaire } = useWords().labels;
  const words = { ...questionnaire, ...labels };
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [other, setOther] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState(false);
  const [done, setDone] = useState(false);

  // A new question (or the summary) takes focus, or it would be lost with the old one.
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (root.current?.querySelector<HTMLElement>("[data-title]") ?? root.current)?.focus({ preventScroll: true });
  }, [step, done]);

  const answerOf = (q: Question): string | string[] | undefined => {
    if (q.type === "text") return other[q.id]?.trim() || undefined;
    const list = (picked[q.id] ?? []).map((v) => (v === OTHER ? other[q.id]?.trim() ?? "" : v)).filter(Boolean);
    return list.length === 0 ? undefined : q.type === "multiple" ? list : list[0];
  };

  if (done) {
    return (
      <div ref={root} className={cx("amo-quiz amo-quiz--done", className)} role="group" aria-label={label} tabIndex={-1} {...rest}>
        <dl>
          {questions.map((q) => {
            const a = answerOf(q);
            const named = (v: string) => q.options?.find((o) => o.value === v)?.label ?? v;
            return (
              <div key={q.id}>
                <dt>{q.title}</dt>
                <dd>{a === undefined ? words.none : Array.isArray(a) ? a.map(named).join(", ") : named(a)}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    );
  }

  const q = questions[step];
  if (!q) return null;
  const last = step === questions.length - 1;
  const multiple = q.type === "multiple";
  const sel = picked[q.id] ?? [];
  const titleId = `${uid}-t`, descId = `${uid}-d`, errId = `${uid}-e`;

  const go = (to: number) => { moved.current = true; setMissing(false); setStep(to); };
  const choose = (value: string, on: boolean) => {
    setMissing(false);
    setPicked({ ...picked, [q.id]: multiple ? (on ? [...sel, value] : sel.filter((v) => v !== value)) : [value] });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    // "Other" without its text is not an answer yet, even next to other choices.
    const blank = q.type !== "text" && sel.includes(OTHER) && !other[q.id]?.trim();
    if (blank || (!q.optional && answerOf(q) === undefined)) {
      setMissing(true);
      root.current?.querySelector<HTMLElement>(blank || q.type === "text" ? "[data-text]" : "input")?.focus();
      return;
    }
    if (!last) { go(step + 1); return; }
    const out: Answers = {};
    for (const it of questions) { const a = answerOf(it); if (a !== undefined) out[it.id] = a; }
    moved.current = true;
    setDone(true);
    onSubmit(out);
  };
  const option = (value: string, text: ReactNode, description?: ReactNode) => (
    <label key={value} className={cx(multiple ? "amo-check" : "amo-radio", "amo-quiz__option")}>
      <input
        type={multiple ? "checkbox" : "radio"}
        name={`${uid}-${q.id}`}
        checked={sel.includes(value)}
        onChange={(e) => choose(value, e.target.checked)}
      />
      <span>{text}{description != null && <small>{description}</small>}</span>
    </label>
  );
  const textInput = (
    <Input
      data-text=""
      size="sm"
      aria-label={q.type === "text" ? q.title : words.otherInput}
      aria-describedby={missing ? errId : undefined}
      aria-invalid={missing || undefined}
      placeholder={q.placeholder}
      value={other[q.id] ?? ""}
      onChange={(e) => { setMissing(false); setOther({ ...other, [q.id]: e.target.value }); }}
    />
  );

  return (
    <div ref={root} className={cx("amo-quiz", className)} role="group" aria-label={label} tabIndex={-1} {...rest}>
      <form onSubmit={submit} noValidate>
        <div className="amo-quiz__top">
          <span>{words.progress(step + 1, questions.length)}</span>
          {onDismiss && <button type="button" className="amo-quiz__dismiss" onClick={onDismiss}>{words.dismiss}</button>}
        </div>
        <fieldset key={q.id} aria-labelledby={titleId} aria-describedby={cx(q.description != null && descId, missing && errId)}>
          <p id={titleId} className="amo-quiz__title" data-title="" tabIndex={-1}>{q.title}</p>
          {q.description != null && <p id={descId} className="amo-quiz__desc">{q.description}</p>}
          {q.type === "text" ? textInput : (
            <div className="amo-quiz__options">
              {q.options?.map((o) => option(o.value, o.label, o.description))}
              {q.allowOther && option(OTHER, words.other)}
              {q.allowOther && sel.includes(OTHER) && textInput}
            </div>
          )}
        </fieldset>
        {missing && <p id={errId} role="alert" className="amo-quiz__error">{words.required}</p>}
        <div className="amo-quiz__nav">
          {step > 0 && <Button size="sm" variant="ghost" onClick={() => go(step - 1)}>{words.back}</Button>}
          <Button size="sm" type="submit" variant="accent">{last ? words.submit : words.next}</Button>
        </div>
      </form>
    </div>
  );
}
