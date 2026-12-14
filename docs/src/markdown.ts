// Component pages as text: Markdown files, and prompts for AI agents. Used by the docs in the browser and by
// docs/build/plugin.ts, so it stays free of React and of Node.
import type { Api, ApiEntry, ApiMember } from "../build/api";
import type { ComponentDoc, ComponentGroup } from "./components/types";

export interface Library {
  version: string;
  api: Api;
  groups: ComponentGroup[];
  /** Code of a demo, by its path under examples/. */
  source: (demo: string) => string;
}

const fence = (code: string, lang = "tsx") => `\`\`\`${lang}\n${code.trim()}\n\`\`\``;
/** Links between pages work in the site only. In a file they point to the other file. */
const texts = (s: string) => s.replace(/\]\(#\/components\/([\w-]+)\)/g, "]($1.md)").replace(/\[([^\]]+)\]\(#[^)]*\)/g, "$1");
/** A doc comment without its example. */
export const prose = (doc: string) => doc.replace(/```[\s\S]*?```/g, "").replace(/\s*\n\s*/g, " ").trim();

/** "Default 12." unless the text says it already. */
export const defaultOf = (m: ApiMember) => m.default && !/default/i.test(m.doc) ? `Default ${m.default}.` : "";
/** "text" → what to say about the rest of its props. */
export const passesOn = (entry: ApiEntry) => entry.element ? `Takes every prop of \`<${entry.element}>\` too.` : "";

function apiMarkdown(name: string, entry: ApiEntry, level: string) {
  const out = [`${level} ${name}`];
  if (entry.doc) out.push(prose(entry.doc));
  if (entry.signature) out.push(fence(entry.kind === "type" ? `type ${name} = ${entry.signature}` : entry.kind === "value" ? `${name}: ${entry.signature}` : entry.signature, "ts"));
  if (entry.members?.length) {
    out.push(entry.members.map((m) => `- \`${m.name}${m.optional ? "?" : ""}: ${m.type}\`${[m.doc && prose(m.doc), defaultOf(m)].filter(Boolean).map((t) => ` ${t}`).join("").replace(/^ /, " — ")}`).join("\n"));
  }
  if (passesOn(entry)) out.push(passesOn(entry));
  return out.join("\n\n");
}

/** The code of a demo. Some share made-up data, which the reader has to replace. */
function example(code: string) {
  const data = [...code.matchAll(/from "\.\.\/\.\.\/([\w-]+)"/g)].map((m) => `\`${m[1]}\``);
  return fence(code) + (data.length ? `\n\n${data.join(" and ")} is sample data of the docs. Use your own.` : "");
}

/** One page: everything it says, with the code of its demos. */
export function componentMarkdown(doc: ComponentDoc, lib: Library, level = "#"): string {
  const h2 = `${level}#`, h3 = `${level}##`;
  return [
    `${level} ${doc.name}`,
    texts(doc.lede),
    `${h2} Example`,
    example(lib.source(doc.example.demo)),
    `${h2} Usage`,
    fence(doc.usage),
    `${h2} Composition`,
    fence(doc.parts, "text"),
    ...(doc.variations?.length ? [`${h2} Variations`, ...doc.variations.flatMap((v) => [`${h3} ${v.title}`, v.note && texts(v.note), example(lib.source(v.demo))])] : []),
    ...(doc.notes?.length ? [`${h2} Good to know`, doc.notes.map((n) => `- ${texts(n)}`).join("\n")] : []),
    `${h2} API reference`,
    ...doc.api.flatMap((name) => lib.api[name] ? [apiMarkdown(name, lib.api[name], h3)] : []),
  ].filter(Boolean).join("\n\n") + "\n";
}

export const installCommand = (version: string) => `npm i https://github.com/Amoralchik/amo-ui/releases/download/v${version}/amo-ui-${version}.tgz`;

/** What every agent has to know, whichever component it works with. */
const basics = (version: string) => `AMO/UI is a React 19 component library in TypeScript, without runtime dependencies. Its look is technical and editorial: square corners, hairlines, big condensed type, small mono labels and one loud accent.

Skip what the project already has:

1. Install it. It is not on npm, so use the release file:

${fence(installCommand(version), "sh")}

2. Import the styles once, in the entry file:

${fence(`import "amo-ui/styles.css";
import "amo-ui/fonts.css"; // optional: Archivo and JetBrains Mono from Google Fonts`)}

   With Tailwind 4 or styles of your own, import \`amo-ui/core.css\` instead: it leaves bare elements alone. Set the layers first: \`@layer theme, base, amo, components, utilities;\`.

3. Build for browsers with \`light-dark()\`. In Vite: \`build: { cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5", "ios17.5"] }\`. In Next.js, set the same versions as \`browserslist\`.

Rules:

- Import components and types from \`amo-ui\`. Use only props that are listed here or in the types in \`node_modules/amo-ui/dist\`. Don't guess.
- Light and dark work by themselves. For your own CSS use the tokens, such as \`var(--amo-ink)\`, \`var(--amo-paper)\`, \`var(--amo-line)\` and \`var(--amo-accent)\`, not fixed colors.
- One accent button per view: the primary action.
- Don't round corners and don't add blurred shadows.
- Keep it accessible: give icon-only buttons a \`label\`, and wrap form controls in \`Field\`.
- Use logical CSS (\`margin-inline-start\`), so right-to-left text works.
- \`className\` and \`style\` reach the root element. CSS outside a layer wins over the library.
- In Next.js, a file that passes functions as props needs \`"use client"\`.`;

const TASK = "## My task\n\n";

/** Ready to paste into an AI agent: the library, this component, and room for the task at the end. */
export function componentPrompt(doc: ComponentDoc, lib: Library): string {
  return `Use the ${doc.name} component of AMO/UI in this project. My task is at the end. Everything you need is below: how to set the library up, its rules, and the reference of the component.

## The library

${basics(lib.version)}

${componentMarkdown(doc, lib, "##").replace(/\[([^\]]+)\]\([\w-]+\.md\)/g, "$1")}
${TASK}`;
}

const firstSentence = (s: string) => /^.*?\.(?=\s|$)/.exec(s)?.[0] ?? s;

/** Every component with one sentence, for a project where the agent picks them itself. */
export function libraryPrompt(lib: Library): string {
  return `Build the interface of this project with AMO/UI. My task is at the end. Use its components before you write your own.

## The library

${basics(lib.version)}

## Components

The types carry a description of every prop. Read them before you use a component for the first time.

${lib.groups.map((g) => `### ${g.title}\n\n${g.components.map((c) => `- **${c.name}** (${c.api.filter((n) => lib.api[n]?.kind === "component").map((n) => `\`${n}\``).join(", ") || c.api.map((n) => `\`${n}\``).join(", ")}): ${plain(firstSentence(c.lede))}`).join("\n")}`).join("\n\n")}

${TASK}`;
}
const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

/** Short enough for a link that opens a chat with the prompt in it. */
export function chatPrompt(doc: ComponentDoc, page?: string): string {
  return `I want to use the ${doc.name} component of AMO/UI, a React component library (https://github.com/Amoralchik/amo-ui). ${plain(doc.lede)}
${page ? `\nIts documentation: ${page}\n` : ""}
Usage:
${fence(doc.usage)}

Composition:
${fence(doc.parts, "text")}

Help me with questions about it.`;
}

/** llms.txt: what the site has, for agents that fetch it. */
export function llmsIndex(lib: Library): string {
  return `# AMO/UI

> A technical-editorial React component library. Version ${lib.version}.

${basics(lib.version)}

${lib.groups.map((g) => `## ${g.title}\n\n${g.components.map((c) => `- [${c.name}](components/${c.slug}.md): ${plain(firstSentence(c.lede))}`).join("\n")}`).join("\n\n")}
`;
}
