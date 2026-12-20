import type { ComponentGroup } from "./types";

export const display: ComponentGroup = {
  title: "Display",
  components: [
    {
      slug: "accordion",
      name: "Accordion",
      lede: "A list of headings that each open a part of the content.",
      example: { demo: "display/AccordionDemo", layout: "block" },
      usage: `import { Accordion } from "amo-ui";

<Accordion
  type="single"
  items={[
    { id: "xp", title: "How is XP counted?", content: <p>One message a minute.</p> },
    { id: "reset", title: "Can I reset a member?", content: <p>Yes, from their page.</p> },
  ]}
/>`,
      parts: `Accordion
  items
    title, meta
    content`,
      notes: ["Made of `<details>`, so it works without JavaScript, and searching in the page opens the right item.", "`type=\"single\"` closes the others. Links to `#id` open an item."],
      api: ["Accordion", "AccordionItem"],
    },
    {
      slug: "collapsible",
      name: "Collapsible",
      lede: "One part that shows more when you ask for it.",
      example: { demo: "display/CollapsibleDemo", layout: "block" },
      usage: `import { Collapsible } from "amo-ui";

<Collapsible summary="Advanced settings">…</Collapsible>`,
      parts: `Collapsible
  summary
  children`,
      api: ["Collapsible"],
    },
    {
      slug: "card",
      name: "Card",
      lede: "An entry with a title, text and an optional picture. With an `href` the whole card is one link.",
      example: { demo: "containers/Cards", layout: "grid" },
      usage: `import { Card } from "amo-ui";

<Card href="/rem" index="ENTRY 001" title="Rem" text="Discord stats and digests." corner />`,
      parts: `Card
  media
  index
  title
  text
  children
  footer — Meta, Tag`,
      variations: [{ title: "Large", demo: "containers/CardLarge", layout: "block", note: "`size=\"lg\"` is a call to action." }],
      notes: ["Put several in an [AutoGrid](#/components/auto-grid).", "`tone=\"accent\"` and `\"inverse\"` remap the tokens inside, so tags and buttons adapt."],
      api: ["Card"],
    },
    {
      slug: "spec-card",
      name: "SpecCard",
      lede: "A data sheet: a giant code, a name, specs and a barcode.",
      example: { demo: "containers/SpecCards", layout: "grid" },
      usage: `import { SpecCard } from "amo-ui";

<SpecCard code="TRS-933" name="The Typhoon" specs={{ "Mode:": "Standalone", "Uplink:": "Severed" }} barcode="TRS-933" />`,
      parts: `SpecCard
  code
  name
  specs
  children
  barcode
  footer`,
      api: ["SpecCard"],
    },
    {
      slug: "panel",
      name: "Panel",
      lede: "A box with a header bar, for the parts of a dashboard.",
      example: { demo: "containers/Panels", layout: "grid" },
      usage: `import { Panel } from "amo-ui";

<Panel title="Voice" meta="3 live">…</Panel>`,
      parts: `Panel
  title, meta
  children
  footer`,
      variations: [
        { title: "A server view", demo: "containers/Dashboard", layout: "block", surface: "paper-2" },
        { title: "Corner brackets", demo: "marks/Brackets", layout: "block", note: "`frame=\"brackets\"` works on Panel, Card, Stat, Empty and Table. A skin turns them on everywhere with `--amo-bracket-size`." },
      ],
      notes: ["`flush` drops the padding, for tables and rows of stats."],
      api: ["Panel"],
    },
    {
      slug: "stat",
      name: "Stat",
      lede: "One big number with a caption, and how it changed.",
      example: { demo: "containers/Stats", layout: "block" },
      usage: `import { AutoGrid, Stat } from "amo-ui";

<AutoGrid ruled min={180}>
  <Stat label="Messages" value="48,210" delta="+12% this week" trend="up" />
  <Stat label="Members" value="1,284" />
</AutoGrid>`,
      parts: `AutoGrid — ruled
  Stat
    label
    value, unit
    delta
    note
    compare
    spark`,
      variations: [
        { title: "Loading", demo: "containers/StatRow", layout: "block", note: "The placeholders are as tall as the text, so nothing moves." },
        { title: "Links, notes and the previous period", demo: "containers/StatExtras", layout: "block" },
        { title: "With a trend line", demo: "charts/SparkDemo", layout: "block" },
      ],
      notes: ["Screen readers hear \"Up\" or \"Down\", not the arrow."],
      api: ["Stat"],
    },
    {
      slug: "item",
      name: "Item",
      lede: "The row lists are made of: a picture, a title, a value and actions.",
      example: { demo: "display/ItemDemo", layout: "block" },
      usage: `import { Avatar, Item, ItemGroup } from "amo-ui";

<ItemGroup>
  <Item media={<Avatar name="Marisa" decorative />} title="Marisa" description="Level 14" meta="#3" href="/members/42" />
</ItemGroup>`,
      parts: `ItemGroup
  Item
    media — Avatar or an icon
    title, description
    meta
    actions — still work when the row is a link`,
      api: ["Item", "ItemGroup"],
    },
    {
      slug: "avatar",
      name: "Avatar",
      lede: "A person's picture, or their initials on a color of their own.",
      example: { demo: "display/AvatarDemo" },
      usage: `import { Avatar, AvatarGroup } from "amo-ui";

<Avatar name="Marisa Kirisame" src="/marisa.png" status="ok" />

<AvatarGroup max={3} label="In voice">
  {members.map((m) => <Avatar key={m.id} name={m.name} size="sm" />)}
</AvatarGroup>`,
      parts: `AvatarGroup — optional, overlaps them
  Avatar
  Avatar`,
      notes: ["Set `decorative` when the name is printed next to it.", "The status is only a color: say it in text too."],
      api: ["Avatar", "AvatarGroup"],
    },
    {
      slug: "badge",
      name: "Badge",
      lede: "A solid block for a count or one word.",
      example: { demo: "display/BadgeDemo" },
      usage: `import { Badge } from "amo-ui";

<Badge count={12} />
<Badge tone="ok">LIVE</Badge>`,
      parts: `Badge
  count, or one word`,
      notes: ["For categories and versions, use [Tag](#/components/tag)."],
      api: ["Badge"],
    },
    {
      slug: "tag",
      name: "Tag",
      lede: "A bordered label for categories, versions and states.",
      example: { demo: "primitives/Tags" },
      usage: `import { Tag } from "amo-ui";

<Tag>Beta</Tag>
<Tag tone="ok" dot>Stable</Tag>`,
      parts: `Tag
  text`,
      api: ["Tag"],
    },
    {
      slug: "chip",
      name: "Chip",
      lede: "A label with an optional icon, value and remove button: a filter that is on, a picked item, \"+1 Reputation\".",
      example: { demo: "primitives/Chips" },
      usage: `import { Chip } from "amo-ui";

<Chip icon="⚑" value="+1" valueTone="ok">Reputation</Chip>
<Chip onRemove={() => drop("design")}>Design</Chip>`,
      parts: `Chip
  icon — optional, decorative
  value — optional, in \`valueTone\`
  text
  remove button — with \`onRemove\``,
      variations: [
        { title: "Filters you can take off", demo: "primitives/ChipFilters", note: "Each chip removes itself. Focus moves on to the next one, so the keyboard doesn't fall back to the top of the page." },
      ],
      notes: [
        "The remove button is named \"Remove\" and the text. Give `removeLabel` when the children aren't plain text.",
        "`valueTone` is only a color: \"+1\" and \"−3\" have to say it with their sign too.",
        "Chips are not buttons. To turn options on and off, use [ToggleGroup](#/components/toggle-group) with `variant=\"pills\"`.",
        "For uppercase categories, versions and states, use [Tag](#/components/tag).",
      ],
      api: ["Chip"],
    },
    {
      slug: "status",
      name: "Status",
      lede: "A small square light with a word beside it.",
      example: { demo: "primitives/StatusDots" },
      usage: `import { Status } from "amo-ui";

<Status tone="ok">Online</Status>`,
      parts: `Status
  Dot — brought along, also works alone
  text`,
      notes: ["Always write the state out, so it never depends on the color alone."],
      api: ["Status", "Dot"],
    },
    {
      slug: "meta",
      name: "Meta",
      lede: "A quiet line of facts, separated by dots, slashes or rules.",
      example: { demo: "primitives/MetaDemo" },
      usage: `import { Meta } from "amo-ui";

<Meta items={["Discord bot", "TypeScript", "PostgreSQL"]} />`,
      parts: `Meta
  items`,
      api: ["Meta"],
    },
    {
      slug: "key-value",
      name: "KeyValue",
      lede: "Names and values, for specs in a corner or on a card.",
      example: { demo: "primitives/KeyValueDemo", layout: "grid" },
      usage: `import { KeyValue } from "amo-ui";

<KeyValue items={{ Kernel: "ARC-10.8842", Arch: "x64" }} />`,
      parts: `KeyValue
  items — an object, or a list of pairs`,
      api: ["KeyValue"],
    },
    {
      slug: "steps",
      name: "Steps",
      lede: "Numbered instructions with a rule under each step.",
      example: { demo: "primitives/StepsDemo", layout: "block" },
      usage: `import { Steps } from "amo-ui";

<Steps items={["Open the page.", "Press Add.", <>Press <code>F</code> on a video.</>]} />`,
      parts: `Steps
  items`,
      notes: ["`start` continues the count of another list."],
      api: ["Steps"],
    },
    {
      slug: "carousel",
      name: "Carousel",
      lede: "Slides in a row that scroll by touch, trackpad, buttons or arrow keys.",
      example: { demo: "display/CarouselDemo", layout: "block" },
      usage: `import { Carousel } from "amo-ui";

<Carousel label="Screenshots">
  <img src="/1.png" alt="Overview" />
  <img src="/2.png" alt="Members" />
</Carousel>`,
      parts: `Carousel
  each child is a slide`,
      variations: [{ title: "Several at once", demo: "display/CarouselCardsDemo", layout: "block", note: "Set `slideWidth`. The counter then counts stops, not slides." }],
      notes: ["`autoplay` adds a pause button. It waits while hovered or focused, and is off with reduced motion."],
      api: ["Carousel"],
    },
    {
      slug: "terminal",
      name: "Terminal",
      lede: "A command and its output, always dark.",
      example: { demo: "containers/TerminalDemo", layout: "block" },
      usage: `import { Terminal } from "amo-ui";

<Terminal title="deploy" lines={["$ npm run build", "# takes a minute", { type: "ok", text: "✓ built" }]} />`,
      parts: `Terminal
  title
  lines
    TerminalComment, TerminalGlyph — inside a line`,
      variations: [{ title: "Comments and glyphs in a line", demo: "containers/TerminalSpans", layout: "block" }],
      notes: ["Lines that start with `$ ` get the prompt, and lines that start with `# ` are comments."],
      api: ["Terminal", "TerminalComment", "TerminalGlyph"],
    },
    {
      slug: "code-block",
      name: "CodeBlock",
      lede: "Code that people copy, with a button for it.",
      example: { demo: "containers/Code", layout: "block" },
      usage: `import { CodeBlock } from "amo-ui";

<CodeBlock label="app.tsx" code={source} numbered />`,
      parts: `CodeBlock
  label`,
      notes: ["It has no syntax colors, which keeps the library free of dependencies."],
      api: ["CodeBlock"],
    },
  ],
};

