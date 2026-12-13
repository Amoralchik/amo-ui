import { CodeBlock, Container, Hl, Link } from "amo-ui";
import contract from "../../../tokens/contract.json";
import editorial from "../../../src/styles/skins/editorial.css?raw";
import workspace from "../../../src/styles/skins/workspace.css?raw";
import { DocBlock, PageHero } from "../App";
import { ApiTable, Demo } from "../Demo";

type Entry = string | { default: string; note: string };
const groups = Object.entries(contract).filter(([name]) => !name.startsWith("$")) as [string, Record<string, Entry>][];
const defaults = new Map([...editorial.matchAll(/--amo-([\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));

const CSS = `@import "amo-ui/core.css";
@import "amo-ui/skins/workspace.css";

/* Yours, on top. Anything outside a layer wins over the skin. */
:root {
  --amo-font-display: "Fraunces", serif;
  --amo-heading-style: italic;
}`;

export function Skins() {
  return (
    <Container>
      <PageHero
        page="skins"
        index="ENTRY 014"
        title={<>Sk<Hl>in</Hl>s</>}
        lede="The library owns structure, behavior and accessibility. The look is a short list of tokens, and your app may set every one of them. Two skins ship; a third is a file you write."
        toc={[["screen", "A / One screen, two skins"], ["use", "B / Use a skin"], ["hover", "C / Hover"], ["density", "D / Density"], ["contract", "E / The contract"]]}
      />

      <DocBlock id="screen" num="A / Comparison" title="One screen, two skins"
        intro={<><code>editorial</code> is the default look. <code>workspace</code> is for dashboards: a tinted page with white surfaces, 1px borders, sentence-case headings and a quiet hover. The markup is the same.</>}>
        <Demo name="skins/OneScreen" layout="block" />
      </DocBlock>

      <DocBlock id="use" num="B / Setup" title="Use a skin"
        intro={<>Load its file after the library and set <code>data-amo-skin</code> on <code>&lt;html&gt;</code>, or wrap a part of the page in <code>&lt;Theme skin&gt;</code>. Without one you get <code>editorial</code>; load that file only to switch back inside another skin.</>}>
        <CodeBlock title="app.css" code={CSS} />
        <p className="amo-body">With Tailwind 4, <code>amo-ui/tailwind.css</code> gives the color and font tokens utilities, such as <code>bg-paper</code> and <code>text-ink</code>. The <Link href="https://github.com/Amoralchik/amo-ui/blob/master/docs/guides/README.md">setup guides</Link> cover Tailwind, Next.js, plain HTML and apps with their own colors.</p>
        <p className="amo-body">To write your own, copy this file and change the name and the values. A skin sets only the tokens listed below, never <code>.amo-*</code> classes. Check its colors: text needs 4.5:1 and control outlines 3:1.</p>
        <CodeBlock title="skins/workspace.css" code={workspace.trim()} />
        <ApiTable rows={[
          { prop: "skin", type: '"editorial" | "workspace" | string', note: "On Theme. Any name works, if a stylesheet has a [data-amo-skin] rule for it. Sets tokens only: put a Surface inside to paint the background." },
          { prop: "hover", type: '"lift" | "invert" | "none"', note: "On Theme. Same as data-amo-hover on any element." },
        ]} />
      </DocBlock>

      <DocBlock id="hover" num="C / Hover" title="Hover"
        intro={<>Buttons and link cards <code>lift</code> onto a hard shadow, <code>invert</code> their colors, or do nothing. Set <code>data-amo-hover</code> on <code>&lt;html&gt;</code> or any subtree; the nearest one wins. Cards get an outline where buttons invert.</>}>
        <Demo name="skins/HoverModes" layout="block" />
      </DocBlock>

      <DocBlock id="density" num="D / Density" title="Density"
        intro={<>Set <code>data-density="compact"</code> on <code>&lt;html&gt;</code> or any subtree for dashboards: controls, tables, menus, cards and body text get smaller together, so you don't pass <code>size</code> everywhere. It works with every skin.</>}>
        <Demo name="skins/DensityModes" layout="block" />
        <p className="amo-body">On <code>&lt;html&gt;</code> the attribute never changes the root font size, so your <code>rem</code> values stay put. With <code>core.css</code>, set your own body size.</p>
        <ApiTable columns={["Size", "Comfortable / compact"]} rows={[
          { prop: "xs", type: "28px / 24px", note: "Buttons only." },
          { prop: "sm", type: "36px / 32px", note: "Also sidebar links and menu rows, give or take 2px." },
          { prop: "md", type: "48px / 36px", note: "The default for buttons and fields." },
          { prop: "lg", type: "60px / 40px", note: "Buttons only." },
          { prop: "Body text", type: "16px / 14px", note: "Small text goes from 14px to 13px. Captions stay at 11px." },
          { prop: "Touch screens", type: "— / 44px", note: "Compact controls are at least 44px tall, and fields keep 16px text so iOS doesn't zoom in." },
        ]} />
      </DocBlock>

      <DocBlock id="contract" num="E / Reference" title="The contract"
        intro={<>Every token a skin may set. These names and meanings stay stable. Every other <code>--amo-*</code> token is private and may change in a minor version. Square corners are a rule, not a token. The list is also in <code>amo-ui/contract.json</code>.</>}>
        {groups.map(([name, tokens]) => (
          <div key={name}>
            <h3 className="amo-label d-subhead">{name}</h3>
            <ApiTable columns={["Token", "Default"]} rows={Object.entries(tokens).map(([token, entry]) => ({
              prop: `--amo-${token}`,
              type: typeof entry === "string" ? defaults.get(token) ?? "from data-accent" : entry.default,
              note: typeof entry === "string" ? entry : entry.note,
            }))} />
          </div>
        ))}
      </DocBlock>
    </Container>
  );
}
