import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Charts() {
  return (
    <Container>
      <PageHero
        page="charts"
        index="ENTRY 009"
        title={<>Ch<Hl>arts</Hl></>}
        lede="Plain SVG and HTML, no chart library. Thin marks, hairline grids, square ends. One series is ink; several take a fixed, colour-blind-checked order of eight hues. Every chart has a keyboard path, a tooltip and a data table."
        toc={[["line", "A / Line & area"], ["bar", "B / Bar"], ["histogram", "C / Histogram"], ["bar-list", "D / Bar list"],
          ["sparkline", "E / Sparkline & stat"], ["donut", "F / Donut & segmented bar"], ["heatmap", "G / Heatmap"], ["combo", "H / Two scales"],
          ["periods", "I / Periods & series"], ["rules", "J / Colour rules"]]}
      />

      <DocBlock id="line" num="A / Line & area" title="Line & area"
        intro={<>A trend over ordered x. The crosshair snaps to the nearest point and the tooltip lists every series there; focus the chart and use the arrow keys for the same readout. A lone line prints its last value; two or more get a legend.</>}>
        <Demo name="charts/LineDemo" layout="block" />
        <Demo name="charts/MultiLineDemo" layout="block" />
        <p>Durations read badly on round decimal ticks: 13h 30m, 16h 40m. <code>yTicks</code> takes your own, and <code>durationTicks</code> steps the way people count time. <code>average</code> computes the mean of the visible points. <code>color: "accent"</code> draws the line and its area in the accent.</p>
        <Demo name="charts/DurationDemo" layout="block" />
        <ApiTable rows={[
          { prop: "data / x / series", type: "Row[] / string / { key, label, color? }[]", note: "color: a slot 1–8, \"accent\" or any CSS color. Default: slots in order; a lone series is ink." },
          { prop: "label", type: "string", note: "Required accessible name; also the data table's caption." },
          { prop: "area / endLabel", type: "boolean", note: "10% wash under lines; last value printed at the end (lone line)." },
          { prop: "referenceLines", type: "{ value, label }[]", note: "Dashed target or limit, named on the line and in the data table." },
          { prop: "average", type: "boolean | string", note: "The mean of the first visible series, or of the one with this key. Stacked columns: the mean total." },
          { prop: "yTicks", type: "(max) => number[]", note: "Your own ticks. durationTicks(max, unit) and formatDuration(value, unit, locale?) cover times." },
          { prop: "summary", type: "ReactNode", note: "One line above the plot, read out with it. Also on Heatmap, DonutChart and SegmentedBar." },
          { prop: "height / xFormat / yFormat", type: "number / (v, i) => string / (n) => string", note: "Ticks are round numbers; 10,000 and up go compact (12K)." },
          { prop: "showTable / hideLegend", type: "boolean", note: "The table is always there for screen readers; showTable adds a visible toggle." },
        ]} />
      </DocBlock>

      <DocBlock id="bar" num="B / Bar" title="Bar chart"
        intro={<>Columns from one baseline, never wider than 24px. <code>highlight</code> puts the accent on the columns that matter and turns the rest neutral. Several series sit side by side, or <code>stacked</code> with 2px gaps.</>}>
        <Demo name="charts/BarDemo" layout="block" />
        <Demo name="charts/StackedDemo" layout="block" />
        <ApiTable rows={[
          { prop: "stacked", type: "boolean", note: "Segments separated by a 2px gap, not a border." },
          { prop: "valueLabels", type: "boolean", note: "Value on each cap (lone series): on every column, or on none when one would not fit." },
          { prop: "highlight", type: "(row, i) => boolean", note: "Accent for these columns, neutral for the rest." },
          { prop: "gap", type: '"normal" | "touch"', note: "touch fills each slot, for histograms." },
        ]} />
      </DocBlock>

      <DocBlock id="histogram" num="C / Histogram" title="Histogram"
        intro={<>Touching columns for a distribution, like activity by hour.</>}>
        <Demo name="charts/HistogramDemo" layout="block" />
        <ApiTable rows={[{ prop: "bins / valueLabel", type: "{ label, value }[] / string", note: "Plus every BarChart prop except data, x and series." }]} />
      </DocBlock>

      <DocBlock id="bar-list" num="D / Bar list" title="Bar list"
        intro={<>Ranked rows: name, bar, value. Plain HTML, so it prerenders and every number is text. Labels can be links.</>}>
        <Demo name="charts/BarListDemo" layout="block" />
        <ApiTable rows={[
          { prop: "items", type: "{ label, value, hint?, href?, icon? }[]", note: "hint replaces the printed value." },
          { prop: "highlight / max / valueFormat", type: "number | number[] / number / (n) => string", note: "Accent rows; scale to a total for shares." },
        ]} />
      </DocBlock>

      <DocBlock id="sparkline" num="E / Sparkline & stat" title="Sparkline & stat"
        intro={<>A word-sized trend with no axes. It scales to its box, so it needs no measuring and prerenders. <code>Stat</code> takes one through <code>spark</code>. Give the points <code>names</code>, and hovering, touching or the arrow keys read them.</>}>
        <Demo name="charts/SparkDemo" layout="block" />
        <ApiTable rows={[
          { prop: "values / label", type: "(number | null)[] / string", note: "Nulls are gaps. Without label it is decorative." },
          { prop: "height / area / color / endDot", type: "number / boolean / string / boolean", note: "Width follows the container." },
          { prop: "names / valueFormat", type: "string[] / (n) => string", note: "One name per value makes the points readable. It needs a label and adds a tab stop, so leave it out in long tables and inside links." },
          { prop: "Stat spark / sparkLabel / sparkNames / sparkFormat", type: "number[] / string / string[] / (n) => string", note: "Sparkline under the value. Names have no effect on a Stat with href." },
        ]} />
      </DocBlock>

      <DocBlock id="donut" num="F / Donut & segmented bar" title="Donut & segmented bar"
        intro={<>Shares of one whole. The donut's legend carries every value and share. Past <code>maxParts</code> the smallest parts fold into Other. The segmented bar is the same idea in a line: thin, or tall with shares printed inside. In both, hover or touch a part, or use the arrow keys, to read it; its legend row lights up too. For ranked parts, <code>ramp="accent"</code> steps down one hue, and <code>rest</code> adds what is left of the whole as a neutral part.</>}>
        <Demo name="charts/DonutDemo" layout="block" />
        <Demo name="charts/RankedDemo" layout="block" />
        <ApiTable rows={[
          { prop: "parts", type: "{ label, value, color? }[]", note: "Zero parts draw nothing." },
          { prop: "Donut size / thickness / center / centerLabel", type: "number / number / ReactNode | null / ReactNode", note: "Center defaults to the total." },
          { prop: "maxParts / legend", type: 'number / "side" | "below"', note: "Default 6 parts, legend beside." },
          { prop: "SegmentedBar size / legend", type: '"thin" | "tall" / boolean', note: "Tall prints each share inside when it fits." },
          { prop: "SegmentedBar ramp / rest", type: '"accent" / number | { label, value }', note: "Parts in the order you give them. A number is named Other." },
        ]} />
      </DocBlock>

      <DocBlock id="heatmap" num="G / Heatmap" title="Heatmap"
        intro={<>Rows × columns of counts in five steps of one hue; empty cells stay paper. An HTML grid, so it fits any width and prerenders. Arrow keys move a cursor through the cells.</>}>
        <Demo name="charts/HeatmapDemo" layout="block" />
        <p><code>ramp="accent"</code> mixes the five steps from the nearest accent, and <code>rowTotal</code> adds a column with a sum or a peak.</p>
        <Demo name="charts/HeatmapAccentDemo" layout="block" />
        <ApiTable rows={[
          { prop: "rows / columns / values", type: "string[] / string[] / number[][]", note: "values[row][column]." },
          { prop: "columnLabelEvery / scaleLabels", type: "number / [string, string]", note: "Default: about 12 column names; Less / More." },
          { prop: "ramp", type: '"blue" | "accent"', note: "Default blue. npm run contrast checks the accent steps." },
          { prop: "rowTotal", type: "{ label, value: (values, row) => number }", note: "Also a column of the data table." },
          { prop: "valueFormat / showTable", type: "(n) => string / boolean", note: "" },
        ]} />
      </DocBlock>

      <DocBlock id="combo" num="H / Two scales" title="Two scales"
        intro={<>Lines and columns over the same x when their numbers differ too much for one scale: a total in thousands, and the few that join or leave each day. Both axes need a label, which the data table repeats. Ticks of the second scale fall on the gridlines of the first, and when both have a zero it is on the same line. Two scales invite readers to compare heights that have nothing in common, so use one only for numbers that belong together.</>}>
        <Demo name="charts/ComboDemo" layout="block" />
        <ApiTable rows={[
          { prop: "series", type: '{ key, label, type?, axis?, color? }[]', note: 'type: "bar" (default) or "line". axis: "start" (left, default) or "end" (right).' },
          { prop: "axes", type: "{ start, end }: { label, format?, ticks?, zero? }", note: "label is required. zero: false fits a scale to its lines; columns always start at zero." },
          { prop: "stacked", type: "boolean", note: "Columns of a scale on top of each other, negative ones below zero." },
          { prop: "referenceLines", type: "{ value, label, axis? }[]", note: "Plus the other LineChart props, except yFormat and yTicks." },
        ]} />
      </DocBlock>

      <DocBlock id="periods" num="I / Periods & series" title="Periods & series"
        intro={<><code>alignPeriods()</code> puts two ranges on one axis by position, first day above first day. Name the earlier date with <code>x</code> on the series, and the tooltip, the readout and the table show both dates.</>}>
        <Demo name="charts/PeriodDemo" layout="block" />
        <p>With many series, show the ones that matter and let readers turn on the rest. A series keeps its color when others are hidden.</p>
        <Demo name="charts/ToggleDemo" layout="block" />
        <ApiTable rows={[
          { prop: "alignPeriods", type: "(current, previous) => Row[]", note: "Keys of the earlier period start with previous_." },
          { prop: "series dashed / x", type: "boolean / string", note: "Dashed line; key of the series' own date." },
          { prop: "toggleable", type: "boolean", note: "The legend becomes buttons. Works on LineChart, BarChart and ComboChart." },
          { prop: "visible / defaultVisible / onVisibleChange", type: "string[] / string[] / (keys) => void", note: "Keys of the series that are on." },
          { prop: "storageKey", type: "string", note: "Remembers the choice in localStorage." },
        ]} />
      </DocBlock>

      <DocBlock id="rules" num="J / Colour rules" title="Colour rules"
        intro={<>The eight slots are <code>--amo-chart-1</code> … <code>--amo-chart-8</code>, a fixed order checked for colour-blind separation on both AMO surfaces. Give a series a slot, not a rank, so filtering never repaints the survivors. More than eight series fold into Other or split into small charts. Status colours (<code>ok</code>, <code>fault</code>) are not series colours. In light mode, four slots are under 3:1 on white, which is why every chart has labels, a legend and a data table.</>}>
        <ApiTable rows={[
          { prop: "--amo-chart-1…8", type: "light-dark() colors", note: "Blue, orange, aqua, yellow, magenta, green, violet, red." },
          { prop: "--amo-chart-ink / accent / base / other", type: "colors", note: "Lone series, highlight, the rest when highlighted, the Other slice." },
          { prop: "--amo-heat-1…5", type: "colors", note: "One blue ramp; near-zero recedes toward the surface in both modes." },
        ]} />
      </DocBlock>
    </Container>
  );
}
