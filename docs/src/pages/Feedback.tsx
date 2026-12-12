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
        toc={[["alert", "A / Alert"], ["progress", "B / Progress"], ["spinner", "C / Spinner"], ["tooltip", "D / Tooltip"], ["dialog", "E / Dialog"], ["toast", "F / Toast"]]}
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
        intro={<>Shows on hover after a short delay, or at once on keyboard focus. Esc hides it. It's wired with <code>aria-describedby</code>, so it adds to the control's name and never replaces it. Don't put anything essential in a tooltip.</>}>
        <Demo name="feedback/Tooltips" />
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
        intro={<>Wrap the app in <code>&lt;ToastProvider&gt;</code>, then call <code>useToast().toast()</code>. The countdown line is the timer: hover or focus pauses it. Fault toasts stay until dismissed and are announced at once. Others are polite. Passing the same <code>id</code> again replaces a toast.</>}>
        <Demo name="feedback/Toasts" />
        <ApiTable rows={[
          { prop: "title / description", type: "ReactNode", note: "The message." },
          { prop: "tone", type: '"neutral" | "info" | "ok" | "warn" | "fault"', note: "Bar color and state label." },
          { prop: "duration", type: "number", note: "In ms. Default 5000. Fault defaults to Infinity." },
          { prop: "action", type: "{ label, onClick }", note: "One button. Clicking it also dismisses the toast." },
          { prop: "id", type: "string", note: "Reuse it to update a toast in place." },
        ]} />
      </DocBlock>
    </Container>
  );
}
