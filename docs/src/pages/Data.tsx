import { CodeBlock, Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

const URL_STATE = `import { DataTable, readTableParams, writeTableParams } from "amo-ui";

const options = { columns, defaultSort: { key: "messages", direction: "descending" } };

function Members() {
  const [params, setParams] = useSearchParams(); // from your router
  const { sort, page, query } = readTableParams(params, options);
  const put = (state) => setParams((now) => writeTableParams(now, state, options), { replace: true });

  return (
    <DataTable manual columns={columns} defaultSort={options.defaultSort}
      sort={sort} onSortChange={(sort) => put({ sort })}
      page={page} onPageChange={(page) => put({ page })}
      query={query} onQueryChange={(query) => put({ query })} {...rest} />
  );
}`;

export function Data() {
  return (
    <Container>
      <PageHero
        page="data"
        index="ENTRY 012"
        title={<>Read<Hl>out</Hl></>}
        lede="Numbers and ornament: a sortable table, a full data table, gauges, and the poster details that give the system its texture: tickers, topo lines, circled glyphs and print marks."
        toc={[["table", "A / Table"], ["data-table", "B / Data table"], ["gauge", "C / Arc gauge"], ["marquee", "D / Marquee"], ["topo", "E / Topo"], ["circle", "F / Circle icon"], ["corners", "G / Corner meta"], ["index", "H / Index list"]]}
      />

      <DocBlock id="table" num="A / Table" title="Table"
        intro={<>Typed columns. Headers sort on click, cycling ascending, descending, then off, and announce it with <code>aria-sort</code>. Numbers use tabular figures. <code>sortValue</code> sorts by something other than what's shown, and returning null pushes a row to the end.</>}>
        <Demo name="data/TableDemo" layout="block" />
        <Demo name="data/TableVariants" layout="block" />
        <ApiTable rows={[
          { prop: "columns", type: "TableColumn<T, K>[]", note: "key, header, render, sortable / sortValue, align, mono, numeric, width, minWidth, rowHeader." },
          { prop: "rows / rowKey", type: "T[] / (row) => Key", note: "Data, and a stable key for each row." },
          { prop: "sort / defaultSort / onSortChange", type: "{ key, direction } | null", note: "Controlled or uncontrolled sorting." },
          { prop: "dense / striped / ruled / numbered", type: "boolean", note: "Density and rules. numbered adds a 01, 02… column." },
          { prop: "isSelected", type: "(row) => boolean", note: "Marks rows aria-selected, with an accent tint." },
          { prop: "maxHeight", type: "number | string", note: "Scrolls the body. The header stays put." },
          { prop: "column.pin / column.firstSort", type: "boolean | offset / direction", note: "Keep a column in view on sideways scroll, at most 44% of a phone's width; sort counts descending on the first click." },
          { prop: "manualSort", type: "boolean", note: "Rows come sorted already; headers only report the choice." },
        ]} />
      </DocBlock>

      <DocBlock id="data-table" num="B / Data table" title="Data table"
        intro={<><code>Table</code> with the dashboard around it: search, filters, a columns menu that remembers its choice, row selection with bulk actions, paging and CSV export. It works on the rows you pass; with <code>manual</code> it drives a server instead.</>}>
        <Demo name="data/DataTableDemo" layout="block" />
        <Demo name="data/ServerTableDemo" label="manual, cards, pager=&quot;range&quot;" layout="block" />
        <CodeBlock title="Sort, page and search in the URL" code={URL_STATE} />
        <ApiTable rows={[
          { prop: "label / columns / rows / rowKey", type: "string / DataTableColumn[] / T[] / (row) => string", note: "Columns take everything Table's do, plus label, searchValue, csvValue, hideable, defaultHidden." },
          { prop: "filters", type: "{ key, label, options, match? }[]", note: "Checkbox menus. Options in one filter are \"or\"; filters combine with \"and\"." },
          { prop: "selectable / bulkActions", type: "boolean / ({ keys, rows, clear }) => ReactNode", note: "The header box takes the page, then \"Select all\" offers every match. Selection survives paging and filtering." },
          { prop: "defaultPageSize / pageSizes", type: "number / number[]", note: "10, and [10, 25, 50]. pageSize={false} shows everything." },
          { prop: "storageKey / columnMenu", type: "string / boolean", note: "Hidden columns are kept in localStorage under this key." },
          { prop: "exportName / onExport", type: "string / (csv, rows) => void", note: "Exports visible columns of the selected rows, or of every match. Cells that look like formulas are defused. toCSV is exported too." },
          { prop: "manual / total / loading", type: "boolean / number / boolean", note: "rows is one page from the server. Skeletons on the first load, dimmed rows after that. Export covers that page only." },
          { prop: "error / onRetry", type: "Error | string | element / () => void", note: "Shown instead of an empty table, or above the rows already there. Hidden while loading." },
          { prop: "searchDelay", type: "number", note: "Milliseconds without typing before the search applies: 250 with manual, else 0. Enter applies it at once." },
          { prop: "cards", type: "boolean", note: "Where the table has less than 640px, each row becomes a card and the toolbar gets a Sort menu." },
          { prop: "pager", type: '"pages" | "range"', note: "range: only previous and next, beside the count." },
          { prop: "readTableParams / writeTableParams", type: "(search, options) / (search, state, options)", note: "Sort, page and search text from and to URL parameters, for any router. prefix keeps two tables apart. Defaults stay out of the URL, and unknown columns are ignored." },
          { prop: "pinFirst / minWidth / maxHeight", type: "boolean / length / length", note: "For wide tables on small screens." },
          { prop: "query, sort, page, pageSize, filterValues, selected", type: "+ on…Change", note: "Each can be controlled on its own." },
        ]} />
      </DocBlock>

      <DocBlock id="gauge" num="C / Arc gauge" title="Arc gauge"
        intro={<>A radial <code>role="meter"</code>. <code>sweep</code> picks a half arc (180), three-quarters (270) or a full ring (360). Ticks and scale labels are optional, and the value steps rather than glides.</>}>
        <Demo name="data/Gauges" />
        <p>Under 72px only the arc and a larger number are left, so a 28px ring fits a table row. Put the rest in <code>label</code>, which is read out.</p>
        <Demo name="data/LevelRings" layout="block" />
      </DocBlock>

      <DocBlock id="marquee" num="D / Marquee" title="Marquee"
        intro={<>An endless ticker. The copy that makes the loop seamless is <code>aria-hidden</code>, so screen readers hear the items once. It pauses on hover and focus. With reduced motion it stops and wraps.</>}>
        <Demo name="data/Marquees" layout="block" surface="paper" />
      </DocBlock>

      <DocBlock id="topo" num="E / Topo" title="Topo"
        intro={<>Contour lines generated from a <code>seed</code>: the same seed always draws the same map, so it's stable between renders and on the server. It fills its box and takes on the surface color. <code>tile</code> repeats a seamless tile instead, for large areas; <code>Ground</code> uses it.</>}>
        <Demo name="data/Topos" layout="block" />
      </DocBlock>

      <DocBlock id="circle" num="F / Circle icon" title="Circle icon"
        intro={<>A glyph in a circle. It's decorative unless you pass <code>label</code>.</>}>
        <Demo name="data/CircleIcons" />
      </DocBlock>

      <DocBlock id="corners" num="G / Corner meta" title="Corner meta"
        intro="Crop marks and mono labels in the four corners. Wrap a hero, a card or an image with it.">
        <Demo name="data/Corners" layout="block" />
      </DocBlock>

      <DocBlock id="index" num="H / Index list" title="Index list"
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
