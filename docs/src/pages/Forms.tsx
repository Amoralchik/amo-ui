import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Forms() {
  return (
    <Container>
      <PageHero
        page="forms"
        index="ENTRY 002"
        title={<><Hl>Input</Hl>/<br />Output</>}
        lede="Native elements, restyled. The switch, the segmented control and the checks are all real inputs, so forms, autofill and keyboard support behave as usual."
        toc={[["field", "A / Field & input"], ["select", "B / Select & textarea"], ["choice", "C / Check & radio"],
          ["switch", "D / Switch"], ["range", "E / Range"], ["segmented", "F / Segmented"], ["color", "G / Color"], ["unsaved", "H / Unsaved changes"], ["example", "I / Example"]]}
      />

      <DocBlock id="field" num="A / Field & input" title="Field"
        intro={<><code>Field</code> renders the label, hint and error, and <b>wires them to the control inside it</b>: id, <code>aria-describedby</code> and <code>aria-invalid</code> are set for you. Type a space in Node ID to see the error.</>}>
        <Demo name="forms/Fields" layout="grid" />
        <ApiTable rows={[
          { prop: "label", type: "ReactNode", note: "Mono label, linked to the control." },
          { prop: "note", type: "ReactNode", note: "Right side of the label row: “Required”, “0 / 280”." },
          { prop: "hint", type: "ReactNode", note: "Help text under the control." },
          { prop: "error", type: "ReactNode", note: "Error text. Marks the control aria-invalid." },
          { prop: "required", type: "boolean", note: "Passed to the control." },
          { prop: "id", type: "string", note: "Control id. Generated with useId when omitted." },
        ]} />
      </DocBlock>

      <DocBlock id="select" num="B / Select & textarea" title="Select"
        intro={<>The native <code>&lt;select&gt;</code> with a square chevron. Pass <code>options</code> or <code>&lt;option&gt;</code> children. The option list stays native, so it's accessible and works well on mobile.</>}>
        <Demo name="forms/SelectTextarea" layout="grid" />
      </DocBlock>

      <DocBlock id="choice" num="C / Checkbox & radio" title="Choice"
        intro={<>Checked boxes fill with the accent. Radios stay round so they read as "pick one". <code>indeterminate</code> is a prop, not a DOM chore.</>}>
        <Demo name="forms/Choice" layout="grid" />
      </DocBlock>

      <DocBlock id="switch" num="D / Switch" title="Switch"
        intro={<>A checkbox with <code>role="switch"</code>, for settings that apply immediately. It shows an ON/OFF readout unless <code>showState={"{false}"}</code>.</>}>
        <Demo name="forms/Switches" layout="stack" />
      </DocBlock>

      <DocBlock id="range" num="E / Range" title="Range"
        intro="A thin track with a square thumb. The accent fill follows the value in every browser, whether the input is controlled or uncontrolled.">
        <Demo name="forms/Ranges" layout="grid" />
      </DocBlock>

      <DocBlock id="segmented" num="F / Segmented" title="Segmented"
        intro="A one-of-N picker built from native radios, so arrow keys move the selection. It's typed by its values. The theme and accent switches above use it. With five or more options, use pills: they wrap onto more lines on phones.">
        <Demo name="forms/SegmentedDemo" />
        <ApiTable rows={[
          { prop: "options", type: "{ value, label, disabled? }[]", note: "" },
          { prop: "value / defaultValue / onChange", type: "V", note: "Controlled or uncontrolled." },
          { prop: "variant", type: '"joined" | "pills"', note: "pills: separate boxes that wrap. The selected one is filled with the accent, or outlined in a skin that sets --amo-pill-fill to 0." },
          { prop: "size / name", type: '"md" | "lg" / string', note: "name submits the value with a form." },
        ]} />
      </DocBlock>

      <DocBlock id="color" num="G / Color" title="Color"
        intro={<><code>ColorPicker</code> is a field that opens an editor: saturation and brightness on a square, hue on a strip, and a hex field. Arrow keys move one step, Shift or the Page keys ten. For the accent of the whole app, use <a className="amo-link" href="#/foundations/theme-state"><code>AccentPicker</code></a>.</>}>
        <Demo name="forms/ColorPickerDemo" layout="block" />
        <Demo name="forms/ColorEditorDemo" label="ColorEditor" layout="block" />
        <Demo name="forms/SwatchDemo" label="Swatch" />
        <ApiTable rows={[
          { prop: "value / defaultValue", type: "string | null", note: "Any hex color. ColorPicker and ColorEditor both give back #rrggbb." },
          { prop: "onChange", type: "(color) => void", note: "Live, for every step of a drag. A cleared ColorPicker gives null." },
          { prop: "onChangeEnd", type: "(color) => void", note: "Once, when the pointer or key is let go or the hex field is left. Save to a server here." },
          { prop: "name / clearable / placeholder / size", type: "ColorPicker", note: "name submits #rrggbb, or an empty value." },
          { prop: "Swatch color", type: "string | [string, string]", note: "Any CSS color. Two split the square in half." },
          { prop: "Swatch checked / label / size", type: 'boolean / string / "sm" | "md" | "lg"', note: "The tick is ink or white, whichever reads better on a hex color. Screen readers skip a swatch without a label." },
        ]} />
      </DocBlock>

      <DocBlock id="unsaved" num="H / Unsaved changes" title="Unsaved changes"
        intro={<>One bar for every form on a settings page. Each form reports itself with <code>useDirtySection()</code>; Save goes through them in page order, stops at the first that fails and leaves the rest as they are. Change a few things below: the webhook only saves with an <code>https</code> address.</>}>
        <Demo name="forms/UnsavedDemo" layout="block" />
        <ApiTable rows={[
          { prop: "<UnsavedChanges>", type: "around the page", note: "Shows the bar, and asks before the tab is closed or reloaded. onSaved and onSaveError(error, section) are for toasts and logs." },
          { prop: "useNavigationBlock", type: "hook", note: "Asks before links inside the app too. It depends on your router: the setup guide has one for React Router and one for Next.js." },
          { prop: "useDirtySection()", type: "{ id, label, dirty, save, discard }", note: "save returns a promise: if it rejects or gives false, the section stays dirty. Put the ref it returns on the form, for the page order." },
          { prop: "blockedReason", type: "string", note: "Why a section can't be saved yet. The bar shows it beside the button." },
          { prop: "manual", type: "boolean", note: "For actions like posting a message: Save and Discard skip it, but leaving still asks. The returned save() runs only this section." },
          { prop: "useDraft(saved)", type: "{ value, dirty, set, reset, commit, open }", note: "The state of one form. Fields the user hasn't touched follow the saved value. commit(sent) marks it as saved; open(row) starts over with another one." },
          { prop: "useUnsavedChanges()", type: "{ dirty, sections, busy, saveAll, discardAll, release }", note: "For a bar of your own, with bar={false}. Call release() before a save goes to another page." },
          { prop: "useUnsavedGuard(dirty)", type: "{ blocked, leave, stay, release }", note: "Only the question before leaving, without sections." },
        ]} />
        <Demo name="forms/SaveBarDemo" label="SaveBar alone" layout="block" />
        <ApiTable rows={[
          { prop: "open", type: "boolean", note: "Keep the bar mounted and change this. Screen readers hear of it once, not with every key." },
          { prop: "onSave / onDiscard", type: "() => void", note: "Without onSave the button submits the form around it. Without onDiscard there is no such button." },
          { prop: "count / detail / error / blockedReason", type: "number / ReactNode", note: "What it says. An error is read out at once." },
          { prop: "busy", type: "boolean", note: "While saving. The buttons wait, and keep the focus." },
        ]} />
      </DocBlock>

      <DocBlock id="example" num="I / Example" title="Deploy a node"
        intro="Everything together: layout components, fields with validation, one primary action and one quiet action. Deploy unlocks once you tick the box.">
        <Demo name="forms/DeployForm" layout="block" surface="grid-paper" />
      </DocBlock>
    </Container>
  );
}