export const data: ComponentGroup = {
  title: "Data",
  components: [
    {
      slug: "table",
      name: "Table",
      lede: "Rows of data with typed columns that sort.",
      example: { demo: "data/TableDemo", layout: "block" },
      usage: `import { Table } from "amo-ui";

<Table
  caption="Members"
  rows={members}
  rowKey={(m) => m.id}
  columns={[
    { key: "name", header: "Name", rowHeader: true, sortable: true },
    { key: "messages", header: "Messages", numeric: true, sortable: true },
  ]}
/>`,
      parts: `Table
  columns
    header
    render — your own cell
  rows`,
      variations: [{ title: "Dense, striped and selected", demo: "data/TableVariants", layout: "block" }],
      notes: [
        "A header sorts up, then down, then not at all. `sortValue` sorts by something other than what is shown.",
        "On narrow screens it scrolls sideways in its own frame. `pin` keeps a column in view.",
        "For search, filters and pages, use [DataTable](#/components/data-table).",
      ],
      api: ["Table", "TableColumn"],
    },
    {
      slug: "data-table",
      name: "DataTable",
      lede: "A Table with the dashboard around it: search, filters, columns to hide, selection, pages and CSV export.",
      example: { demo: "data/DataTableDemo", layout: "block" },
      usage: `import { DataTable } from "amo-ui";

<DataTable
  label="Members"
  rows={members}
  rowKey={(m) => m.id}
  columns={columns}
  filters={[{ key: "role", label: "Role", options: ["Admin", "Mod"].map((r) => ({ value: r, label: r })) }]}
  selectable
  exportName="members"
/>`,
      parts: `DataTable
  search, filters, columns menu, export
  bulkActions — while rows are selected
  Table
  pages`,
      variations: [{ title: "From a server, with cards on phones", demo: "data/ServerTableDemo", layout: "block", note: "With `manual` it reports what the user wants, and shows the page of rows you give it." }],
      notes: [
        "`readTableParams()` and `writeTableParams()` keep sorting, page and search in the URL, with any router.",
        "`cards` turns rows into cards where the table has less than 640px.",
        "`storageKey` remembers the hidden columns. Cells that look like formulas are made safe in the CSV.",
      ],
      api: ["DataTable", "DataTableColumn", "DataTableFilter", "DataTableSelection", "readTableParams", "writeTableParams", "toCSV"],
    },
    {
      slug: "index-list",
      name: "IndexList",
      lede: "One big row per entry, like a portfolio or a catalogue.",
      example: { demo: "data/IndexDemo", layout: "block" },
      usage: `import { IndexList, IndexRow } from "amo-ui";

<IndexList>
  <IndexRow no="001" title="Rem" text="A Discord bot." meta="TYPESCRIPT" href="/rem" accent="#7d97ff" />
</IndexList>`,
      parts: `IndexList
  IndexRow
    no, label
    title, text, meta
    media`,
      notes: ["With `href` the whole row is a link that fills with its accent on hover.", "The columns follow the width of the list. `media` shows from 1100px up."],
      api: ["IndexList", "IndexRow"],
    },
    {
      slug: "arc-gauge",
      name: "ArcGauge",
      lede: "A value on an arc or a ring, between a smallest and a largest.",
      example: { demo: "data/Gauges" },
      usage: `import { ArcGauge } from "amo-ui";

<ArcGauge label="Core load" value={64} format={(v) => v + "%"} />`,
      parts: `ArcGauge
  value
  label`,
      variations: [{ title: "In a table row", demo: "data/LevelRings", layout: "block", note: "Under 72px only the arc and its number are left. The label is still read out." }],
      api: ["ArcGauge"],
    },
  ],
};

