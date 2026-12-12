import { useState, type ComponentType } from "react";
import { Button, cx } from "amo-ui";

// Every file in ./examples is both rendered and shown as source.
const modules = import.meta.glob<{ default: ComponentType }>("./examples/**/*.tsx", { eager: true });
const sources = import.meta.glob<string>("./examples/**/*.tsx", { eager: true, query: "?raw", import: "default" });

export interface DemoProps {
  /** Path under examples/, without extension: "button/Variants". */
  name: string;
  label?: string;
  layout?: "row" | "grid" | "stack" | "block";
  surface?: "paper" | "paper-2" | "grid-paper";
}

export function Demo({ name, label, layout = "row", surface = "paper" }: DemoProps) {
  const key = `./examples/${name}.tsx`;
  const Example = modules[key]?.default;
  const source = sources[key] ?? "";
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  if (!Example) return <p className="amo-field__error">Missing example: {name}</p>;

  const copy = async () => {
    try { await navigator.clipboard.writeText(source); setCopied("ok"); } catch { setCopied("fail"); }
    setTimeout(() => setCopied("idle"), 1400);
  };

  return (
    <div className="d-demo-wrap">
      {label && <p className="amo-label d-demo-label">{label}</p>}
      <div className={cx("d-demo", `d-demo--${layout}`, surface === "paper-2" && "d-demo--paper2", surface === "grid-paper" && "amo-grid-paper")}>
        <Example />
      </div>
      <details className="d-code">
        <summary className="amo-micro">
          <span>TSX</span>
          <Button size="sm" variant="ghost" className="d-copy" onClick={(e) => { e.preventDefault(); copy(); }}>
            {copied === "ok" ? "Copied" : copied === "fail" ? "Select + copy" : "Copy"}
          </Button>
        </summary>
        <pre><code>{source.trim()}</code></pre>
      </details>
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
