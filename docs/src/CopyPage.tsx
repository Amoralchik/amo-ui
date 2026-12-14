import { Button, ButtonGroup, DropdownMenu, IconButton, toast } from "amo-ui";
import api from "virtual:amo-api";
import { version } from "../../package.json";
import { GROUPS, type ComponentDoc } from "./components";
import { demoSource } from "./Demo";
import { chatPrompt, componentMarkdown, componentPrompt, libraryPrompt, type Library } from "./markdown";

export const library: Library = { version, api, groups: GROUPS, source: demoSource };

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.ok(done, { description: "Paste it into your agent and add your task at the end." });
  } catch {
    toast.fault("Couldn't copy", { description: "The browser blocked the clipboard." });
  }
}
export const copyLibraryPrompt = () => copyText(libraryPrompt(library), "Prompt for the library copied");

const openTab = (url: string) => window.open(url, "_blank", "noopener");
/** Chats can read the page themselves once the docs are on a public address. */
const isLocal = /^(localhost|127\.|\[::1\]|192\.168\.)|\.(test|local)$/;

/** Copies a prompt about this component. The menu has the other ways to take the page along. */
export function CopyPage({ doc }: { doc: ComponentDoc }) {
  const file = `components/${doc.slug}.md`;
  const chat = () => encodeURIComponent(chatPrompt(doc, isLocal.test(location.hostname) ? undefined : new URL(file, location.href).href));
  return (
    <ButtonGroup aria-label="Copy this page">
      <Button size="sm" variant="ink" onClick={() => copyText(componentPrompt(doc, library), `Prompt for ${doc.name} copied`)}>Copy prompt</Button>
      <DropdownMenu
        align="end"
        trigger={<IconButton size="sm" variant="ink" label="More ways to copy this page" icon="▾" />}
        items={[
          { type: "label", label: "For an AI agent" },
          { label: "Copy prompt for the whole library", onSelect: () => { copyLibraryPrompt(); } },
          { label: "Open in Claude", onSelect: () => { openTab(`https://claude.ai/new?q=${chat()}`); } },
          { label: "Open in ChatGPT", onSelect: () => { openTab(`https://chatgpt.com/?q=${chat()}`); } },
          { type: "separator" },
          { label: "Copy page as Markdown", onSelect: () => { copyMarkdown(doc); } },
          { label: "View as Markdown", onSelect: () => { openTab(file); } },
        ]}
      />
    </ButtonGroup>
  );
}
async function copyMarkdown(doc: ComponentDoc) {
  try {
    await navigator.clipboard.writeText(componentMarkdown(doc, library));
    toast.ok("Page copied as Markdown");
  } catch {
    toast.fault("Couldn't copy", { description: "The browser blocked the clipboard." });
  }
}
