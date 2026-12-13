import { Container, Hl } from "amo-ui";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

export function Shell() {
  return (
    <Container>
      <PageHero
        page="shell"
        index="ENTRY 008"
        title={<>Sh<Hl>ell</Hl></>}
        lede="The frame of a dashboard: a sidebar that folds to an icon rail and becomes a drawer on phones, a page header sized for tools, panes you can resize, and the two kinds of top menus."
        toc={[["app-shell", "A / App shell & sidebar"], ["page-header", "B / Page header"], ["resizable", "C / Resizable"],
          ["navigation-menu", "D / Navigation menu"], ["menubar", "E / Menubar"]]}
      />

      <DocBlock id="app-shell" num="A / App shell" title="App shell & sidebar"
        intro={<>Fold the rail with the trigger or <code>Ctrl+B</code>; the choice is remembered. Folded, labels move into tooltips and group headings become rules. Below 900px the same sidebar opens as a drawer and closes when you follow a link. With many links, mark the important ones <code>pinned</code>: the rail keeps those and the current page, and the rest go into one menu. In this demo, press <code>G</code>, then <code>4</code> for Members.</>}>
        <Demo name="shell/ShellDemo" layout="block" />
        <ApiTable rows={[
          { prop: "AppShell sidebar / header", type: "ReactNode", note: "Header is sticky; put SidebarTrigger in it." },
          { prop: "collapsed / defaultCollapsed / onCollapsedChange", type: "boolean / (collapsed) => void", note: "Controlled or uncontrolled." },
          { prop: "storageKey / shortcut", type: "string | null / string | false", note: "Defaults \"amo-sidebar\" and \"b\" (Ctrl/⌘+B). The shortcut rests while the user types." },
          { prop: "nonce", type: "string", note: "Server-rendered pages get a small inline script, so the remembered state is there from the first paint. A strict Content-Security-Policy needs its nonce, or await shellScriptHash() from amo-ui/theme-script." },
          { prop: "--shell-side / --shell-rail / --shell-h", type: "CSS length", note: "Width, folded width and height: 248px, 60px and 100dvh. Set them on the shell or around it." },
          { prop: "Sidebar groups", type: "{ id, label?, items, foldable?, defaultFolded? }[]", note: "Items: { href, label, icon?, badge?, items?, active?, match?, pinned?, shortcut? }, with one level of sub-links." },
          { prop: "folded / onFoldedChange / storageKey", type: "string[] / (ids) => void / string", note: "The folded groups: your own state, or remembered under a key. Arriving on a page in a folded group opens it." },
          { prop: "header / collapsedHeader / footer", type: "ReactNode", note: "Brand row, its folded form, account row." },
          { prop: "currentHref", type: "string", note: "The link that fits best is current: /members on /members/42, unless a link to /members/42 exists." },
          { prop: "match", type: "string | string[] | (currentHref) => boolean", note: "On a link: the pages it stands for, when its href doesn't say it. [] keeps it to its exact href." },
          { prop: "pinned", type: "boolean", note: "On a link: stays in the folded rail. The rest go behind one More button." },
          { prop: "shortcut", type: "ReactNode", note: "On a link: a key hint in the folded tooltip and the More menu. useChords() makes it work." },
          { prop: "drawerHead", type: "ReactNode", note: "Above the groups in the phone drawer: search, or the most used links." },
          { prop: "renderLink", type: "RenderLink", note: "Your router's link, if AmoProvider doesn't have it already." },
          { prop: "useSidebar()", type: "SidebarState", note: "collapsed, isMobile, inDrawer, toggle… for your own header and footer parts." },
          { prop: "useChords(chords, options?)", type: '{ "g 1": () => void }', note: "Keys in a row. They rest while the user types, holds Ctrl, ⌘ or Alt, or has a menu or modal dialog open. Options: timeout (1000 ms) and disabled: offer users a way to turn them off." },
        ]} />
      </DocBlock>

      <DocBlock id="page-header" num="B / Page header" title="Page header"
        intro={<>The title row of a dashboard page: a quiet heading, not a poster. <code>variant="display"</code> is the loud one, for a page that opens with a statement. The shell's header stays the banner landmark; this is just a heading block.</>}>
        <Demo name="shell/PageHeaderDemo" layout="block" />
        <Demo name="shell/PageHeaderDisplay" label='variant="display"' layout="block" />
        <ApiTable rows={[
          { prop: "title / description / icon", type: "ReactNode", note: "h1 by default; level={2} inside a section." },
          { prop: "eyebrow / actions / meta", type: "ReactNode", note: "Breadcrumb above, buttons right, filters and status below." },
          { prop: "documentTitle", type: "string", note: "Sets document.title while mounted." },
          { prop: "ruled", type: "boolean", note: "Hairline under it. On by default, except for display." },
          { prop: "variant", type: '"tool" | "display"', note: "display: a poster-sized title over an accent bar." },
          { prop: "bar / art", type: "boolean / ReactNode", note: "Display only. The accent bar, and a faint image or pattern behind the header." },
        ]} />
      </DocBlock>

      <DocBlock id="resizable" num="C / Resizable" title="Resizable panels"
        intro={<>Drag a divider, or focus it and use the arrow keys (Shift for bigger steps, Home and End for the limits, Enter or double-click to reset). Groups nest. Sizes are percentages and can be remembered.</>}>
        <Demo name="shell/ResizableDemo" layout="block" />
        <ApiTable rows={[
          { prop: "ResizableGroup direction", type: '"horizontal" | "vertical"', note: "Default horizontal." },
          { prop: "storageKey / onSizesChange", type: "string / (sizes: number[]) => void", note: "Remember and report sizes." },
          { prop: "handleLabel / withHandle", type: "string | (i) => string / boolean", note: "Divider names; grip shown by default." },
          { prop: "ResizablePanel defaultSize / minSize / maxSize", type: "number (percent)", note: "Panels without a size share what is left. Min 10 by default." },
        ]} />
      </DocBlock>

      <DocBlock id="navigation-menu" num="D / Navigation menu" title="Navigation menu"
        intro={<>Site navigation with drop panels. It is a set of disclosures, not an ARIA menu: Tab walks the links, arrow keys move between triggers, ArrowDown opens and enters a panel, Esc closes it. Mouse users get hover with a short delay.</>}>
        <Demo name="shell/NavMenuDemo" layout="block" />
        <ApiTable rows={[
          { prop: "items", type: "{ label, href? , links?, content?, columns? }[]", note: "href alone is a plain link; links make a panel." },
          { prop: "links", type: "{ href, label, description?, icon? }[]", note: "Two columns when there are more than three." },
          { prop: "currentHref / renderLink / label", type: "string / RenderLink / string", note: "Marks the current link and its trigger." },
        ]} />
      </DocBlock>

      <DocBlock id="menubar" num="E / Menubar" title="Menubar"
        intro={<>The desktop-app bar: File, Edit, View. One tab stop; arrows walk the bar, and while a menu is open Left and Right move to the next menu. Hover switches menus once one is open. Items are the same data as <code>DropdownMenu</code>.</>}>
        <Demo name="shell/MenubarDemo" layout="block" />
        <ApiTable rows={[
          { prop: "menus", type: "{ label, items: MenuEntry[] }[]", note: "Actions, checkboxes, radios, labels, separators." },
          { prop: "label", type: "string", note: "Accessible name. Default \"Menu bar\"." },
        ]} />
      </DocBlock>
    </Container>
  );
}
