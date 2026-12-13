import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Display() {
  return (
    <Container>
      <PageHero
        page="display"
        index="ENTRY 007"
        title={<>Dis&shy;<Hl>play</Hl></>}
        lede="The small parts a dashboard is made of: rows, faces, counts, placeholders, empty states and the bits that open and close. Accordion and Collapsible are native <details>, so they work in prerendered pages with no script."
        toc={[["accordion", "A / Accordion"], ["collapsible", "B / Collapsible"], ["avatar", "C / Avatar"], ["badge", "D / Badge"],
          ["skeleton", "E / Skeleton"], ["empty", "F / Empty"], ["data-state", "G / Data state"], ["item", "H / Item"], ["ratio", "I / Aspect ratio"],
          ["scroll-area", "J / Scroll area"], ["toggle", "K / Toggle & group"], ["carousel", "L / Carousel"]]}
      />

      <DocBlock id="accordion" num="A / Accordion" title="Accordion"
        intro={<>A ruled list of questions or sections. <code>type="single"</code> uses the native <code>&lt;details name&gt;</code> group, so opening one closes the rest without JavaScript. Find-in-page opens the matching item.</>}>
        <Demo name="display/AccordionDemo" layout="block" />
        <ApiTable rows={[
          { prop: "items", type: "{ id, title, content, meta?, disabled? }[]", note: "id is also the element id, so #id links work." },
          { prop: "type", type: '"single" | "multiple"', note: "Default multiple." },
          { prop: "defaultOpen / onOpenChange", type: "string[] / (id, open) => void", note: "Uncontrolled; you hear about every toggle." },
          { prop: "numbered", type: "boolean", note: "01, 02… in mono before each title." },
        ]} />
      </DocBlock>

      <DocBlock id="collapsible" num="B / Collapsible" title="Collapsible"
        intro={<>One show-more section. Pass <code>open</code> and <code>onOpenChange</code> to control it.</>}>
        <Demo name="display/CollapsibleDemo" layout="block" />
        <ApiTable rows={[
          { prop: "summary", type: "ReactNode", note: "The row that toggles it." },
          { prop: "open / defaultOpen / onOpenChange", type: "boolean / (open) => void", note: "Controlled or uncontrolled." },
        ]} />
      </DocBlock>

      <DocBlock id="avatar" num="C / Avatar" title="Avatar"
        intro={<>Square by default, like everything else here. Without an image, or when it fails to load, it shows initials on a colour picked from the name, so the same person always looks the same.</>}>
        <Demo name="display/AvatarDemo" layout="row" />
        <ApiTable rows={[
          { prop: "name", type: "string", note: "Accessible name and initials." },
          { prop: "src / size / shape", type: 'string / "xs"…"xl" / "square" | "round"', note: "24, 32, 40, 56, 80 px." },
          { prop: "status", type: '"ok" | "warn" | "fault" | "accent" | "idle"', note: "Corner square. Decorative: say the status in text too." },
          { prop: "decorative", type: "boolean", note: "Hide it when the name is printed next to it." },
          { prop: "AvatarGroup max / label", type: "number / string", note: "Overlapping stack with +N." },
        ]} />
      </DocBlock>

      <DocBlock id="badge" num="D / Badge" title="Badge"
        intro={<>A solid block for counts and one-word markers. For bordered labels and filters, use <code>Tag</code>.</>}>
        <Demo name="display/BadgeDemo" layout="row" />
        <ApiTable rows={[
          { prop: "count / max", type: "number / number", note: "Above max reads \"99+\"." },
          { prop: "tone", type: '"accent" | "ink" | "ok" | "warn" | "fault" | "default"', note: "Default accent." },
          { prop: "dot", type: "boolean", note: "A bare square, no text." },
        ]} />
      </DocBlock>

      <DocBlock id="skeleton" num="E / Skeleton" title="Skeleton"
        intro={<>Hatched placeholders that crawl in steps, not a soft shimmer. They are hidden from screen readers: mark the region <code>aria-busy</code> and keep a text status.</>}>
        <Demo name="display/SkeletonDemo" layout="block" />
        <ApiTable rows={[
          { prop: "shape", type: '"rect" | "text" | "circle"', note: "Default rect, 80px tall." },
          { prop: "width / height", type: "number | string", note: "Numbers are px." },
          { prop: "lines", type: "number", note: "For text: several lines, the last one shorter." },
        ]} />
      </DocBlock>

      <DocBlock id="empty" num="F / Empty" title="Empty state"
        intro={<>Say what is missing, why, and what to do next. One primary action at most.</>}>
        <Demo name="display/EmptyDemo" layout="grid" />
        <ApiTable rows={[
          { prop: "title / description", type: "ReactNode", note: "Condensed caps title, plain sentence below." },
          { prop: "icon / label", type: "ReactNode", note: "Boxed glyph (∅, or ✕ for a fault) and a mono code line." },
          { prop: "tone", type: '"neutral" | "fault"', note: "fault: something failed." },
          { prop: "actions", type: "ReactNode", note: "Buttons." },
          { prop: "size / framed", type: '"sm" | "md" / boolean', note: "Dashed frame by default." },
        ]} />
      </DocBlock>

      <DocBlock id="data-state" num="G / Data state" title="Data state"
        intro={<>Loading, then an error, an empty state or the content: the part every data page repeats. It knows no data library; a query's <code>status</code>, <code>data</code>, <code>error</code> and <code>refetch</code> fit as they are. Pass <code>data</code>, and a failed refetch leaves what is on screen alone.</>}>
        <Demo name="display/DataStateDemo" layout="block" />
        <ApiTable rows={[
          { prop: "status", type: '"pending" | "loading" | "error" | "success"', note: "pending and loading mean the same." },
          { prop: "data / isEmpty", type: "T / boolean", note: "null or an empty list shows empty. isEmpty overrides that." },
          { prop: "children", type: "ReactNode | (data) => ReactNode", note: "Use a function, so it only runs when there is data." },
          { prop: "loading / empty", type: "ReactNode", note: "A placeholder in the shape of the content, and an Empty." },
          { prop: "error", type: "Error | string | element", note: "Text under the title. An element replaces the whole message. Turning status codes into words is up to the app." },
          { prop: "onRetry", type: "() => void", note: "Adds a Try again button." },
        ]} />
      </DocBlock>

      <DocBlock id="item" num="H / Item" title="Item"
        intro={<>The row every list is made of: media, title and description, a mono value, actions. With <code>href</code> the whole row is clickable and the actions still work on their own. <code>ItemGroup</code> puts rows in a ruled list.</>}>
        <Demo name="display/ItemDemo" layout="block" />
        <ApiTable rows={[
          { prop: "media / title / description", type: "ReactNode", note: "Media is usually an Avatar or an icon." },
          { prop: "meta / actions", type: "ReactNode", note: "Right side. Meta is tabular mono." },
          { prop: "href / target", type: "string", note: "The title becomes the link; its hit area covers the row." },
          { prop: "variant / size", type: '"plain" | "outline" | "muted" / "sm" | "md"', note: "Outline and muted stand alone, for settings rows." },
        ]} />
      </DocBlock>

      <DocBlock id="ratio" num="I / Aspect ratio" title="Aspect ratio"
        intro={<>A box that keeps its shape. Images, video, iframes and SVG inside fill it.</>}>
        <Demo name="display/RatioDemo" layout="block" />
        <ApiTable rows={[{ prop: "ratio", type: "number", note: "Width / height. Default 16 / 9." }]} />
      </DocBlock>

      <DocBlock id="scroll-area" num="J / Scroll area" title="Scroll area"
        intro={<>A named, focusable region, so keyboard users can scroll it. Thin ink scrollbars; a shade appears at an edge only when there is more to see.</>}>
        <Demo name="display/ScrollDemo" layout="block" />
        <ApiTable rows={[
          { prop: "label", type: "string", note: "Required accessible name." },
          { prop: "maxHeight / orientation", type: 'number | string / "vertical" | "horizontal" | "both"', note: "Edge shades are vertical only." },
        ]} />
      </DocBlock>

      <DocBlock id="toggle" num="K / Toggle & group" title="Toggle & toggle group"
        intro={<>Buttons that stay on (<code>aria-pressed</code>). In a group there is one tab stop and the arrow keys move. <code>single</code> allows none unless it is <code>required</code>. For a choice that a form submits, use <code>Segmented</code>.</>}>
        <Demo name="display/ToggleDemo" layout="block" />
        <ApiTable rows={[
          { prop: "Toggle pressed / defaultPressed / onPressedChange", type: "boolean / (pressed) => void", note: "Icon-only toggles need aria-label." },
          { prop: "ToggleGroup type", type: '"single" | "multiple"', note: "value is T | null, or T[]." },
          { prop: "variant", type: '"joined" | "pills"', note: "pills: separate boxes that wrap onto more lines." },
          { prop: "max", type: "number", note: "For multiple: at the limit the other buttons are disabled, and a line below says why." },
          { prop: "required", type: "true", note: "For single: pressing the active button keeps it on, and onValueChange never gets null." },
          { prop: "items / label", type: "{ value, label, aria-label?, disabled? }[] / string", note: "label names the group." },
          { prop: "value / defaultValue / onValueChange", type: "T | null  or  T[]", note: "Controlled or uncontrolled." },
        ]} />
      </DocBlock>

      <DocBlock id="carousel" num="L / Carousel" title="Carousel"
        intro={<>A native scroll-snap track, so swiping and trackpads just work. Buttons, markers and arrow keys move between stops. With several slides in view, the counter counts stops, not slides.</>}>
        <Demo name="display/CarouselDemo" layout="block" />
        <Demo name="display/CarouselCardsDemo" layout="block" />
        <ApiTable rows={[
          { prop: "label", type: "string", note: "Required accessible name. Each child is a slide." },
          { prop: "slideWidth / gap / align", type: 'length / length / "start" | "center"', note: "Default one full-width slide at a time." },
          { prop: "loop", type: "boolean", note: "Wraps at the ends." },
          { prop: "autoplay", type: "number (ms)", note: "Adds a pause button. Waits while hovered or focused; off with reduced motion." },
          { prop: "markers / counter / onIndexChange", type: "boolean / boolean / (index) => void", note: "" },
        ]} />
      </DocBlock>
    </Container>
  );
}
