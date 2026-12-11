import { Container, Hl } from "amo-ui";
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
        toc={[["topbar", "A / Top bar"], ["tabs", "B / Tabs"], ["breadcrumb", "C / Breadcrumb"], ["pagination", "D / Pagination"], ["palette", "E / Command palette"]]}
      />

      <DocBlock id="topbar" num="A / Top bar" title="Top bar"
        intro={<>Brand, numbered links and actions. Below 760px the links fold into a menu button, and actions stay visible. Pass <code>sticky</code> to pin it. For Next or React Router links, pass <code>renderLink</code>.</>}>
        <Demo name="navigation/TopBarDemo" layout="block" />
        <ApiTable rows={[
          { prop: "brand / brandHref", type: "ReactNode / string", note: "Left side. Links to \"/\" by default." },
          { prop: "links", type: "{ href, label, num?, current? }[]", note: "current sets aria-current=\"page\"." },
          { prop: "actions", type: "ReactNode", note: "Right side. Stays visible on mobile." },
          { prop: "sticky", type: "boolean", note: "Pins the bar to the top when scrolling." },
          { prop: "renderLink", type: "(props) => ReactNode", note: "Your router's link component. Also on Breadcrumb and Pagination." },
        ]} />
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
      </DocBlock>

      <DocBlock id="palette" num="E / Command palette" title="Command palette"
        intro={<>A native modal <code>&lt;dialog&gt;</code>, which gives a focus trap, Esc to close and focus return for free. <code>useCommandPalette()</code> binds Ctrl+K / ⌘K. Matches are ranked: label start, then word start, then anywhere, then keywords. Press Ctrl+K anywhere in these docs to use the site palette.</>}>
        <Demo name="navigation/PaletteDemo" />
        <ApiTable rows={[
          { prop: "open / onOpenChange", type: "boolean / (open) => void", note: "Controlled. Use with useCommandPalette()." },
          { prop: "commands", type: "Command[]", note: "{ id, label, group?, keywords?, hint?, shortcut?, icon?, disabled?, onSelect? }" },
          { prop: "placeholder / empty", type: "string / ReactNode", note: "Input placeholder and the no-match text." },
          { prop: "hideFooter", type: "boolean", note: "Hides the key hints and the result count." },
        ]} />
      </DocBlock>
    </Container>
  );
}
