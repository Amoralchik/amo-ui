import type { ComponentGroup } from "./types";

export const typography: ComponentGroup = {
  title: "Typography",
  components: [
    {
      slug: "text",
      name: "Text",
      lede: "Every type style in one component, from poster-sized display to 11px mono.",
      example: { demo: "typography/TextVariants", layout: "block" },
      usage: `import { Text } from "amo-ui";

<Text variant="h3" as="h2">Server pulse</Text>
<Text tone="ink-2">Counted since midnight.</Text>
<Text variant="label">Build 10.0.4</Text>`,
      parts: `Text
  Hl, Mark, Kbd or plain text`,
      notes: ["`variant` is the look and `as` the element. Choose `as` for the outline of the page, not for the size."],
      api: ["Text"],
    },
    {
      slug: "heading",
      name: "Heading",
      lede: "A heading whose level and size go together. For another size, use Text with `as`.",
      example: { demo: "typography/HeadingDemo", layout: "block" },
      usage: `import { Heading } from "amo-ui";

<Heading level={2}>Server pulse</Heading>`,
      parts: `Heading
  Hl or plain text`,
      api: ["Heading"],
    },
    {
      slug: "highlight",
      name: "Highlight",
      lede: "Puts the accent on one word of a headline with Hl, or marks a value in a sentence with Mark.",
      example: { demo: "typography/HighlightDemo", layout: "block" },
      usage: `import { Hl, Mark, Text } from "amo-ui";

<Text variant="h2">Total <Hl>neural</Hl> dominance</Text>
<Text>Answers in <Mark>0.001ms</Mark>.</Text>`,
      parts: `Text or Heading
  Hl — one word per headline
  Mark`,
      variations: [
        { title: "Slab", demo: "marks/Slab", layout: "block", note: "`variant=\"slab\"` sets the word on a slanted block of the accent." },
        { title: "Block", demo: "typography/BlockTitle", layout: "block", note: "`variant=\"block\"` sets ink letters on an upright block of the accent. Wrap a whole title in it: a long one gets a block on every line." },
      ],
      api: ["Hl", "Mark"],
    },
    {
      slug: "link",
      name: "Link",
      lede: "A text link. Its arrow tells where it goes: → stays on the site, ↗ leaves it.",
      example: { demo: "primitives/Links" },
      usage: `import { Link } from "amo-ui";

<Link href="/work" kind="arrow">See the work</Link>
<Link href="https://github.com/Amoralchik" target="_blank">GitHub</Link>`,
      parts: `Link
  text`,
      notes: ["`target=\"_blank\"` adds ↗ and `rel=\"noopener noreferrer\"`.", "Links in the app go through the router you set on [AmoProvider](#/components/amo-provider)."],
      api: ["Link"],
    },
    {
      slug: "kbd",
      name: "Kbd",
      lede: "A keycap, for shortcuts in text.",
      example: { demo: "primitives/Keys" },
      usage: `import { Kbd } from "amo-ui";

<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>`,
      parts: `Kbd
  one key`,
      api: ["Kbd"],
    },
    {
      slug: "truncate",
      name: "Truncate",
      lede: "Cuts text to its box and shows all of it in a tooltip, only when something is missing.",
      example: { demo: "feedback/Truncated", layout: "block" },
      usage: `import { Truncate } from "amo-ui";

<Truncate lines={2}>{member.bio}</Truncate>`,
      parts: `Truncate
  text`,
      notes: ["Screen readers always get the full text.", "In a table cell set a `maxWidth`, because cells grow with their text.", "In long lists set `focusable={false}`, or every cut line is a tab stop."],
      api: ["Truncate"],
    },
  ],
};

export const actions: ComponentGroup = {
  title: "Actions",
  components: [
    {
      slug: "button",
      name: "Button",
      lede: "Does something when pressed, or leads somewhere when it has an `href`. Use one accent button per view: it is the primary action.",
      example: { demo: "button/Variants" },
      usage: `import { Button } from "amo-ui";

<Button variant="accent" onClick={deploy}>Deploy</Button>
<Button href="/docs" arrow>Read the docs</Button>`,
      parts: `Button — a <button>, or an <a> with href
  text, an icon, a Badge or a Spinner`,
      variations: [
        { title: "Sizes", demo: "button/Sizes" },
        { title: "Busy and disabled", demo: "button/States", note: "`busy` shows a blinking cursor and sets `aria-busy`. It doesn't block clicks by itself." },
        { title: "Full width", demo: "button/Block", layout: "block" },
      ],
      notes: [
        "It is `type=\"button\"` by default. In a form, write `type=\"submit\"`.",
        "`variant=\"soft\"` is a quiet fill for secondary actions, such as Save as draft beside the accent button. Its text names it; the fill is too light to be a boundary on its own, so don't use it for a button without text.",
        "For an icon alone, use [IconButton](#/components/icon-button).",
      ],
      api: ["Button"],
    },
    {
      slug: "icon-button",
      name: "IconButton",
      lede: "A square or round button with only an icon. Its `label` is required: screen readers say it, and the tooltip shows it.",
      example: { demo: "button/IconButtons" },
      usage: `import { IconButton } from "amo-ui";

<IconButton label="Close" icon="✕" onClick={close} />`,
      parts: `IconButton
  icon — a glyph or an <svg>`,
      notes: ["Wrap an arrow in `<span className=\"amo-mirror\">`, so that it flips in right-to-left text."],
      api: ["IconButton"],
    },
    {
      slug: "button-group",
      name: "ButtonGroup",
      lede: "Buttons joined into one strip. Give it an `aria-label`.",
      example: { demo: "button/Group" },
      usage: `import { Button, ButtonGroup } from "amo-ui";

<ButtonGroup aria-label="Zoom">
  <Button size="sm">−</Button>
  <Button size="sm">+</Button>
</ButtonGroup>`,
      parts: `ButtonGroup
  Button
  Button`,
      notes: ["To choose one of several values, [Segmented](#/components/segmented) and [ToggleGroup](#/components/toggle-group) bring the state and the arrow keys."],
      api: ["ButtonGroup"],
    },
    {
      slug: "toggle",
      name: "Toggle",
      lede: "A button that stays on, like bold in an editor.",
      example: { demo: "display/ToggleDemo" },
      usage: `import { Toggle } from "amo-ui";

<Toggle aria-label="Bold" pressed={bold} onPressedChange={setBold}><b>B</b></Toggle>`,
      parts: `Toggle
  text or an icon`,
      notes: ["With only an icon it needs an `aria-label`.", "For a setting, use [Switch](#/components/switch)."],
      api: ["Toggle"],
    },
    {
      slug: "toggle-group",
      name: "ToggleGroup",
      lede: "Toggles that belong together: one at a time, or several.",
      example: { demo: "display/ToggleGroupDemo", layout: "block" },
      usage: `import { ToggleGroup } from "amo-ui";

<ToggleGroup
  type="single"
  required
  label="Range"
  defaultValue="7d"
  items={[{ value: "24h", label: "24h" }, { value: "7d", label: "7d" }]}
/>`,
      parts: `ToggleGroup
  items`,
      variations: [{ title: "Pills and a limit", demo: "display/TogglePills", layout: "block", note: "`variant=\"pills\"` wraps onto more lines. At `max` the other buttons are off, and a line says why." }],
      notes: ["One tab stop; the arrow keys move inside.", "`single` can be empty unless it is `required`.", "For a choice that a form submits, use [Segmented](#/components/segmented)."],
      api: ["ToggleGroup", "ToggleGroupItem"],
    },
  ],
};