export const charts: ComponentGroup = {
  title: "Charts",
  components: [
    {
      slug: "line-chart",
      name: "LineChart",
      lede: "A trend over time, with one line or several.",
      example: { demo: "charts/LineDemo", layout: "block" },
      usage: `import { LineChart } from "amo-ui";

<LineChart
  label="Messages per day"
  data={[{ day: "Dec 1", messages: 1180 }, { day: "Dec 2", messages: 1240 }]}
  x="day"
  series={[{ key: "messages", label: "Messages" }]}
  area
/>`,
      parts: `Card — or Panel
  LineChart
    series
    referenceLines
    summary`,
      variations: [
        { title: "Several lines", demo: "charts/MultiLineDemo", layout: "block" },
        { title: "Durations and an average", demo: "charts/DurationDemo", layout: "block", note: "`durationTicks` steps the way people count time, in whole days of 1, 2 or 5 × 10ⁿ past a week. `average` draws the mean of the visible points; as `{ key, label, color }` it picks the series, names the line and colors it." },
        { title: "Two periods", demo: "charts/PeriodDemo", layout: "block", note: "`alignPeriods()` puts two ranges on one axis, first day above first day. Name the earlier date with `x` on the series, and the tooltip shows both." },
        { title: "Lines to turn on and off", demo: "charts/ToggleDemo", layout: "block", note: "`toggleable` makes the legend buttons. A line keeps its color when others are hidden." },
        { title: "Smooth, with a gradient", demo: "charts/SmoothDemo", layout: "block", note: "`curve=\"smooth\"` rounds the corners, and `area=\"gradient\"` fades the fill toward zero. The line passes through every value and never goes past one, so a day with nothing stays at zero." },
      ],
      notes: [
        "Focus the chart and use the arrow keys for the same readout as the pointer.",
        "`xFormat` writes the ticks, `xTitle` the long form of the same x (\"Monday, 1 December\") for the tooltip, the readout and the table. `tooltipRows` adds rows of your own under the series, such as a total. Each is also a column of the table. A row without a `label` is a phrase on its own (\"3 sessions\"), with no mark.",
        "A series can write its values its own way with `format`, so leaves stored as negative numbers read \"12 left\" while the axis stays signed. It can also have its own `area`: `false` leaves a dashed comparison line unfilled.",
        "With `toggleable`, a series with `of` set to another series' key has no button of its own and turns on and off with that one.",
        "`integer` keeps the ticks of a count on whole numbers. A reference line can take a chart `color`; its label stays in ink.",
        "There is always a data table for screen readers. `showTable` adds a button for everyone. `table={false}` leaves it out, for a page that renders its own accessible table next to the chart: the text alternative is then yours.",
        "Colors are slots from 1 to 8, in an order checked for color blindness. [Foundations](#/foundations/color) has the rules. They are tokens a skin may set.",
      ],
      api: ["LineChart", "ChartSeries", "ReferenceLine", "alignPeriods", "durationTicks", "formatDuration", "niceTicks"],
    },
    {
      slug: "bar-chart",
      name: "BarChart",
      lede: "Columns to compare amounts, side by side or stacked.",
      example: { demo: "charts/BarDemo", layout: "block" },
      usage: `import { BarChart } from "amo-ui";

<BarChart label="Messages per week" data={weeks} x="week" series={[{ key: "text", label: "Text" }]} valueLabels />`,
      parts: `Card — or Panel
  BarChart
    series`,
      variations: [{ title: "Stacked", demo: "charts/StackedDemo", layout: "block" }],
      notes: [
        "`highlight` puts the accent on the columns that matter and makes the rest neutral.",
        "`xTitle`, `tooltipRows`, `integer`, `table` and a series' own `format` work as in a [LineChart](#/components/line-chart).",
      ],
      api: ["BarChart", "ChartSeries"],
    },
    {
      slug: "combo-chart",
      name: "ComboChart",
      lede: "Lines and columns on two scales, such as a total in thousands above the few that join each day.",
      example: { demo: "charts/ComboDemo", layout: "block" },
      usage: `import { ComboChart } from "amo-ui";

<ComboChart
  label="Members"
  data={days}
  x="day"
  axes={{ start: { label: "Members" }, end: { label: "Joins" } }}
  series={[
    { key: "total", label: "Members", type: "line" },
    { key: "joins", label: "Joins", axis: "end" },
  ]}
/>`,
      parts: `Card — or Panel
  ComboChart
    axes — start, and end for a second scale, each with a label (one scale can do without)
    series`,
      variations: [
        { title: "One scale", demo: "charts/OneScaleDemo", layout: "block", note: "Leave out `axes.end` and columns and lines share the start scale. Its `label` is optional then. Here the leaves are stored below zero but read \"6 left\", the ticks stay whole numbers, and the tooltip adds the member total." },
      ],
      notes: [
        "Two scales invite readers to compare heights that have nothing in common. Use them only for numbers that belong together.",
        "Lines take `area` and `curve` as in a [LineChart](#/components/line-chart), and so do `xTitle`, `tooltipRows`, `table` and a series' `format` and `of`. Each axis takes `integer`.",
      ],
      api: ["ComboChart", "ComboSeries", "ChartAxis"],
    },
    {
      slug: "histogram",
      name: "Histogram",
      lede: "Touching columns for a distribution, like activity by hour.",
      example: { demo: "charts/HistogramDemo", layout: "block" },
      usage: `import { Histogram } from "amo-ui";

<Histogram label="Messages by hour" bins={[{ label: "00", value: 12 }, { label: "01", value: 4 }]} />`,
      parts: `Card — or Panel
  Histogram
    bins`,
      notes: ["`integer`, `xTitle` (\"14:00 UTC\" for a bin named \"14\"), `tooltipRows` and `table` work as in a [BarChart](#/components/bar-chart)."],
      api: ["Histogram"],
    },
    {
      slug: "bar-list",
      name: "BarList",
      lede: "Ranked rows with a name, a bar and a value.",
      example: { demo: "charts/BarListDemo", layout: "block" },
      usage: `import { BarList } from "amo-ui";

<BarList items={[{ label: "#general", value: 4820 }, { label: "#memes", value: 3110 }]} highlight={0} />`,
      parts: `Card — or Panel
  BarList
    items`,
      api: ["BarList", "BarListItem"],
    },
    {
      slug: "sparkline",
      name: "Sparkline",
      lede: "A trend the size of a word, without axes.",
      example: { demo: "charts/SparklineDemo" },
      usage: `import { Sparkline } from "amo-ui";

<Sparkline values={[4, 6, 5, 9, 12]} label="Joins, rising" />`,
      parts: `Sparkline — in text, a table cell or a Stat`,
      notes: ["With `names`, one per value, hovering and the arrow keys read the points. That adds a tab stop, so leave it out in long tables.", "[Stat](#/components/stat) takes one through `spark`."],
      api: ["Sparkline"],
    },
    {
      slug: "donut-chart",
      name: "DonutChart",
      lede: "Shares of one whole, as a ring with a legend.",
      example: { demo: "charts/DonutDemo", layout: "block" },
      usage: `import { DonutChart } from "amo-ui";

<DonutChart label="Share of messages" parts={[{ label: "#general", value: 4820 }, { label: "#memes", value: 3110 }]} />`,
      parts: `Card — or Panel
  DonutChart
    parts
    center — the total, unless you pass something`,
      notes: ["Past `maxParts` the smallest parts become \"Other\"."],
      api: ["DonutChart", "ChartPart"],
    },
    {
      slug: "segmented-bar",
      name: "SegmentedBar",
      lede: "Shares of one whole, in a line.",
      example: { demo: "charts/PartsDemo", layout: "block" },
      usage: `import { SegmentedBar } from "amo-ui";

<SegmentedBar label="Activity" size="tall" parts={[{ label: "Text", value: 17420 }, { label: "Voice", value: 8960 }]} />`,
      parts: `Card — or Panel
  SegmentedBar
    parts
    rest`,
      variations: [{ title: "Ranked parts", demo: "charts/RankedDemo", layout: "block", note: "`ramp=\"accent\"` steps down one hue, and `rest` adds what is left of the whole." }],
      api: ["SegmentedBar", "ChartPart"],
    },
    {
      slug: "heatmap",
      name: "Heatmap",
      lede: "Counts by row and column, such as weekday and hour, in five steps of one color.",
      example: { demo: "charts/HeatmapDemo", layout: "block" },
      usage: `import { Heatmap } from "amo-ui";

<Heatmap label="Messages" rows={["Mon", "Tue"]} columns={["Morning", "Evening"]} values={[[4, 18], [6, 22]]} />`,
      parts: `Card — or Panel
  Heatmap
    rows, columns
    values`,
      variations: [{ title: "In the accent, with totals", demo: "charts/HeatmapAccentDemo", layout: "block" }],
      notes: ["The arrow keys move through the cells."],
      api: ["Heatmap"],
    },
    {
      slug: "chart-legend",
      name: "ChartLegend",
      lede: "Names and colors, for a chart of your own. The charts above bring theirs.",
      example: { demo: "charts/LegendDemo" },
      usage: `import { ChartLegend } from "amo-ui";

<ChartLegend items={[{ label: "Text", color: "var(--amo-chart-1)" }, { label: "Voice", color: "var(--amo-chart-2)" }]} />`,
      parts: `ChartLegend
  items`,
      api: ["ChartLegend", "ChartLegendItem"],
    },
  ],
};

