import { useState, type ComponentType } from "react";
import { CodeBlock, cx } from "amo-ui";
import type { Example } from "./components";

// Every file in ./examples is both rendered and shown as source.
const modules = import.meta.glob<{ default: ComponentType }>("./examples/**/*.tsx", { eager: true });
const sources = import.meta.glob<string>("./examples/**/*.tsx", { eager: true, query: "?raw", import: "default" });

/** Code of a demo, by its path under examples/, without extension: "button/Variants". */
export const demoSource = (name: string) => (sources[`./examples/${name}.tsx`] ?? "").replaceAll("\r\n", "\n").trim();

/** More lines than this start folded. */
const FOLD = 16;

/** Code with line numbers and a copy button. Long code is folded, but the button copies all of it. */
export function Code({ code, label = "TSX" }: { code: string; label?: string }) {
  const lines = code.split("\n").length;
  const [open, setOpen] = useState(lines <= FOLD);
  return (
    <div className={cx("d-code", !open && "is-folded")}>
      <CodeBlock label={label} code={code} numbered />
      {lines > FOLD && (
        <button type="button" className="d-code__more amo-label" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Show less" : `Show all ${lines} lines`}
        </button>
      )}
    </div>
  );
}

/** A running example with its code under it. */
export function Demo({ name, label, layout = "row", surface = "paper" }: Omit<Example, "demo"> & { name: string; label?: string }) {
  const Example = modules[`./examples/${name}.tsx`]?.default;
  if (!Example) return <p className="amo-field__error">Missing example: {name}</p>;
  return (
    <div className="d-demo-wrap">
      {label && <p className="amo-label d-demo-label">{label}</p>}
      <div className={cx("d-demo", `d-demo--${layout}`, surface === "paper-2" && "d-demo--paper2", surface === "grid-paper" && "amo-grid-paper")}>
        <Example />
      </div>
      <Code code={demoSource(name)} />
    </div>
  );
}

export interface ApiRow { prop: string; type?: string; note: string }
export function ApiTable({ rows, columns = ["Prop", "Type"] }: { rows: ApiRow[]; columns?: [string, string] }) {
  return (
    <div className="d-api-wrap">
      <table className="d-api">
        <thead><tr><th>{columns[0]}</th><th>{columns[1]}</th><th>Notes</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.prop}><td><code>{r.prop}</code></td><td><code>{r.type ?? "—"}</code></td><td>{r.note}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
