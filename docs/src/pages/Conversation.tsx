import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Conversation() {
  return (
    <Container>
      <PageHero
        page="conversation"
        index="ENTRY 011"
        title={<>Talk<Hl>back</Hl></>}
        lede="The parts of a chat or an assistant panel, built for Rem's Ask. They draw the conversation and handle its input; fetching, streaming and storage stay in your code."
        toc={[["ask", "A / Ask panel"], ["messages", "B / Message & bubble"], ["text", "C / Message text"], ["trace", "D / Trace"],
          ["composer", "E / Composer & attachment"], ["questionnaire", "F / Questionnaire"]]}
      />

      <DocBlock id="ask" num="A / Ask panel" title="Ask panel"
        intro={<>Everything together. <code>MessageScroller</code> stays at the end while an answer arrives, but only if you are there: scroll up and it holds still, with a button back. Ask something, then scroll.</>}>
        <Demo name="conversation/AskDemo" layout="block" />
        <Demo name="conversation/SheetChatDemo" />
        <ApiTable rows={[
          { prop: "MessageScroller label", type: "string", note: "Required. The area is a role=log that can be focused and scrolled with the keyboard." },
          { prop: "busy", type: "boolean", note: "While true, screen readers hold the answer until it is complete." },
          { prop: "followKey", type: "string | number", note: "Change it when the reader sends something, to go back to the end." },
          { prop: "maxHeight / latestLabel / newLabel", type: "length / string / string", note: "It also fills a flex column, or a Sheet with the Composer as footer." },
          { prop: "Suggestions items / onPick", type: "string[] / (text) => void", note: "Questions to start from." },
        ]} />
      </DocBlock>

      <DocBlock id="messages" num="B / Message & bubble" title="Message & bubble"
        intro={<>One turn: the user at the end in ink, others at the start, <code>system</code> as a centred line. Screen readers hear who speaks even when no name is shown. <code>Bubble</code> is the surface on its own.</>}>
        <Demo name="conversation/MessagesDemo" layout="block" />
        <ApiTable rows={[
          { prop: "from", type: '"user" | "assistant" | "system"', note: "" },
          { prop: "name / hideName / avatar / time", type: "string / boolean / ReactNode / ReactNode", note: "Pass a translated name with hideName to replace the spoken \"You\" and \"Assistant\"." },
          { prop: "tone", type: '"ink" | "accent" | "muted" | "outline" | "plain"', note: "Default: ink for the user, plain for the assistant." },
          { prop: "continued", type: "boolean", note: "Same author as the message above: no avatar, name or time." },
          { prop: "actions / error", type: "ReactNode", note: "Below the bubble. The error is announced." },
        ]} />
      </DocBlock>

      <DocBlock id="text" num="C / Message text" title="Message text"
        intro={<>The slice of markdown that answers use: paragraphs, lists, bold, italic, code and links. It never renders HTML, so model output can't inject markup, and half-arrived text is fine. Tables, images and nested lists are out of scope.</>}>
        <Demo name="conversation/TextDemo" layout="block" />
        <ApiTable rows={[
          { prop: "children", type: "string", note: "" },
          { prop: "allowLink", type: "(href) => boolean", note: "Narrows which links are clickable. javascript: and data: never are." },
          { prop: "renderLink", type: "RenderLink", note: "Your router's link, for in-app paths." },
        ]} />
      </DocBlock>

      <DocBlock id="trace" num="D / Trace" title="Trace"
        intro={<>What the assistant looked at, folded to one line. While a step runs, the line shows that step.</>}>
        <Demo name="conversation/TraceDemo" layout="block" />
        <ApiTable rows={[
          { prop: "steps", type: "{ label, status?, detail?, meta? }[]", note: "status: pending, running, done (default) or failed." },
          { prop: "summary / defaultOpen", type: "ReactNode / boolean", note: "The closed line once all steps ended." },
          { prop: "statusLabels", type: "Partial<Record<TraceStatus, string>>", note: "Words for screen readers." },
        ]} />
      </DocBlock>

      <DocBlock id="composer" num="E / Composer & attachment" title="Composer & attachment"
        intro={<>The input grows with its text. Enter sends and Shift+Enter breaks the line; on touch keyboards Enter breaks the line and the button sends. Enter that confirms an IME suggestion never sends. With <code>onFiles</code> it also takes picked, pasted and dropped files.</>}>
        <Demo name="conversation/ComposerDemo" layout="block" />
        <ApiTable rows={[
          { prop: "label / onSend", type: "string / (text) => void | false", note: "Trimmed text; the input clears unless you return false." },
          { prop: "value / defaultValue / onValueChange", type: "string", note: "Control it to put the text back after a failed request." },
          { prop: "busy / onStop", type: "boolean / () => void", note: "Sending waits; with onStop the button becomes Stop." },
          { prop: "onFiles / accept / attachments / canSendEmpty", type: "(files) => void / string / ReactNode / boolean", note: "accept only filters the picker, so check pasted and dropped files too." },
          { prop: "hint / actions / maxLength / maxRows", type: "ReactNode / ReactNode / number / number", note: "" },
          { prop: "Attachment name / size / src / href", type: "string / bytes / string / string", note: "src shows a preview; otherwise the extension." },
          { prop: "Attachment progress / error / onRetry / onRemove", type: "0–100 / ReactNode / () => void / () => void", note: "" },
        ]} />
      </DocBlock>

      <DocBlock id="questionnaire" num="F / Questionnaire" title="Questionnaire"
        intro={<>For when the assistant needs to know more. One question at a time, with native radios and checkboxes. Answers stay when you go back, and at the end it folds into a summary.</>}>
        <Demo name="conversation/QuestionnaireDemo" layout="block" />
        <ApiTable rows={[
          { prop: "questions", type: "Question[]", note: "id, title, description, type (single, multiple, text), options, allowOther, optional, placeholder." },
          { prop: "onSubmit", type: "(answers) => void", note: "{ [id]: string | string[] }. Skipped questions are left out; \"Other\" gives its text." },
          { prop: "onDismiss", type: "() => void", note: "Adds \"Skip all\". Remove the component in the handler." },
          { prop: "labels", type: "Partial<QuestionnaireLabels>", note: "Every word it shows, for translation." },
        ]} />
      </DocBlock>
    </Container>
  );
}