export const conversation: ComponentGroup = {
  title: "Conversation",
  components: [
    {
      slug: "message",
      name: "Message",
      lede: "One turn of a chat: the user at the end, others at the start, the system in the middle.",
      example: { demo: "conversation/MessagesDemo", layout: "block" },
      usage: `import { Avatar, Message } from "amo-ui";

<Message from="assistant" name="Rem" time="18:02" avatar={<Avatar name="Rem" decorative />}>Movie night is on Friday.</Message>
<Message from="user">Count me in.</Message>`,
      parts: `MessageScroller
  Message
    avatar, name, time
    Bubble — brought along
      text, MessageText or Attachment
    actions, error`,
      variations: [{ title: "Bubble", demo: "conversation/BubbleDemo", note: "The box alone, in its five tones." }],
      notes: ["`continued` drops the avatar, name and time when the same person writes again."],
      api: ["Message", "Bubble"],
    },
    {
      slug: "message-text",
      name: "MessageText",
      lede: "The answer of a language model: paragraphs, lists, bold, code and links from a string.",
      example: { demo: "conversation/TextDemo", layout: "block" },
      usage: `import { Message, MessageText } from "amo-ui";

<Message from="assistant"><MessageText>{answer}</MessageText></Message>`,
      parts: `Message
  MessageText — a string`,
      notes: ["It never renders HTML, so an answer can't add markup to your page. Half-arrived text is fine.", "Tables, images and nested lists are not supported."],
      api: ["MessageText"],
    },
    {
      slug: "message-scroller",
      name: "MessageScroller",
      lede: "The scrolling part of a chat. It stays at the end while an answer arrives, unless the reader scrolled up.",
      example: { demo: "conversation/AskDemo", layout: "block" },
      usage: `import { Message, MessageScroller } from "amo-ui";

<MessageScroller label="Conversation with Rem" busy={streaming} followKey={sent} maxHeight={420}>
  {messages.map((m) => <Message key={m.id} from={m.from}>{m.text}</Message>)}
</MessageScroller>`,
      parts: `MessageScroller
  Message
  Message
    Trace
    MessageText
Composer`,
      variations: [{ title: "In a sheet", demo: "conversation/SheetChatDemo", note: "It fills a Sheet that has the Composer as its footer." }],
      notes: ["While `busy`, screen readers wait for the whole answer.", "Change `followKey` when the user sends something, to go back to the end."],
      api: ["MessageScroller"],
    },
    {
      slug: "composer",
      name: "Composer",
      lede: "The input of a chat. It grows with its text, sends on Enter and takes files.",
      example: { demo: "conversation/ComposerDemo", layout: "block" },
      usage: `import { Composer } from "amo-ui";

<Composer label="Message" placeholder="Ask something…" onSend={send} busy={streaming} onStop={stop} />`,
      parts: `Composer
  attachments — AttachmentList
  the input
  actions, hint`,
      notes: [
        "Shift+Enter breaks the line. On touch keyboards Enter does, and the button sends.",
        "Return false from `onSend` to keep the text.",
        "`accept` only filters the file picker. Check pasted and dropped files yourself.",
      ],
      api: ["Composer"],
    },
    {
      slug: "attachment",
      name: "Attachment",
      lede: "A file in a message or in the Composer, with its progress or error.",
      example: { demo: "conversation/AttachmentDemo" },
      usage: `import { Attachment, AttachmentList } from "amo-ui";

<AttachmentList>
  <Attachment name="report.pdf" size={482300} href="/files/report.pdf" />
  <Attachment name="video.mp4" progress={64} onRemove={cancel} />
</AttachmentList>`,
      parts: `AttachmentList
  Attachment
  Attachment`,
      api: ["Attachment", "AttachmentList", "formatBytes"],
    },
    {
      slug: "suggestions",
      name: "Suggestions",
      lede: "Questions to start a chat with.",
      example: { demo: "conversation/SuggestionsDemo", layout: "block" },
      usage: `import { Suggestions } from "amo-ui";

<Suggestions items={["Who was most active?", "Summarise #general"]} onPick={send} />`,
      parts: `Suggestions
  items`,
      api: ["Suggestions"],
    },
    {
      slug: "trace",
      name: "Trace",
      lede: "What an assistant looked at before it answered, folded to one line.",
      example: { demo: "conversation/TraceDemo", layout: "block" },
      usage: `import { Trace } from "amo-ui";

<Trace
  summary="Looked at 2 pages"
  steps={[{ label: "Server overview" }, { label: "Top members", status: "running" }]}
/>`,
      parts: `Message
  Trace
    steps
  MessageText`,
      notes: ["While a step runs, the line shows that step."],
      api: ["Trace", "TraceStep"],
    },
    {
      slug: "questionnaire",
      name: "Questionnaire",
      lede: "Asks the user a few things, one at a time, and folds into a summary.",
      example: { demo: "conversation/QuestionnaireDemo", layout: "block" },
      usage: `import { Questionnaire } from "amo-ui";

<Questionnaire
  label="About your server"
  questions={[
    { id: "goal", title: "What is it for?", options: [{ value: "fun", label: "Fun" }, { value: "work", label: "Work" }], allowOther: true },
    { id: "notes", title: "Anything else?", type: "text", optional: true },
  ]}
  onSubmit={(answers) => send(answers)}
/>`,
      parts: `Questionnaire
  questions
    options`,
      notes: ["Skipped questions are left out of the answers."],
      api: ["Questionnaire", "Question", "QuestionOption"],
    },
  ],
};

