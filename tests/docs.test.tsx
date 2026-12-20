// The component pages: their texts are data, and their API reference is read from the source.
import { readFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import api from "virtual:amo-api";
import { ThemeProvider, ToastProvider } from "amo-ui";
import { describe, expect, test, vi } from "vitest";
import { readLibrary, textFiles } from "../docs/build/plugin";
import { App } from "../docs/src/App";
import { COMPONENTS } from "../docs/src/components";
import { ComponentPage } from "../docs/src/ComponentPage";
import { chatPrompt, componentPrompt, libraryPrompt } from "../docs/src/markdown";
import { examples } from "./examples";

const library = readLibrary();
const names = new Set(COMPONENTS.flatMap((c) => c.api));
const demos = new Set(COMPONENTS.flatMap((c) => [c.example, ...(c.variations ?? [])].map((d) => d.demo)));
const page = (slug: string) => COMPONENTS.find((c) => c.slug === slug)!;

describe("the pages", () => {
  test("every component has one, and every name on them exists", () => {
    const components = Object.keys(library.api).filter((name) => library.api[name]!.kind === "component");
    expect(components.filter((name) => !names.has(name)), "components without a page").toEqual([]);
    expect([...names].filter((name) => !library.api[name]), "names that are not exported").toEqual([]);
    expect(new Set(COMPONENTS.map((c) => c.slug)).size).toBe(COMPONENTS.length);
  });

  test("every demo exists, and every demo is shown somewhere", () => {
    const files = examples.map(([name]) => name);
    expect([...demos].filter((d) => !files.includes(d))).toEqual([]);
    const guides = ["Foundations", "Skins"].map((p) => readFileSync(`docs/src/pages/${p}.tsx`, "utf8")).join("");
    expect(files.filter((f) => !demos.has(f) && !guides.includes(`"${f}"`))).toEqual([]);
  });

  test("links lead to a page", () => {
    const links = [...JSON.stringify(COMPONENTS).matchAll(/\(#\/components\/([\w-]+)\)/g)].map((m) => m[1]!);
    expect(links.length).toBeGreaterThan(10);
    expect(links.filter((slug) => !page(slug))).toEqual([]);
  });

  test.each(COMPONENTS.map((c) => [c.name, c] as const))("%s: the usage imports what it uses", (_, { usage }) => {
    const imported = new Set([...usage.matchAll(/import \{([^}]+)\}/g)].flatMap((m) => m[1]!.split(",").map((n) => n.replace("type ", "").trim())));
    const code = usage.replace(/^import .*$/gm, "");
    const used = [...code.matchAll(/<([A-Z]\w+)|\b(use[A-Z]\w+)\(/g)].map((m) => m[1] ?? m[2]!).filter((name) => library.api[name]);
    expect(used.filter((name) => !imported.has(name))).toEqual([]);
    expect([...imported].filter((name) => !code.includes(name)), "imported for nothing").toEqual([]);
  });
});

describe("the API reference", () => {
  test("every prop and field has a description", () => {
    const missing = [...names].flatMap((name) => {
      const { kind, doc, members = [] } = library.api[name]!;
      return [...(doc || kind === "type" ? [] : [name]), ...members.filter((m) => !m.doc).map((m) => `${name}.${m.name}`)];
    });
    expect(missing).toEqual([]);
  });

  test("it reads unions, defaults, spelled-out types and the element", () => {
    const { members = [], element } = api.Button!;
    const prop = (name: string) => members.find((m) => m.name === name);
    expect(element).toBe("button");
    expect(prop("variant")).toMatchObject({ type: '"default" | "accent" | "ink" | "soft" | "ghost" | "danger"', optional: true });
    expect(api.Popover!.members!.find((m) => m.name === "side")!.type).toContain('"start"'); // a type made of another
    expect(prop("href")).toMatchObject({ type: "string", optional: true }); // only the link form has it
    expect(api.IconButton!.members!.find((m) => m.name === "label")!.optional).toBe(false);
    expect(api.SectionHead!.members!.find((m) => m.name === "level")!.default).toBe("2");
    expect(api.filterCommands?.kind).toBe("function"); // passed on through another file
  });
});

describe("Markdown and prompts", () => {
  const files = textFiles(library);

  test("one file per component, without links that only work in the site", () => {
    expect(Object.keys(files)).toHaveLength(COMPONENTS.length + 1);
    for (const [name, file] of Object.entries(files)) {
      const text = file.replace(/^```[\s\S]*?^```$/gm, ""); // code may link anywhere
      expect(text, name).not.toContain("](#/");
      expect(text, name).not.toContain("undefined\n");
      for (const [, to] of text.matchAll(/\]\(((?:components\/)?[\w-]+\.md)\)/g)) expect(files, name).toHaveProperty([to!.startsWith("components/") ? to! : `components/${to}`]);
    }
  });

  test("a prompt holds the setup, the code and every prop, and ends with room for the task", () => {
    const text = componentPrompt(page("select-menu"), library);
    for (const part of [`v${library.version}/amo-ui-${library.version}.tgz`, 'import "amo-ui/styles.css"', page("select-menu").usage, "### Composition", "`options: ", "`placeholder?: "]) expect(text).toContain(part);
    expect(text).not.toMatch(/\]\([\w-]+\.md\)/); // the other files are not there
    expect(text.endsWith("## My task\n\n")).toBe(true);
  });

  test("the prompt for the library names every component", () => {
    const text = libraryPrompt(library);
    for (const { name } of COMPONENTS) expect(text).toContain(`**${name}**`);
  });

  test("a chat link stays short enough to open", () => {
    for (const doc of COMPONENTS) expect(encodeURIComponent(chatPrompt(doc, "https://example.com/components/x.md")).length, doc.name).toBeLessThan(4000);
  });
});

describe("in the browser", () => {
  const open = (slug: string) => render(<ThemeProvider storageKey={null}><ToastProvider><ComponentPage doc={page(slug)} /></ToastProvider></ThemeProvider>);

  test("the page has its parts in order, and a list of them", () => {
    open("button");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Button");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Usage", "Composition", "Variations", "Good to know", "API reference"]);
    const contents = within(screen.getByRole("navigation", { name: "On this page" }));
    for (const link of contents.getAllByRole("link")) expect(document.getElementById(link.getAttribute("href")!.split("/").at(-1)!)).not.toBeNull();
    const list = within(screen.getByRole("navigation", { name: "Components" }));
    expect(list.getByRole("link", { name: "Button" }).getAttribute("aria-current")).toBe("page");
    expect(list.getAllByRole("link")).toHaveLength(COMPONENTS.length + 1);
  });

  test("Copy prompt copies it, and the menu has the rest", async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "writeText");
    open("alert-dialog");
    await user.click(screen.getByRole("button", { name: "Copy prompt" }));
    expect(write).toHaveBeenLastCalledWith(componentPrompt(page("alert-dialog"), library));
    const menu = async (item: string) => {
      await user.click(screen.getByRole("button", { name: "More ways to copy this page" }));
      await user.click(screen.getByRole("menuitem", { name: item }));
    };
    await menu("Copy prompt for the whole library");
    expect(write).toHaveBeenLastCalledWith(libraryPrompt(library));
    await menu("Copy page as Markdown");
    expect(write.mock.lastCall![0]).toMatch(/^# AlertDialog\n/);
    const tab = vi.spyOn(window, "open").mockReturnValue(null);
    await menu("Open in Claude");
    const url = new URL(String(tab.mock.lastCall![0]));
    expect(url.origin + url.pathname).toBe("https://claude.ai/new");
    expect(url.searchParams.get("q")).toContain("AlertDialog");
    expect(url.searchParams.get("q")).not.toContain("localhost"); // nobody else can open that
  });

  test("old links to a part of a group page find the component", () => {
    location.hash = "#/forms/switch";
    render(<ThemeProvider storageKey={null}><App /></ThemeProvider>);
    expect(screen.getAllByRole("heading", { level: 1 })[0]!.textContent).toBe("Switch");
    location.hash = "";
  });
});
