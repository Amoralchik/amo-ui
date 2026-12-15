import { Button, CodeBlock, Text } from "amo-ui";
import { version } from "../../../package.json";
import { COMPONENTS, GROUPS } from "../components";
import { WithList } from "../ComponentPage";
import { copyLibraryPrompt } from "../CopyPage";
import { installCommand } from "../markdown";
import { Rich } from "../Rich";

const START = `import "amo-ui/styles.css";
import "amo-ui/fonts.css"; // optional: Archivo and JetBrains Mono
import { Button } from "amo-ui";

<Button variant="accent" arrow>Deploy</Button>`;

const firstSentence = (s: string) => /^.*?\.(?=\s|$)/.exec(s)?.[0] ?? s;

/** Every component, and how to start. */
export function Components() {
  return (
    <WithList>
      <div className="d-doc">
        <header className="d-doc__head">
          <div>
            <p className="amo-label">{COMPONENTS.length} pages</p>
            <h1>Components</h1>
          </div>
          <div className="d-doc__tools"><Button size="sm" variant="ink" onClick={copyLibraryPrompt}>Copy prompt</Button></div>
          <p className="amo-lead">Each page has a running example, its code, what goes inside what, and every prop. “Copy prompt” gives the same to your AI agent: the whole library from here, one component from its page.</p>
        </header>
        <section className="d-part" aria-labelledby="start-h">
          <h2 id="start-h">Start</h2>
          <CodeBlock label="Terminal" code={installCommand(version)} />
          <CodeBlock label="main.tsx" code={START} />
          <Text tone="ink-2"><Rich>The [setup guides](https://github.com/Amoralchik/amo-ui/blob/master/docs/guides/README.md) cover Vite, Next.js, Tailwind and plain HTML.</Rich></Text>
        </section>
        {GROUPS.map((g) => (
          <section key={g.title} className="d-part" aria-labelledby={`g-${g.title}`}>
            <h2 id={`g-${g.title}`}>{g.title}</h2>
            <ul className="d-index">
              {g.components.map((c) => (
                <li key={c.slug}><a href={`#/components/${c.slug}`}>{c.name}</a><p><Rich>{firstSentence(c.lede)}</Rich></p></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </WithList>
  );
}
