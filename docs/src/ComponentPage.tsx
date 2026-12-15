import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Container, CodeBlock, Hl, Sheet } from "amo-ui";
import api from "virtual:amo-api";
import type { ApiEntry } from "../build/api";
import { COMPONENTS, GROUPS, type ComponentDoc } from "./components";
import { CopyPage } from "./CopyPage";
import { Code, Demo } from "./Demo";
import { defaultOf, passesOn, prose } from "./markdown";
import { Rich } from "./Rich";

const href = (slug: string, anchor?: string) => `#/components/${slug}${anchor ? `/${anchor}` : ""}`;
const anchorOf = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---------- the list of components, at the side or in a sheet ---------- */
function List({ current, onPick }: { current?: string; onPick?: () => void }) {
  const here = useRef<HTMLAnchorElement>(null);
  // Scrolls the list, never the page.
  useEffect(() => {
    const link = here.current, box = link?.closest<HTMLElement>(".d-side, .amo-sheet__body");
    if (link && box) box.scrollTop = link.offsetTop - box.clientHeight / 3;
  }, []);
  return (
    <ul className="d-list">
      <li><a href="#/components" aria-current={current ? undefined : "page"} onClick={onPick}>All components</a></li>
      {GROUPS.map((g) => (
        <li key={g.title}>
          <p className="amo-micro">{g.title}</p>
          <ul>
            {g.components.map((c) => (
              <li key={c.slug}>
                <a ref={c.slug === current ? here : undefined} href={href(c.slug)} aria-current={c.slug === current ? "page" : undefined} onClick={onPick}>{c.name}</a>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** The list beside a page. On small screens a button opens it. */
export function WithList({ current, aside, children }: { current?: string; aside?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Container className="d-comp">
      <nav className="d-side" aria-label="Components"><List key={current} current={current} /></nav>
      <div className="d-comp__main">
        <Button size="sm" className="d-comp__menu" aria-haspopup="dialog" onClick={() => setOpen(true)}>All components</Button>
        {children}
      </div>
      {aside}
      <Sheet open={open} onOpenChange={setOpen} side="start" size={320} label="AMO/UI" title="Components">
        <nav aria-label="Components"><List current={current} onPick={() => setOpen(false)} /></nav>
      </Sheet>
    </Container>
  );
}

/* ---------- "On this page", with the part on screen marked ---------- */
type Entry = [id: string, label: string, sub?: boolean];
function OnThisPage({ slug, entries }: { slug: string; entries: Entry[] }) {
  const [active, setActive] = useState(entries[0]?.[0]);
  useEffect(() => {
    const read = () => {
      const passed = entries.filter(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < innerHeight / 3);
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      setActive((atEnd ? entries.at(-1) : passed.at(-1) ?? entries[0])?.[0]);
    };
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, [entries]);
  return (
    <nav className="d-onpage" aria-labelledby="d-onpage-h">
      <p className="amo-micro" id="d-onpage-h">On this page</p>
      <ul>
        {entries.map(([id, label, sub]) => (
          <li key={id} data-sub={sub || undefined}><a href={href(slug, id)} aria-current={id === active ? "location" : undefined}>{label}</a></li>
        ))}
      </ul>
    </nav>
  );
}

/* ---------- API reference, from the source ---------- */
function Api({ name, entry, lead }: { name: string; entry: ApiEntry; lead: boolean }) {
  const text = prose(entry.doc);
  return (
    <section className="d-api-entry" aria-labelledby={`api-${name}`}>
      <h3 id={`api-${name}`}><code>{name}</code> <span className="amo-micro">{entry.kind}</span></h3>
      {/* The page opens with what its own component is. */}
      {text && !lead && <p className="amo-body"><Rich>{text}</Rich></p>}
      {entry.signature && <CodeBlock code={entry.signature} copy={false} />}
      {!!entry.members?.length && (
        <div className="d-api-wrap" role="region" aria-labelledby={`api-${name}`} tabIndex={0}>
          <table className="d-api">
            <thead><tr><th>{entry.kind === "component" ? "Prop" : "Field"}</th><th>Type</th><th>Description</th></tr></thead>
            <tbody>
              {entry.members.map((m) => (
                <tr key={m.name}>
                  <td><code>{m.name}</code>{!m.optional && entry.kind === "component" && <span className="amo-micro d-api__need">Required</span>}</td>
                  <td><code>{m.type}</code></td>
                  <td><Rich>{[prose(m.doc), defaultOf(m).replace(/^Default (.+)\.$/, "Default `$1`.")].filter(Boolean).join(" ")}</Rich></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {passesOn(entry) && <p className="amo-body d-api__rest"><Rich>{passesOn(entry)}</Rich></p>}
    </section>
  );
}

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section className="d-part" id={id} aria-labelledby={`${id}-h`}><h2 id={`${id}-h`}>{title}</h2>{children}</section>;
}

export function ComponentPage({ doc }: { doc: ComponentDoc }) {
  const at = COMPONENTS.indexOf(doc);
  const before = COMPONENTS[at - 1], after = COMPONENTS[at + 1];
  const group = GROUPS.find((g) => g.components.includes(doc))!;
  const variations = (doc.variations ?? []).map((v) => ({ ...v, id: anchorOf(v.title) }));
  const [entries] = useState<Entry[]>(() => [
    ["example", "Example"],
    ["usage", "Usage"],
    ["composition", "Composition"],
    ...(variations.length ? [["variations", "Variations"] as Entry, ...variations.map((v): Entry => [v.id, v.title, true])] : []),
    ...(doc.notes ? [["notes", "Good to know"] as Entry] : []),
    ["api", "API reference"],
  ]);
  const step = (to: ComponentDoc | undefined, label: string, glyph: string) => to && (
    <a className="amo-btn amo-btn--sm amo-icon-btn" href={href(to.slug)} aria-label={`${label}: ${to.name}`} title={to.name}><span className="amo-mirror" aria-hidden="true">{glyph}</span></a>
  );
  return (
    <WithList current={doc.slug} aside={<OnThisPage slug={doc.slug} entries={entries} />}>
      <article className="d-doc">
        <header className="d-doc__head">
          <div>
            <p className="amo-label">{group.title}</p>
            <h1><Hl variant="block">{doc.name}</Hl></h1>
          </div>
          <div className="d-doc__tools">
            <CopyPage doc={doc} />
            {step(before, "Previous", "←")}
            {step(after, "Next", "→")}
          </div>
          <p className="amo-lead"><Rich>{doc.lede}</Rich></p>
        </header>

        <section id="example" className="d-part" aria-label="Example">
          <Demo name={doc.example.demo} layout={doc.example.layout} surface={doc.example.surface} />
        </section>

        <Part id="usage" title="Usage"><Code code={doc.usage} /></Part>

        <Part id="composition" title="Composition"><CodeBlock code={doc.parts} label="What goes where" copy={false} /></Part>

        {variations.length > 0 && (
          <Part id="variations" title="Variations">
            {variations.map((v) => (
              <section key={v.id} id={v.id} className="d-variation" aria-labelledby={`${v.id}-h`}>
                <h3 id={`${v.id}-h`}>{v.title}</h3>
                {v.note && <p className="amo-body"><Rich>{v.note}</Rich></p>}
                <Demo name={v.demo} layout={v.layout} surface={v.surface} />
              </section>
            ))}
          </Part>
        )}

        {doc.notes && (
          <Part id="notes" title="Good to know">
            <ul className="d-notes">{doc.notes.map((n) => <li key={n}><Rich>{n}</Rich></li>)}</ul>
          </Part>
        )}

        <Part id="api" title="API reference">
          {doc.api.map((name, i) => api[name] && <Api key={name} name={name} entry={api[name]} lead={i === 0} />)}
        </Part>

        <nav className="d-steps" aria-label="More components">
          {before && <a href={href(before.slug)}><span className="amo-micro"><span className="amo-mirror" aria-hidden="true">←</span> Previous</span>{before.name}</a>}
          {after && <a href={href(after.slug)} data-next><span className="amo-micro">Next <span className="amo-mirror" aria-hidden="true">→</span></span>{after.name}</a>}
        </nav>
      </article>
    </WithList>
  );
}
