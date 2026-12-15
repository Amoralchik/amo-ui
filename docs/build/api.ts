// Reads the public API out of src/: props, types and doc comments, for the "API reference" of every docs page.
// Uses the parser that comes with Vite, so a type is shown the way it is written, not resolved.
import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { parseSync } from "vite";

export interface ApiMember { name: string; type: string; optional: boolean; doc: string; default?: string }
export interface ApiEntry {
  kind: "component" | "function" | "type" | "value";
  doc: string;
  /** Props of a component, or fields of a type. */
  members?: ApiMember[];
  /** The element whose props it passes on: "button". */
  element?: string;
  /** How to call a function, or a type that has no fields. */
  signature?: string;
}
export type Api = Record<string, ApiEntry>;

type Node = any;
interface Decl { file: string; node: Node; doc: string; text: (n: Node) => string; docAt: (n: Node) => string }

const tidy = (s: string) => s.replace(/\s+/g, " ").replace(/^\| /, "").trim();
const named = (n: Node): string | undefined => n?.type === "Identifier" ? n.name : undefined;
const literals = (n: Node): string[] => n.type === "TSUnionType" ? n.types.flatMap(literals) : n.type === "TSLiteralType" ? [String(n.literal.value)] : [];

export function readApi(src: string): Api {
  // By "file name", because two files may have a private type with the same name.
  const decls = new Map<string, Decl>();
  const types = new Map<string, Decl>();
  const files = readdirSync(src, { recursive: true, encoding: "utf8" }).map((f) => f.replaceAll("\\", "/")).filter((f) => /\.tsx?$/.test(f) && !/locales|test-setup|enhance/.test(f));
  const exported = new Map<string, string>(); // name → file
  const imports = new Map<string, string>();
  const passedOn = new Map<string, string>(); // export { name } from "./file"

  const resolve = (from: string, to: string) => {
    const path = posix.join(posix.dirname(from || "."), to);
    return files.find((f) => f.replace(/\.tsx?$/, "") === path) ?? path;
  };
  for (const file of files) {
    const code = readFileSync(join(src, file), "utf8").replaceAll("\r\n", "\n");
    const { program, comments } = parseSync(file, code) as Node;
    if (file === "index.ts") {
      for (const n of program.body) for (const s of n.specifiers ?? []) exported.set(s.exported.name, resolve("", n.source.value));
      continue;
    }
    for (const n of program.body) {
      if (n.type === "ImportDeclaration" && n.source.value.startsWith(".")) for (const s of n.specifiers) imports.set(`${file} ${s.local.name}`, resolve(file, n.source.value));
      if (n.type === "ExportNamedDeclaration" && n.source) for (const s of n.specifiers) passedOn.set(`${file} ${s.exported.name}`, resolve(file, n.source.value));
    }
    const docs = comments.filter((c: Node) => c.type === "Block" && c.value.startsWith("*"));
    const text = (n: Node) => code.slice(n.start, n.end);
    const docAt = (n: Node) => {
      const c = docs.findLast((d: Node) => d.end <= n.start && /^\s*$/.test(code.slice(d.end, n.start)));
      return c ? c.value.slice(1).split("\n").map((l: string) => l.replace(/^\s*\* ?/, "")).join("\n").trim() : "";
    };
    for (const outer of program.body) {
      const node = outer.declaration ?? outer;
      const doc = docAt(outer);
      if (node.type === "TSInterfaceDeclaration" || node.type === "TSTypeAliasDeclaration") types.set(`${file} ${node.id.name}`, { file, node, doc, text, docAt });
      else if ((node.type === "FunctionDeclaration" || node.type === "TSDeclareFunction") && node.id) {
        // Overloads: the first one has the docs.
        const id = `${file} ${node.id.name}`;
        if (!decls.has(id)) decls.set(id, { file, node, doc, text, docAt });
      } else if (node.type === "VariableDeclaration") {
        for (const d of node.declarations) if (named(d.id)) decls.set(`${file} ${d.id.name}`, { file, node: d, doc, text, docAt });
      }
    }
  }

  /** "ButtonSize" says little in a table: shows the words it stands for. */
  const spelled = (written: string, file: string): string => written.replace(/(?<![\w."<])[A-Z]\w+(?![\w<"(:])/g, (name) => {
    const decl = types.get(`${file} ${name}`) ?? types.get(`${imports.get(`${file} ${name}`)} ${name}`);
    const arms: Node[] = decl?.node.typeAnnotation?.types ?? [decl?.node.typeAnnotation];
    const words = arms.map((arm) => !decl || !arm ? "" : literals(arm).length ? decl.text(arm) : named(arm.typeName) ? spelled(named(arm.typeName)!, decl.file) : "");
    return words.every((w) => /^["\d]/.test(w)) ? words.join(" | ") : name;
  });

  /** Every field of a type that the library wrote itself, and the element it extends. */
  function fields(type: Node, from: Decl, out: { members: Map<string, ApiMember>; element?: string }): void {
    if (!type) return;
    const add = (list: Node[], at: Decl) => {
      for (const m of list) {
        if (m.type !== "TSPropertySignature" && m.type !== "TSMethodSignature") continue;
        const name = m.key.name ?? m.key.value;
        const written = spelled(m.typeAnnotation ? tidy(at.text(m.typeAnnotation.typeAnnotation)) : tidy(at.text(m)).replace(/^\w+\??/, ""), at.file);
        if (written === "never" || written === "undefined") continue;
        const doc = at.docAt(m);
        const old = out.members.get(name);
        if (!old) out.members.set(name, { name, type: written, optional: !!m.optional, doc });
        else {
          // Functions need brackets once there is another type beside them.
          const alone = (t: string) => t.includes("=>") && !t.startsWith("((") ? `(${t})` : t;
          const parts = new Set([...old.type.split(/ \| (?![^({]*[)}])/), ...written.split(/ \| (?![^({]*[)}])/)].map(alone));
          if (old.type !== written) old.type = [...parts].join(" | ").replace(/\b(false \| true|true \| false)\b/, "boolean");
          old.optional ||= !!m.optional;
          old.doc ||= doc;
        }
      }
    };
    const without = (keys: string[], inner: Node) => {
      const part: typeof out = { members: new Map(), element: out.element };
      fields(inner, from, part);
      for (const key of keys) part.members.delete(key);
      out.element = part.element;
      for (const [k, v] of part.members) if (!out.members.has(k)) out.members.set(k, v);
    };
    switch (type.type) {
      case "TSTypeLiteral": return add(type.members, from);
      case "TSInterfaceBody": return add(type.body, from);
      case "TSParenthesizedType": return fields(type.typeAnnotation, from, out);
      case "TSIntersectionType": for (const t of type.types) fields(t, from, out); return;
      case "TSUnionType": {
        const arms = type.types.map((t: Node) => {
          const arm: typeof out = { members: new Map() };
          fields(t, from, arm);
          return arm;
        }).filter((arm: typeof out) => arm.members.size || arm.element);
        for (const t of type.types) fields(t, from, out);
        // What only one form has, like the href of a button that is a link, can be left out.
        for (const [name, m] of out.members) if (arms.some((a: typeof out) => a.members.has(name)) && !arms.every((a: typeof out) => a.members.has(name))) m.optional = true;
        return;
      }
      case "TSTypeReference":
      case "TSInterfaceHeritage":
      case "TSExpressionWithTypeArguments": {
        const name = named(type.typeName ?? type.expression) ?? "";
        const args: Node[] = (type.typeArguments ?? type.typeParameters)?.params ?? [];
        if (name === "Omit") return without(literals(args[1]), args[0]);
        if (name === "Partial" || name === "Pick") return fields(args[0], from, out);
        if (/^ComponentProps|^HTMLAttributes/.test(name)) { out.element ??= literals(args[0] ?? {})[0]; return; }
        const decl = types.get(`${from.file} ${name}`) ?? types.get(`${imports.get(`${from.file} ${name}`)} ${name}`);
        if (!decl) return;
        for (const base of decl.node.extends ?? []) fields(base, decl, out);
        fields(decl.node.body ?? decl.node.typeAnnotation, decl, out);
      }
    }
  }
  const defaultsOf = (pattern: Node, d: Decl) => {
    const found = new Map<string, string>();
    for (const p of pattern?.properties ?? []) if (p.value?.type === "AssignmentPattern") found.set(p.key.name, tidy(d.text(p.value.right)));
    return found;
  };

  const api: Api = {};
  for (const [name, entry] of exported) {
    let file = entry;
    while (passedOn.has(`${file} ${name}`)) file = passedOn.get(`${file} ${name}`)!;
    const type = types.get(`${file} ${name}`);
    const decl = decls.get(`${file} ${name}`);
    if (decl) {
      const fn = /Function/.test(decl.node.type) ? decl.node : /Function/.test(decl.node.init?.type) ? decl.node.init : undefined;
      if (fn && /^[A-Z]/.test(name)) {
        const param = fn.params[0];
        const out: { members: Map<string, ApiMember>; element?: string } = { members: new Map() };
        fields(param?.typeAnnotation?.typeAnnotation, decl, out);
        let defaults = defaultsOf(param, decl);
        // Some take `props` whole and take it apart on the first lines.
        if (!defaults.size) {
          for (const s of fn.body?.body ?? []) {
            for (const d of s.declarations ?? []) if (named(d.init) === named(param)) defaults = new Map([...defaults, ...defaultsOf(d.id, decl)]);
          }
        }
        for (const [key, value] of defaults) { const m = out.members.get(key); if (m && value.length < 40) m.default = value; }
        api[name] = { kind: "component", doc: decl.doc, members: [...out.members.values()], element: out.element };
      } else if (fn) {
        const end = fn.returnType ? fn.returnType.end : fn.body ? fn.body.start : fn.end;
        const start = (fn.typeParameters ?? fn.params[0])?.start;
        const head = start === undefined ? "()" : decl.text({ start, end }).replace(/\s*=>\s*$/, "");
        api[name] = { kind: "function", doc: decl.doc, signature: tidy(name + (fn.typeParameters || start === undefined ? head : `(${head}`)) };
      } else {
        const annotation = decl.node.id.typeAnnotation;
        api[name] = { kind: "value", doc: decl.doc, signature: annotation ? tidy(decl.text(annotation)).replace(/^: /, "") : undefined };
      }
    } else if (type) {
      const out = { members: new Map<string, ApiMember>() };
      const body = type.node.body ?? type.node.typeAnnotation;
      // A union of objects keeps its fields; a union of words is shown as it is.
      for (const base of type.node.extends ?? []) fields(base, type, out);
      fields(body, type, out);
      api[name] = out.members.size
        ? { kind: "type", doc: type.doc, members: [...out.members.values()] }
        : { kind: "type", doc: type.doc, signature: tidy(type.text(body)) };
    }
  }
  return api;
}
