import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Feedback() {
  return (
    <Container>
      <PageHero
        page="feedback"
        index="ENTRY 005"
        title={<>Sta<Hl>tus</Hl></>}
        lede="How the system talks back: alerts, progress, spinners, tooltips, dialogs and toasts. States read like a log: INITIALIZING, STABLE, FAULT."
        toc={[["alert", "A / Alert"], ["progress", "B / Progress"], ["spinner", "C / Spinner"], ["tooltip", "D / Tooltip"], ["truncate", "D.2 / Truncate"], ["dialog", "E / Dialog"], ["toast", "F / Toast"]]}
      />

      <DocBlock id="alert" num="A / Alert" title="Alert"
        intro={<>Inline messages. <code>tone</code> sets the bar and the state label: busy (INITIALIZING), ok (STABLE), warn (CAUTION), fault (FAULT), info or neutral. Fault alerts are <code>role="alert"</code> and interrupt screen readers. The others are polite <code>role="status"</code>.</>}>
        <Demo name="feedback/Alerts" layout="block" />
      </DocBlock>

      <DocBlock id="progress" num="B / Progress" title="Progress"
        intro={<>Bar, segments or dots, all with <code>role="progressbar"</code> and real values. Leave out <code>value</code> for an indeterminate bar. <code>format</code> changes the readout, for example XP or "% full".</>}>
        <Demo name="feedback/ProgressDemo" layout="block" />
      </DocBlock>

      <DocBlock id="spinner" num="C / Spinner" title="Spinner"
        intro={<>Four quarter-blocks stepping clockwise. It's a <code>role="status"</code> with hidden text, so pass <code>label={"{null}"}</code> when visible text already says what's loading. <code>SpinnerText</code> is the | / – \ version for inline text.</>}>
        <Demo name="feedback/Spinners" />
      </DocBlock>

      <DocBlock id="tooltip" num="D / Tooltip" title="Tooltip"
        intro={<>Shows on hover after a short delay, at once on keyboard focus, and on tap when the trigger isn't a control. Esc hides it. It sits in the top layer, so no scrolling box cuts it off. It's wired with <code>aria-describedby</code>, so it adds to the control's name and never replaces it. Don't put anything essential in a tooltip.</>}>
        <Demo name="feedback/Tooltips" />
        <ApiTable rows={[
          { prop: "content", type: "ReactNode", note: "Empty (null, false or \"\") renders the child as it is, so you don't need a condition." },
          { prop: "children", type: "ReactElement", note: "One element that takes ref and event props. Nothing is wrapped around it." },
          { prop: "side", type: '"top" | "bottom" | "start" | "end" | "left" | "right"', note: "Default top. Flips when there is no room." },
          { prop: "delay", type: "number", note: "For hover, in ms. Default 250." },
          { prop: "shortcut", type: "ReactNode", note: "A keycap after the text." },
          { prop: "focusable", type: "boolean", note: "Default true: plain text becomes a tab stop, so its hint works by keyboard. false for decoration." },
          { prop: "className", type: "string", note: "On the tooltip." },
        ]} />
      </DocBlock>

      <DocBlock id="truncate" num="D.2 / Truncate" title="Truncate"
        intro={<>Cuts text to its box and shows the rest in a tooltip, only when something is missing. Screen readers always get the full text. In a table cell set a <code>maxWidth</code>, because cells grow with their text.</>}>
        <Demo name="feedback/Truncated" layout="block" />
        <ApiTable rows={[
          { prop: "lines", type: "number", note: "Lines to keep. Default 1." },
          { prop: "side / delay", type: "same as Tooltip", note: "Where and when the full text shows." },
          { prop: "focusable", type: "boolean", note: "Default true: cut text is a tab stop, except inside a link or button. false for long lists." },
        ]} />
      </DocBlock>

      <DocBlock id="dialog" num="E / Dialog" title="Dialog"
        intro={<>Built on the native modal <code>&lt;dialog&gt;</code>, so the browser handles the focus trap, Esc and focus return. With <code>dismissible={"{false}"}</code>, Esc and backdrop clicks are ignored and the person has to choose. Use it for destructive confirmations.</>}>
        <Demo name="feedback/DialogDemo" />
        <ApiTable rows={[
          { prop: "open / onOpenChange", type: "boolean / (open) => void", note: "Controlled." },
          { prop: "title / description", type: "ReactNode", note: "Become the dialog's accessible name and description." },
          { prop: "label", type: "ReactNode", note: "Mono text in the header bar." },
          { prop: "footer", type: "ReactNode", note: "Buttons, right-aligned." },
          { prop: "tone / size", type: '"default" | "accent" | "fault" / "sm" | "md" | "lg"', note: "Header color and width." },
          { prop: "dismissible", type: "boolean", note: "Default true. false ignores Esc and backdrop clicks and hides the ✕." },
        ]} />
      </DocBlock>

      <DocBlock id="toast" num="F / Toast" title="Toast"
        intro={<>Put one <code>&lt;ToastProvider&gt;</code> around the app, then call <code>toast()</code> from anywhere: a component, an API client, a plain function. Calls made before the provider mounts wait for it, and on the server they do nothing. The countdown line is the timer: hover or focus pauses it. Fault and busy toasts stay until you dismiss or replace them. Faults are announced at once, the others politely. While a modal dialog is open, toasts show above it and stay clickable.</>}>
        <Demo name="feedback/Toasts" />
        <ApiTable rows={[
          { prop: "title / description", type: "ReactNode", note: "The message." },
          { prop: "tone", type: '"neutral" | "info" | "ok" | "warn" | "fault" | "busy"', note: "Bar color and state label. Each has a shortcut: toast.ok(title, options)." },
          { prop: "state", type: "ReactNode", note: "Your own state label. null hides it: then the title has to say how it went, as color alone can't." },
          { prop: "duration", type: "number", note: "In ms. Default 5000. Fault and busy default to Infinity." },
          { prop: "action", type: "{ label, onClick }", note: "One button. Clicking it also dismisses the toast." },
          { prop: "id", type: "string", note: "toast() returns it. Pass it again to replace that toast in place, with a new countdown." },
          { prop: "toast.dismiss", type: "(id?) => void", note: "Hides one toast, or all of them." },
          { prop: "useToast()", type: "{ toast, dismiss }", note: "The same functions as a hook. It throws when there is no provider above the component." },
        ]} />
        <ApiTable columns={["ToastProvider", "Type"]} rows={[
          { prop: "position", type: '"bottom-end" | "top-start" | …', note: "top or bottom, then start, end, left or right. Default bottom-end." },
          { prop: "max", type: "number", note: "Most toasts on screen. Older ones leave first. Default 4." },
          { prop: "stateLabels", type: "boolean", note: "false leaves out [ STABLE ] and the like, for busy workspaces." },
        ]} />
      </DocBlock>
    </Container>
  );
}
