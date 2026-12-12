import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Primitives() {
  return (
    <Container>
      <PageHero
        page="primitives"
        index="ENTRY 001"
        title={<>Primi&shy;<Hl>tives</Hl></>}
        lede="The small parts everything else is built from. Mono, uppercase, square, with a hard shadow on hover."
        toc={[["button", "A / Button"], ["icon-button", "B / Icon button"], ["link", "C / Link"], ["tag", "D / Tag & status"],
          ["meta", "E / Meta & spec"], ["kbd", "F / Kbd"], ["divider", "G / Divider"], ["steps", "H / Steps"]]}
      />

      <DocBlock id="button" num="A / Button" title="Button"
        intro={<>Renders a <code>&lt;button&gt;</code>, or an <code>&lt;a&gt;</code> when you pass <code>href</code>. Hover lifts it onto a hard shadow and click presses it flat. Put <b>one accent button per view</b>; it's the primary action.</>}>
        <Demo name="button/Variants" label="Variants" />
        <Demo name="button/Sizes" label="Sizes" />
        <Demo name="button/States" label="States" />
        <Demo name="button/Group" label="Group & block" layout="stack" />
        <ApiTable rows={[
          { prop: "variant", type: '"default" | "accent" | "ink" | "ghost" | "danger"', note: "Accent is the primary action. Ink's hover shadow uses the accent." },
          { prop: "size", type: '"xs" | "sm" | "md" | "lg"', note: "28, 36, 48 or 60px tall; 24, 32, 36 or 40px in compact density." },
          { prop: "block", type: "boolean", note: "Full width." },
          { prop: "arrow", type: "boolean | ReactNode", note: "Trailing glyph that nudges forward on hover. true renders →." },
          { prop: "busy", type: "boolean", note: "Blinking block cursor and aria-busy." },
          { prop: "href", type: "string", note: "Renders an <a>. With disabled, the link is removed and clicks are blocked." },
          { prop: "…rest", type: "button / anchor props", note: "Passed through, ref included." },
        ]} />
      </DocBlock>

      <DocBlock id="icon-button" num="B / Icon button" title="Icon button"
        intro={<>A square button. <code>label</code> is required: it becomes the accessible name and tooltip. <code>round</code> matches the circled glyphs on the posters; it's the one curve the system allows.</>}>
        <Demo name="button/IconButtons" />
      </DocBlock>

      <DocBlock id="link" num="C / Link" title="Link"
        intro={<>An arrow tells you where a link goes: <b>→ stays on the site</b> and <b>↗ leaves it</b>. <code>target="_blank"</code> adds ↗ and <code>rel="noopener noreferrer"</code> automatically.</>}>
        <Demo name="primitives/Links" />
      </DocBlock>

      <DocBlock id="tag" num="D / Tag & status" title="Tag & status"
        intro="Use a tag for categories, versions and states. Status is a square LED next to a mono label. Status always pairs a color with a word, so it never relies on color alone.">
        <Demo name="primitives/Tags" label="Tag" />
        <Demo name="primitives/StatusDots" label="Status" />
      </DocBlock>

      <DocBlock id="meta" num="E / Meta & spec" title="Meta & spec"
        intro="The quiet voice of the system. Use Meta for stack lines under a title, and KeyValue for specs in a corner or on a card.">
        <Demo name="primitives/MetaSpec" layout="grid" />
      </DocBlock>

      <DocBlock id="kbd" num="F / Kbd" title="Kbd" intro="Keycaps for shortcuts.">
        <Demo name="primitives/Keys" />
      </DocBlock>

      <DocBlock id="divider" num="G / Divider" title="Divider"
        intro={<>There's a hairline, a 2px ink rule, a labelled section break and a hazard strip. <code>space</code> sets the vertical margin.</>}>
        <Demo name="primitives/Dividers" layout="block" />
      </DocBlock>

      <DocBlock id="steps" num="H / Steps" title="Steps"
        intro={<>Numbered instructions with two-digit mono counters and a rule under each step. Each item can hold several paragraphs. <code>start</code> continues the count.</>}>
        <Demo name="primitives/StepsDemo" layout="block" />
      </DocBlock>
    </Container>
  );
}
