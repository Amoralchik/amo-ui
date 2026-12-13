import { CodeBlock, Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Navigation() {
  return (
    <Container>
      <PageHero
        page="navigation"
        index="ENTRY 004"
        title={<>Navi&shy;<Hl>gate</Hl></>}
        lede="Getting around: a site header, tabs, a path trail, page numbers and a keyboard-first command palette. Every link can render through your router."
        toc={[["topbar", "A / Top bar"], ["tabs", "B / Tabs"], ["breadcrumb", "C / Breadcrumb"], ["pagination", "D / Pagination"], ["palette", "E / Command palette"], ["footer", "F / Site footer"]]}
      />

      <DocBlock id="topbar" num="A / Top bar" title="Top bar"
        intro={<>Brand, numbered links and actions. Below 760px the links fold into a menu button, and actions stay visible. Pass <code>sticky</code> to pin it. For Next or React Router links, set <code>renderLink</code> on <code>AmoProvider</code>.</>}>
        <Demo name="navigation/TopBarDemo" layout="block" />
        <Demo name="navigation/TopBarEnd" label="navAlign end" layout="block" />
        <ApiTable rows={[
          { prop: "brand / brandHref", type: "ReactNode / string", note: "Left side. Links to \"/\" by default." },
          { prop: "links", type: "{ href, label, num?, current? }[]", note: "current sets aria-current=\"page\"." },
          { prop: "actions", type: "ReactNode", note: "Right side. Stays visible on mobile." },
          { prop: "sticky", type: "boolean", note: "Pins the bar to the top when scrolling." },
          { prop: "navAlign", type: "\"start\" | \"end\"", note: "Links next to the brand (default), or pushed right next to the actions." },
          { prop: "renderLink", type: "(props) => ReactNode", note: "Your router's link, for this bar only. Set it once for the whole app on AmoProvider." },
        ]} />
      </DocBlock>

      <DocBlock id="static" num="A.2 / Static pages" title="Without React in the browser"
        intro={<>If you render to static HTML and ship no React to the client, the menu button has no click handler. Load <code>amo-ui/enhance</code> once and it works anyway: it toggles the menu, closes it on a link click or Esc, and skips any bar React has hydrated. It has no dependencies and is about 1 KB.</>}>
        <CodeBlock label="static page" code={`import { enhance } from "amo-ui/enhance";
enhance(); // returns a cleanup function`} />
      </DocBlock>

      <DocBlock id="tabs" num="B / Tabs" title="Tabs"
        intro={<>ARIA tabs. Arrow keys move and select, Home/End jump, and disabled tabs are skipped. Values are typed: <code>{"Tabs<Range>"}</code> only accepts your union. Hidden panels stay mounted by default, so their state survives.</>}>
        <Demo name="navigation/TabsDemo" layout="block" />
        <Demo name="navigation/TabsBoxed" layout="block" />
      </DocBlock>

      <DocBlock id="breadcrumb" num="C / Breadcrumb" title="Breadcrumb"
        intro={<>The last item is the current page. <code>prompt</code> adds the accent <code>&gt;</code>.</>}>
        <Demo name="navigation/BreadcrumbDemo" layout="block" />
      </DocBlock>

      <DocBlock id="pagination" num="D / Pagination" title="Pagination"
        intro={<>Pass <code>onPageChange</code> for buttons or <code>getHref</code> for real links. Long ranges collapse with ellipses around the current page. <code>pageRange()</code> is exported if you want the numbers yourself.</>}>
        <Demo name="navigation/PaginationDemo" layout="block" />
        <ApiTable rows={[{ prop: "labels", type: "Partial<PaginationLabels>", note: "Every word it shows or reads out, for translation." }]} />
      </DocBlock>

      <DocBlock id="palette" num="E / Command palette" title="Command palette"
        intro={<>A native modal <code>&lt;dialog&gt;</code>, which gives a focus trap, Esc to close and focus return for free. <code>useCommandPalette()</code> binds Ctrl+K / ⌘K. Every word of the search has to match, in any order: "settings server" finds "Server: settings". Matches are ranked: label start, then word starts, then anywhere, then keywords. Case and accents don't count. Press Ctrl+K anywhere in these docs to use the site palette.</>}>
        <Demo name="navigation/PaletteDemo" />
        <Demo name="navigation/PaletteSearchDemo" label="Loading results, recent commands, custom rows" />
        <ApiTable rows={[
          { prop: "open / onOpenChange", type: "boolean / (open) => void", note: "Controlled. Use with useCommandPalette()." },
          { prop: "commands", type: "Command[]", note: "{ id, label, group?, keywords?, hint?, shortcut?, icon?, disabled?, onSelect? }" },
          { prop: "Command checked", type: "boolean", note: "A choice and its state: true shows a check mark." },
          { prop: "Command always", type: "boolean", note: "Never filtered out, and listed after the matches. For \"Search everything for…\"." },
          { prop: "Command render", type: "(label) => ReactNode", note: "Your own row content. The label comes with its matches marked, and label stays the text to search in." },
          { prop: "query / onQueryChange", type: "string / (query) => void", note: "The search text, to load results for it. Cleared when the palette closes." },
          { prop: "loading", type: "boolean", note: "A busy row under the results that are already there. The highlight stays on its command when more arrive, so keep ids stable." },
          { prop: "keepGroups", type: "boolean", note: "Keeps the headings while searching, for rows that only their group tells apart." },
          { prop: "onRun", type: "(command) => void", note: "Runs for every command, before its onSelect." },
          { prop: "useRecentCommands(key, limit?)", type: "[ids, remember]", note: "The last 5 ids, kept in localStorage. Look them up yourself, so nobody sees a command they lost access to." },
          { prop: "placeholder / empty", type: "string / ReactNode", note: "Input placeholder and the no-match text." },
          { prop: "hideFooter", type: "boolean", note: "Hides the key hints and the result count." },
        ]} />
      </DocBlock>

      <DocBlock id="footer" num="F / Site footer" title="Site footer"
        intro={<>The poster footer: a giant wordmark in the accent, a mono row of links spread across the width, and a ticker strip. It is always dark, and gets a rule on top when the page is dark too. The wordmark and ticker are hidden from screen readers.</>}>
        <Demo name="navigation/SiteFooterDemo" layout="block" />
        <ApiTable rows={[
          { prop: "wordmark", type: "string", note: "Giant line in the accent. Decorative." },
          { prop: "items", type: "ReactNode[]", note: "The mono row. Strings become spans; pass <a> elements for links." },
          { prop: "ticker / tickerCount", type: "string / number", note: "Label repeated along the bottom strip, 6 times by default." },
        ]} />
      </DocBlock>
    </Container>
  );
}
