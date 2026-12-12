import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Overlays() {
  return (
    <Container>
      <PageHero
        page="overlays"
        index="ENTRY 006"
        title={<>Over&shy;<Hl>lay</Hl></>}
        lede="Things that float: panels, menus, listboxes and side sheets. They use the browser's Popover API and <dialog>, so the top layer, Esc and focus return come built in. No positioning library."
        toc={[["popover", "A / Popover"], ["menu", "B / Dropdown menu"], ["context", "C / Context menu"], ["hover-card", "D / Hover card"],
          ["select", "E / Select & combobox"], ["sheet", "F / Sheet & drawer"], ["alert-dialog", "G / Alert dialog"]]}
      />

      <DocBlock id="popover" num="A / Popover" title="Popover"
        intro={<>A non-modal panel anchored to its trigger. It flips to the other side when there's no room and stays on screen. Outside click or Esc closes it; Esc returns focus to the trigger. Pass any element as <code>trigger</code>: it gets <code>aria-expanded</code> and the click handler.</>}>
        <Demo name="overlays/PopoverDemo" />
        <ApiTable rows={[
          { prop: "trigger", type: "ReactElement", note: "Usually a Button. Your own onClick and ref still work." },
          { prop: "open / defaultOpen / onOpenChange", type: "boolean / (open) => void", note: "Controlled or uncontrolled." },
          { prop: "side / align / offset", type: '"top" | "bottom" | "start" | "end" | "left" | "right" / "start" | "center" | "end"', note: "Preferred placement. Default bottom, start." },
          { prop: "title / label", type: "ReactNode / string", note: "Mono header bar (also the accessible name), or a plain aria-label." },
          { prop: "flush", type: "boolean", note: "No padding, for lists you build yourself." },
        ]} />
      </DocBlock>

      <DocBlock id="menu" num="B / Dropdown menu" title="Dropdown menu"
        intro={<>Items are data, not components: actions, links, checkboxes, radios, labels and separators. Arrow keys move, Home and End jump, typing a letter jumps to the next match, Esc closes and returns focus. ArrowDown on the trigger opens on the first item, ArrowUp on the last.</>}>
        <Demo name="overlays/MenuDemo" />
        <ApiTable rows={[
          { prop: "items", type: "MenuEntry[]", note: "{ label, onSelect, href, icon, shortcut, tone: \"danger\", disabled } · { type: \"checkbox\", checked, onCheckedChange } · { type: \"radio\", checked, onSelect } · { type: \"label\" } · { type: \"separator\" }" },
          { prop: "trigger / side / align", type: "ReactElement / Side / Align", note: "Same as Popover." },
          { prop: "label", type: "string", note: "Menu name. Default: labelled by the trigger." },
        ]} />
      </DocBlock>

      <DocBlock id="context" num="C / Context menu" title="Context menu"
        intro={<>Wrap an area and right-click opens the menu at the pointer. Keyboard users get the same menu with Shift+F10 or the Menu key on anything focused inside it.</>}>
        <Demo name="overlays/ContextDemo" layout="block" />
      </DocBlock>

      <DocBlock id="hover-card" num="D / Hover card" title="Hover card"
        intro={<>A preview on hover, or at once on keyboard focus. Moving the pointer into the card keeps it open. Touch has no hover, so treat it as a bonus: the same details should be one click away.</>}>
        <Demo name="overlays/HoverDemo" />
      </DocBlock>

      <DocBlock id="select" num="E / Select & combobox" title="Select & combobox"
        intro={<><code>SelectMenu</code> is the custom listbox for options with descriptions or rich labels; focus stays on the button and keys work like a native select. <code>Combobox</code> filters as you type. Both work inside <code>Field</code>, take a <code>name</code> for forms, and are typed: <code>{"SelectMenu<Range>"}</code> only accepts your union. For plain text options the native <code>Select</code> is still the simplest.</>}>
        <Demo name="overlays/SelectDemo" layout="block" />
        <ApiTable rows={[
          { prop: "options", type: "{ value, label, textValue?, description?, disabled? }[]", note: "textValue is used for typeahead and filtering when label isn't a string." },
          { prop: "value / defaultValue / onValueChange", type: "T / (value: T) => void", note: "Controlled or uncontrolled." },
          { prop: "placeholder / name / size", type: 'ReactNode / string / "sm" | "md"', note: "name renders a hidden input." },
          { prop: "filter / empty", type: "(option, query) => boolean / ReactNode", note: "Combobox only: custom matching and the no-match text." },
        ]} />
      </DocBlock>

      <DocBlock id="sheet" num="F / Sheet & drawer" title="Sheet & drawer"
        intro={<>A modal panel on the native <code>&lt;dialog&gt;</code> that slides in from an edge: details, filters, mobile navigation. <code>Drawer</code> is the bottom sheet with a grab handle. <code>size</code> sets the width, or the height for top and bottom.</>}>
        <Demo name="overlays/SheetDemo" />
      </DocBlock>

      <DocBlock id="alert-dialog" num="G / Alert dialog" title="Alert dialog"
        intro={<>For answers that must be given: <code>role="alertdialog"</code>, no ✕ and no backdrop close. Cancel has focus first and Esc means Cancel, so the safe choice is the default. <code>busy</code> locks it while the action runs.</>}>
        <Demo name="overlays/AlertDemo" />
      </DocBlock>
    </Container>
  );
}
