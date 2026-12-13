import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Containers() {
  return (
    <Container>
      <PageHero
        page="containers"
        index="ENTRY 003"
        title={<>Con&shy;<Hl>tain</Hl>&shy;ers</>}
        lede="Blocks that hold content: entry cards, datasheets, panels, stats, terminals and code. Any of them can be paper, accent or inverse."
        toc={[["card", "A / Card"], ["spec", "B / Spec card"], ["panel", "C / Panel"], ["stat", "D / Stat"],
          ["terminal", "E / Terminal & code"], ["barcode", "F / Barcode"], ["example", "G / Example"]]}
      />

      <DocBlock id="card" num="A / Card" title="Card"
        intro={<>Entry cards like the amochi.dev index. With <code>href</code> the whole card is one link that lifts on hover. <code>target="_blank"</code> switches the corner glyph to ↗. <code>tone</code> sets paper, accent or inverse.</>}>
        <Demo name="containers/Cards" layout="grid" />
        <Demo name="containers/CardLarge" label="size lg" layout="block" />
        <Demo name="containers/RuleGridStrong" label='AutoGrid ruled="strong"' layout="block" />
        <ApiTable rows={[
          { prop: "index", type: "ReactNode", note: "Mono label above the title." },
          { prop: "title / titleAs", type: 'ReactNode / "h2" | "h3" | "h4" | "p"', note: "The title. Renders as h3 by default." },
          { prop: "text", type: "ReactNode", note: "Short description." },
          { prop: "media / ratio", type: 'ReactNode / string', note: 'Image, video or pattern on top. The ratio defaults to "16 / 10".' },
          { prop: "footer", type: "ReactNode", note: "Bottom bar for a meta line, tags or a date." },
          { prop: "corner", type: "boolean | ReactNode", note: "Square glyph in the top-right corner." },
          { prop: "tone", type: '"paper" | "accent" | "inverse"', note: "Accent remaps every token inside, so nested text, tags and buttons adapt." },
          { prop: "href", type: "string", note: "Renders an <a>, and the card lifts on hover." },
          { prop: "strong / size", type: "boolean / \"md\" | \"lg\"", note: "strong: 2px ink border. lg: a call-to-action card with a bigger title and the corner glyph on the right." },
        ]} />
      </DocBlock>

      <DocBlock id="spec" num="B / Spec card" title="Spec card"
        intro={<>The datasheet block from the TRS-933 poster: a giant code, a name, prompt-style specs and a barcode footer. It's accent by default. <code>edge</code> adds the checker strip. <code>barcodeCaption</code> changes the text under the barcode, or splits it across both ends.</>}>
        <Demo name="containers/SpecCards" layout="grid" />
      </DocBlock>

      <DocBlock id="panel" num="C / Panel" title="Panel"
        intro={<>A box with a mono header bar. The header can be paper (default), <code>accent</code>, <code>ink</code> or <code>plain</code>. <code>flush</code> drops the body padding, for tables and stat rows.</>}>
        <Demo name="containers/Panels" layout="grid" />
      </DocBlock>

      <DocBlock id="stat" num="D / Stat" title="Stat"
        intro={<>A big tabular number with a mono caption. A trend colors the delta, and screen readers hear "Up" or "Down", not the arrow. Put several stats in <code>&lt;AutoGrid ruled&gt;</code>.</>}>
        <Demo name="containers/Stats" layout="block" />
        <Demo name="containers/StatRow" label="Loading, without moving anything" layout="block" />
        <Demo name="containers/StatExtras" label="Links, notes and the previous period" layout="block" />
        <ApiTable rows={[
          { prop: "value / unit / label", type: "ReactNode", note: "A long value wraps inside the tile." },
          { prop: "delta / trend", type: 'ReactNode / "up" | "down" | "flat"', note: "Change text, with an arrow and a color." },
          { prop: "note", type: "ReactNode", note: "A plain line under the number." },
          { prop: "compare", type: "{ value, label, currentLabel? }", note: "The previous period, smaller, beside the current one." },
          { prop: "spark / sparkLabel", type: "(number | null)[] / string", note: "A small trend line, and its text for screen readers." },
          { prop: "sparkNames / sparkFormat", type: "string[] / (n) => string", note: "One name per point makes the line readable by pointer and keyboard." },
          { prop: "loading", type: "boolean", note: "Placeholders as tall as the text. delta, note and spark keep their line if you pass the prop, even as undefined; null means there is none." },
          { prop: "href", type: "string", note: "The whole tile is a link and lifts, like Card." },
          { prop: "size", type: '"sm" | "md" | "lg"', note: "All three get smaller in compact density." },
          { prop: "AutoGrid cols", type: "number | { base, md, lg }", note: "A fixed number of columns: up to 760px, up to 1100px, and above. Without it, as many as fit min." },
          { prop: "AutoGrid stagger", type: "boolean", note: "Children fade in one after another, once, when the grid first appears." },
        ]} />
      </DocBlock>

      <DocBlock id="terminal" num="E / Terminal & code" title="Terminal"
        intro={<>The terminal is always dark. Lines starting with <code>$ </code> get the accent prompt, <code># </code> lines are comments, and objects can mark a line <code>ok</code> or <code>fault</code>. <code>CodeBlock</code> is for code people copy. It has no syntax highlighting, which keeps the library at zero dependencies.</>}>
        <Demo name="containers/TerminalDemo" layout="block" />
        <Demo name="containers/TerminalSpans" label="TerminalComment and TerminalGlyph" layout="block" />
        <Demo name="containers/Code" layout="block" />
      </DocBlock>

      <DocBlock id="barcode" num="F / Barcode" title="Barcode"
        intro="Bars generated from a string: the same value always draws the same bars. It's decorative and can't be scanned. The caption can be the value, two parts, or nothing.">
        <Demo name="containers/Barcodes" />
      </DocBlock>

      <DocBlock id="example" num="G / Example" title="Server view"
        intro="A Rem-style dashboard built only from library parts: stats in a flush panel, a terminal transcript and an accent panel.">
        <Demo name="containers/Dashboard" layout="block" surface="paper-2" />
      </DocBlock>
    </Container>
  );
}