export const decoration: ComponentGroup = {
  title: "Decoration",
  components: [
    {
      slug: "patterns",
      name: "Patterns",
      lede: "Checkers, stripes, hatching, dots and grid paper, to fill a block.",
      example: { demo: "decoration/PatternsDemo", layout: "block" },
      usage: `import { Checker, Dots, GridPaper, Hatch, Stripes } from "amo-ui";

<Stripes color="var(--amo-accent)" style={{ height: 28 }} />
<Checker style={{ height: 120 }} />
<Hatch style={{ height: 120 }} />
<Dots size={14} style={{ height: 120 }} />
<GridPaper style={{ height: 120 }} />`,
      parts: `Checker, Stripes, Hatch, Dots or GridPaper — give it a height`,
      variations: [{ title: "Glyphs", demo: "decoration/GlyphsDemo", note: "`QuarterMark` is the mark of the system, `Block` a plain square." }],
      notes: ["They are hidden from screen readers."],
      api: ["Checker", "QuarterMark", "Block"],
    },
    {
      slug: "ground",
      name: "Ground",
      lede: "A faint pattern behind the whole page.",
      example: { demo: "marks/Grounds", layout: "block" },
      usage: `import { Ground } from "amo-ui";

<body>
  <Ground pattern="topo" />
  …
</body>`,
      parts: `the element that paints the page
  Ground — once
  the page`,
      notes: ["`contained` fills the nearest positioned parent instead. Give that parent `isolation: isolate`."],
      api: ["Ground"],
    },
    {
      slug: "topo",
      name: "Topo",
      lede: "Contour lines drawn from a seed. The same seed always draws the same map.",
      example: { demo: "data/Topos", layout: "block" },
      usage: `import { Topo } from "amo-ui";

<div style={{ aspectRatio: "4 / 3" }}><Topo seed="amo" /></div>`,
      parts: `a box with a size
  Topo — fills it`,
      notes: ["`tile` repeats a seamless tile, for large areas."],
      api: ["Topo"],
    },
    {
      slug: "marquee",
      name: "Marquee",
      lede: "A line of text that never stops running.",
      example: { demo: "data/Marquees", layout: "block" },
      usage: `import { Marquee } from "amo-ui";

<Marquee variant="label" separator="/">{["Core stable", "Uplink 4 of 4"]}</Marquee>`,
      parts: `Marquee
  each child is an item`,
      notes: ["It pauses on hover and focus. With reduced motion it stands still and wraps.", "Screen readers hear the items once."],
      api: ["Marquee"],
    },
    {
      slug: "circle-icon",
      name: "CircleIcon",
      lede: "A glyph in a circle.",
      example: { demo: "data/CircleIcons" },
      usage: `import { CircleIcon } from "amo-ui";

<CircleIcon tone="accent" label="Power">⏻</CircleIcon>`,
      parts: `CircleIcon
  a glyph, a letter or an <svg>`,
      notes: ["It is decoration unless it has a `label`. For something to press, use a round [IconButton](#/components/icon-button)."],
      api: ["CircleIcon"],
    },
    {
      slug: "corner-meta",
      name: "CornerMeta",
      lede: "Crop marks and small labels in the four corners of a block, like a print proof.",
      example: { demo: "data/Corners", layout: "block" },
      usage: `import { CornerMeta } from "amo-ui";

<CornerMeta topLeft="SYS.AMO" bottomRight="SHEET 04">…</CornerMeta>`,
      parts: `CornerMeta
  topLeft, topRight, bottomLeft, bottomRight
  children`,
      api: ["CornerMeta"],
    },
    {
      slug: "barcode",
      name: "Barcode",
      lede: "Bars drawn from a text. Decoration only: no scanner can read it.",
      example: { demo: "containers/Barcodes" },
      usage: `import { Barcode } from "amo-ui";

<Barcode value="TRS-933" caption={["TRS-933", "REV. B"]} />`,
      parts: `Barcode
  caption`,
      api: ["Barcode"],
    },
  ],
};
