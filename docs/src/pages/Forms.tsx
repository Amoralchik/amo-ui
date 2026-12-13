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
          ["switch", "D / Switch"], ["range", "E / Range"], ["segmented", "F / Segmented"], ["example", "G / Example"]]}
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

      <DocBlock id="example" num="G / Example" title="Deploy a node"
        intro="Everything together: layout components, fields with validation, one primary action and one quiet action. Deploy unlocks once you tick the box.">
        <Demo name="forms/DeployForm" layout="block" surface="grid-paper" />
      </DocBlock>
    </Container>
  );
}
