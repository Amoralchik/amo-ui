export type DemoLayout = "row" | "grid" | "stack" | "block";
export interface Example {
  /** Path under docs/src/examples/, without extension. */
  demo: string;
  layout?: DemoLayout;
  surface?: "paper" | "paper-2" | "grid-paper";
}
export interface Variation extends Example {
  title: string;
  note?: string;
}
/**
 * One page under #/components. Plain data without JSX: the page, the Markdown file and the prompt for AI agents are all
 * made from it. Texts take `code`, **bold** and [links](#/components/…).
 */
export interface ComponentDoc {
  slug: string;
  name: string;
  /** What it is and when to use it. The first sentence stands alone in lists. */
  lede: string;
  example: Example;
  /** Code with its import, ready to paste. */
  usage: string;
  /** What goes inside what: one part per line, indented by two spaces, with an optional " — note". */
  parts: string;
  variations?: Variation[];
  /** Behavior, keyboard and pitfalls. */
  notes?: string[];
  /** Exports for the API reference. Props and their texts come from the source. */
  api: string[];
}
export interface ComponentGroup {
  title: string;
  components: ComponentDoc[];
}
