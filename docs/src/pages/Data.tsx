import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Data() {
  return (
    <Container>
      <PageHero
        page="data"
        index="ENTRY 006"
        title={<>Read<Hl>out</Hl></>}
        lede="Numbers and ornament: a sortable table, gauges, and the poster details that give the system its texture: tickers, topo lines, circled glyphs and print marks."
        toc={[["table", "A / Table"], ["gauge", "B / Arc gauge"], ["marquee", "C / Marquee"], ["topo", "D / Topo"], ["circle", "E / Circle icon"], ["corners", "F / Corner meta"], ["index", "G / Index list"]]}
      />

      <DocBlock id="table" num="A / Table" title="Table"
        intro={<>Typed columns. Headers sort on click, cycling ascending, descending, then off, and announce it with <code>aria-sort</code>. Numbers use tabular figures. <code>sortValue</code> sorts by something other than what's shown, and returning null pushes a row to the end.</>}>
        <Demo name="data/TableDemo" layout="block" />
        <Demo name="data/TableVariants" layout="block" />
        <ApiTable rows={[
          { prop: "columns", type: "TableColumn<T, K>[]", note: "key, header, render, sortable / sortValue, align, mono, width, rowHeader." },
          { prop: "rows / rowKey", type: "T[] / (row) => Key", note: "Data, and a stable key for each row." },
          { prop: "sort / defaultSort / onSortChange", type: "{ key, direction } | null", note: "Controlled or uncontrolled sorting." },
          { prop: "dense / striped / ruled / numbered", type: "boolean", note: "Density and rules. numbered adds a 01, 02… column." },
          { prop: "isSelected", type: "(row) => boolean", note: "Marks rows aria-selected, with an accent tint." },
          { prop: "maxHeight", type: "number | string", note: "Scrolls the body. The header stays put." },
        ]} />
      </DocBlock>

      <DocBlock id="gauge" num="B / Arc gauge" title="Arc gauge"
        intro={<>A radial <code>role="meter"</code>. <code>sweep</code> picks a half arc (180), three-quarters (270) or a full ring (360). Ticks and scale labels are optional, and the value steps rather than glides.</>}>
        <Demo name="data/Gauges" />
      </DocBlock>

      <DocBlock id="marquee" num="C / Marquee" title="Marquee"
        intro={<>An endless ticker. The copy that makes the loop seamless is <code>aria-hidden</code>, so screen readers hear the items once. It pauses on hover and focus. With reduced motion it stops and wraps.</>}>
        <Demo name="data/Marquees" layout="block" surface="paper" />
      </DocBlock>

      <DocBlock id="topo" num="D / Topo" title="Topo"
        intro={<>Contour lines generated from a <code>seed</code>: the same seed always draws the same map, so it's stable between renders and on the server. It fills its box and takes on the surface color.</>}>
        <Demo name="data/Topos" layout="block" />
      </DocBlock>

      <DocBlock id="circle" num="E / Circle icon" title="Circle icon"
        intro={<>A glyph in a circle. It's decorative unless you pass <code>label</code>.</>}>
        <Demo name="data/CircleIcons" />
      </DocBlock>

      <DocBlock id="corners" num="F / Corner meta" title="Corner meta"
        intro="Crop marks and mono labels in the four corners. Wrap a hero, a card or an image with it.">
        <Demo name="data/Corners" layout="block" />
      </DocBlock>

      <DocBlock id="index" num="G / Index list" title="Index list"
        intro={<>One big row per entry, like a portfolio or a catalogue. With <code>href</code> the whole row is a link that fills with its accent on hover. <code>accent</code> takes any hex and works out readable text on it. The thumbnail drops out below 1180px, and the row stacks on phones.</>}>
        <Demo name="data/IndexDemo" layout="block" />
        <ApiTable rows={[
          { prop: "no / label", type: "ReactNode", note: "Printed as \"ENTRY 001\". label replaces \"ENTRY\"." },
          { prop: "title / text / meta", type: "ReactNode", note: "Giant title, a description, and a mono line under it." },
          { prop: "media", type: "ReactNode", note: "Thumbnail on the right: an image, video or pattern." },
          { prop: "href / target / rel", type: "string", note: "Makes the row a link. http(s) links get rel=\"noopener\" and a ↗." },
          { prop: "accent", type: "string (hex)", note: "Marker and hover colour for this row. Default the page accent." },
          { prop: "arrow", type: "ReactNode | false", note: "Glyph on the right. false hides it." },
        ]} />
      </DocBlock>
    </Container>
  );
}
