import type { ComponentGroup } from "./types";

export const forms: ComponentGroup = {
  title: "Forms",
  components: [
    {
      slug: "field",
      name: "Field",
      lede: "Label, hint and error for one control. It connects them, so screen readers read them together.",
      example: { demo: "forms/FieldDemo", layout: "grid" },
      usage: `import { Field, Input } from "amo-ui";

<Field label="Call sign" hint="3–12 characters." error={error} required>
  <Input name="sign" />
</Field>`,
      parts: `Field
  label, note
  one control — Input, Select, DatePicker, Combobox…
  hint, or error`,
      variations: [
        { title: "Fieldset", demo: "forms/FieldsetDemo", note: "A name for a group of checkboxes or radios." },
        { title: "A whole form", demo: "forms/DeployForm", layout: "block", surface: "grid-paper" },
      ],
      notes: [
        "The control gets `id`, `name`, `aria-describedby`, `aria-invalid` and `required` by itself.",
        "Rules on the control (`required`, `minLength`, `type=\"email\"`, `min`) and `validate` are checked by the Field. It says what is wrong in the app's words, not the browser's. See [Form](#/components/form).",
        "The root gets `data-touched` once focus has left it, and `data-dirty` while the value differs from the first one.",
        "`useField()` gives the same to a control of your own.",
      ],
      api: ["Field", "Fieldset", "useField", "FieldValidate"],
    },
    {
      slug: "form",
      name: "Form",
      lede: "A form that checks its fields before it sends. Each field says what is wrong, in the page's language.",
      example: { demo: "forms/FormDemo", layout: "block" },
      usage: `import { Button, Field, Form, Input } from "amo-ui";

<Form onValues={save} errors={serverErrors} validateOn="blur">
  <Field label="Call sign" name="callsign">
    <Input required minLength={3} />
  </Field>
  <Field label="Again" name="again" validate={(v, values) => v !== values.callsign && "They differ."}>
    <Input />
  </Field>
  <Button type="submit">Save</Button>
</Form>`,
      parts: `Form
  Field — one per value, with a name
  Button type="submit"`,
      notes: [
        "Nothing is sent while a field is wrong. Each one shows why, and focus goes to the first. The browser's own bubbles stay off.",
        "Fields check on submit, or on `validateOn` `\"blur\"` or `\"change\"`. Once a field shows an error, it checks on every change, so the message goes when the value is right.",
        "`onValues` gets the values by name and keeps the page. Without it, `onSubmit` or a React `action` run as usual, but only when every field is right.",
        "`errors` takes the server's answer by name. Each stays until the user changes that field.",
        "A SelectMenu, Combobox or picker inside a Field gets the name for its hidden input, and `required` works on it.",
      ],
      api: ["Form", "FormValues", "ValidateOn"],
    },
    {
      slug: "input",
      name: "Input",
      lede: "A one-line text field. It takes everything an `<input>` takes.",
      example: { demo: "forms/InputDemo", layout: "grid" },
      usage: `import { Field, Input } from "amo-ui";

<Field label="Email">
  <Input type="email" name="email" autoComplete="email" />
</Field>`,
      parts: `Field
  Input`,
      api: ["Input"],
    },
    {
      slug: "input-group",
      name: "InputGroup",
      lede: "An input with a prefix, a suffix or a button attached.",
      example: { demo: "forms/InputGroupDemo", layout: "grid" },
      usage: `import { Field, Input, InputAddon, InputGroup } from "amo-ui";

<Field label="Webhook">
  <InputGroup>
    <InputAddon>https://</InputAddon>
    <Input placeholder="example.com/hook" />
  </InputGroup>
</Field>`,
      parts: `Field
  InputGroup
    InputAddon
    Input
    Button`,
      api: ["InputGroup", "InputAddon"],
    },
    {
      slug: "textarea",
      name: "Textarea",
      lede: "A text field with several lines.",
      example: { demo: "forms/TextareaDemo", layout: "block" },
      usage: `import { Field, Textarea } from "amo-ui";

<Field label="Notes">
  <Textarea rows={4} name="notes" />
</Field>`,
      parts: `Field
  Textarea`,
      notes: ["For chat, [Composer](#/components/composer) grows with its text and sends on Enter."],
      api: ["Textarea"],
    },
    {
      slug: "select",
      name: "Select",
      lede: "The native `<select>` with a square chevron. The simplest choice for a list of plain texts.",
      example: { demo: "forms/SelectNative", layout: "grid" },
      usage: `import { Field, Select } from "amo-ui";

<Field label="Role">
  <Select name="role" options={["Member", "Moderator", "Admin"]} />
</Field>`,
      parts: `Field
  Select
    options — or <option> elements`,
      notes: ["The list itself is the browser's, so it works well on phones.", "For descriptions under the options, use [SelectMenu](#/components/select-menu)."],
      api: ["Select"],
    },
    {
      slug: "select-menu",
      name: "SelectMenu",
      lede: "A select with its own list, for options with descriptions or rich labels.",
      example: { demo: "forms/SelectMenuDemo", layout: "block" },
      usage: `import { Field, SelectMenu } from "amo-ui";

<Field label="Range">
  <SelectMenu
    name="range"
    defaultValue="7d"
    options={[
      { value: "24h", label: "Last 24 hours", description: "Hourly" },
      { value: "7d", label: "Last 7 days", description: "Daily" },
    ]}
  />
</Field>`,
      parts: `Field
  SelectMenu
    options
    group — a heading and its options
    separator`,
      variations: [
        { title: "Groups", demo: "forms/SelectMenuGroupsDemo", layout: "block", note: "`{ type: \"group\", label, options }` puts options under a heading, `{ type: \"separator\" }` draws a line. The keyboard and typing a name skip both." },
      ],
      notes: ["Keys work as in a native select: arrows, Home, End, typing a name, Enter and Esc.", "It is typed: `SelectMenu<Range>` only accepts your union.", "For a list to search, see [Combobox](#/components/combobox) and [SearchList](#/components/search-list). A Combobox takes plain options, without groups."],
      api: ["SelectMenu", "ListOption", "ListGroup", "ListSeparator"],
    },
    {
      slug: "combobox",
      name: "Combobox",
      lede: "A text field that filters a list. For more options than a user wants to scroll through.",
      example: { demo: "forms/ComboboxDemo", layout: "block" },
      usage: `import { Combobox, Field } from "amo-ui";

<Field label="Channel">
  <Combobox
    options={channels.map((c) => ({ value: c.id, label: c.name }))}
    value={channel}
    onValueChange={setChannel}
  />
</Field>`,
      parts: `Field
  Combobox
    options`,
      notes: ["Enter picks. Esc closes the list, then clears the text.", "Give an option `textValue` when its `label` is not a string.", "Which one: [SelectMenu](#/components/select-menu) for a short list in a form. [Combobox](#/components/combobox) for a form field with a long list, where the field itself takes the typing. [SearchList](#/components/search-list) in a Popover behind a button, for a long list that is loaded or grouped, or where a pick runs an action."],
      api: ["Combobox", "ListOption"],
    },
    {
      slug: "checkbox",
      name: "Checkbox",
      lede: "Turns something on or off, or picks any number from a group.",
      example: { demo: "forms/CheckboxDemo" },
      usage: `import { Checkbox } from "amo-ui";

<Checkbox label="Send a weekly digest" name="digest" defaultChecked />`,
      parts: `Fieldset — for a group
  Checkbox
  Checkbox`,
      notes: [
        "`indeterminate` is for \"some of them\".",
        "Without `label` it is the checkbox alone, with no `<label>` around it, so it can sit in a label of yours, such as a whole row. Name it with that label or `aria-label`.",
      ],
      api: ["Checkbox", "Fieldset"],
    },
    {
      slug: "radio",
      name: "Radio",
      lede: "Picks one of a few options that should all be visible.",
      example: { demo: "forms/RadioDemo" },
      usage: `import { Fieldset, Radio } from "amo-ui";

<Fieldset legend="Keep messages for">
  <Radio name="keep" value="30" label="30 days" defaultChecked />
  <Radio name="keep" value="90" label="90 days" />
</Fieldset>`,
      parts: `Fieldset
  Radio — all with the same name
  Radio`,
      api: ["Radio", "Fieldset"],
    },
    {
      slug: "switch",
      name: "Switch",
      lede: "A setting that applies at once. In a form with a Save button, use a Checkbox.",
      example: { demo: "forms/Switches", layout: "stack" },
      usage: `import { Switch } from "amo-ui";

<Switch label="Public leaderboard" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} />`,
      parts: `Switch
  label`,
      notes: ["It is a real checkbox with `role=\"switch\"`. `showState={false}` hides ON and OFF."],
      api: ["Switch"],
    },
    {
      slug: "range",
      name: "Range",
      lede: "A slider for a number where the exact value matters less.",
      example: { demo: "forms/Ranges", layout: "grid" },
      usage: `import { Field, Range } from "amo-ui";

<Field label="Volume" note={volume + "%"}>
  <Range min={0} max={100} value={volume} onChange={(e) => setVolume(+e.target.value)} />
</Field>`,
      parts: `Field
  Range`,
      api: ["Range"],
    },
    {
      slug: "segmented",
      name: "Segmented",
      lede: "Picks one of a few short values, in one strip. Made of native radios, so forms submit it.",
      example: { demo: "forms/SegmentedDemo" },
      usage: `import { Segmented } from "amo-ui";

<Segmented
  aria-label="Period"
  value={period}
  onChange={setPeriod}
  options={[{ value: "24h", label: "24H" }, { value: "7d", label: "7D" }]}
/>`,
      parts: `Segmented
  options`,
      notes: ["With five or more options use `variant=\"pills\"`: they wrap onto more lines on phones."],
      api: ["Segmented", "SegmentedOption"],
    },
    {
      slug: "input-otp",
      name: "InputOTP",
      lede: "Boxes for a one-time code, over one real input.",
      example: { demo: "dates/OTPDemo", layout: "block" },
      usage: `import { Field, InputOTP } from "amo-ui";

<Field label="Code from your app">
  <InputOTP groups={[3, 3]} onComplete={verify} />
</Field>`,
      parts: `Field
  InputOTP`,
      notes: ["Pasting, codes from text messages and Backspace work as in a plain field. `onComplete` fires when the last box fills."],
      api: ["InputOTP"],
    },
    {
      slug: "color-picker",
      name: "ColorPicker",
      lede: "A field that opens a color editor: a square, a hue strip and a hex field.",
      example: { demo: "forms/ColorPickerDemo", layout: "block" },
      usage: `import { ColorPicker, Field } from "amo-ui";

<Field label="Role color">
  <ColorPicker value={color} onChange={setColor} onChangeEnd={save} />
</Field>`,
      parts: `Field
  ColorPicker`,
      variations: [{ title: "ColorEditor", demo: "forms/ColorEditorDemo", layout: "block", note: "The editor alone, on the page." }],
      notes: ["`onChange` fires for every step of a drag, `onChangeEnd` once it is done. Save to a server in the second one.", "Arrow keys move one step, with Shift or the Page keys ten."],
      api: ["ColorPicker", "ColorEditor"],
    },
    {
      slug: "swatch",
      name: "Swatch",
      lede: "A small square of one color, or two.",
      example: { demo: "forms/SwatchDemo" },
      usage: `import { Swatch } from "amo-ui";

<span><Swatch color="#ff5a1f" /> Admin</span>`,
      parts: `Swatch`,
      notes: ["Screen readers skip it, unless it has a `label`."],
      api: ["Swatch"],
    },
    {
      slug: "unsaved-changes",
      name: "UnsavedChanges",
      lede: "One Save bar for all the forms of a page, and a question before changes are lost.",
      example: { demo: "forms/UnsavedDemo", layout: "block" },
      usage: `import { Field, Input, UnsavedChanges, useDirtySection, useDraft } from "amo-ui";

function General({ saved }) {
  const draft = useDraft(saved);
  const { ref } = useDirtySection({
    id: "general",
    label: "General",
    dirty: draft.dirty,
    save: async () => {
      const sent = draft.value;
      await api.save(sent);
      draft.commit(sent);
    },
    discard: draft.reset,
  });
  return (
    <section ref={ref}>
      <Field label="Name">
        <Input value={draft.value.name} onChange={(e) => draft.set({ name: e.target.value })} />
      </Field>
    </section>
  );
}

<UnsavedChanges><General saved={settings} /></UnsavedChanges>`,
      parts: `UnsavedChanges — around the page, brings the bar
  your section
    useDraft() — the state of its form
    useDirtySection() — reports it to the bar
  your section`,
      notes: [
        "Save goes through the sections in page order, stops at the first that fails and leaves the rest as they are.",
        "Closing the tab asks by itself. For links inside the app, `useNavigationBlock` takes a small hook for your router: the [setup guide](https://github.com/Amoralchik/amo-ui/blob/master/docs/guides/unsaved-changes.md) has one for React Router and one for Next.js.",
        "`manual` is for actions like posting a message: Save skips them, but leaving still asks.",
        "Call `release()` from `useUnsavedChanges()` before a save goes to another page.",
      ],
      api: ["UnsavedChanges", "useDirtySection", "DirtySectionOptions", "DirtySection", "useDraft", "Draft", "useUnsavedChanges", "UnsavedChangesState", "useUnsavedGuard", "UnsavedGuard"],
    },
    {
      slug: "save-bar",
      name: "SaveBar",
      lede: "A bar with Discard and Save that sticks to the bottom while there is something to save.",
      example: { demo: "forms/SaveBarDemo", layout: "block" },
      usage: `import { SaveBar, useDraft } from "amo-ui";

const draft = useDraft(saved);

<form onSubmit={save}>
  …
  <SaveBar open={draft.dirty} onDiscard={draft.reset} blockedReason={!draft.value.name && "Name it first."} />
</form>`,
      parts: `form
  fields
  SaveBar — last`,
      notes: ["Keep it mounted and change `open`: that is how screen readers hear of it.", "With several forms on a page, [UnsavedChanges](#/components/unsaved-changes) runs the bar for you."],
      api: ["SaveBar"],
    },
  ],
};

export const dates: ComponentGroup = {
  title: "Dates",
  components: [
    {
      slug: "calendar",
      name: "Calendar",
      lede: "A month to pick a day or a range from.",
      example: { demo: "dates/CalendarDemo", layout: "block" },
      usage: `import { Calendar } from "amo-ui";

<Calendar value={day} onChange={setDay} min={new Date()} />`,
      parts: `Calendar — one or two months`,
      notes: [
        "Arrow keys move a day or a week, Home and End to the ends of the week, Page Up and Page Down a month, with Shift a year. Enter picks.",
        "Dates are local calendar days. `toISODate()` and `parseISODate()` turn them into YYYY-MM-DD and back.",
      ],
      api: ["Calendar", "toISODate", "parseISODate"],
    },
    {
      slug: "date-picker",
      name: "DatePicker",
      lede: "A field that opens a calendar. Forms get YYYY-MM-DD.",
      example: { demo: "dates/DatePickerDemo", layout: "block" },
      usage: `import { DatePicker, Field } from "amo-ui";

<Field label="Starts on">
  <DatePicker name="start" value={day} onChange={setDay} clearable />
</Field>`,
      parts: `Field
  DatePicker`,
      api: ["DatePicker"],
    },
    {
      slug: "range-picker",
      name: "RangePicker",
      lede: "The date filter of a dashboard: presets that apply at once, and a calendar for any other range.",
      example: { demo: "dates/RangePickerDemo", layout: "block" },
      usage: `import { RangePicker, type RangeValue } from "amo-ui";

const [range, setRange] = useState<RangeValue>();

<RangePicker aria-label="Period" value={range} onChange={setRange} />`,
      parts: `RangePicker
  presets
  Calendar`,
      variations: [{ title: "Inline", demo: "dates/RangePickerInline", layout: "block", note: "`variant=\"inline\"` puts the presets on the page as pills, so the common ones take one click." }],
      notes: [
        "Save `preset` or `days` from the value instead of the dates, if the range should move with time.",
        "`rangeBounds(range, timeZone)` gives the moments it begins and ends, for a query: start <= time < end.",
        "With `allTime`, the value can be `ALL_TIME`: `from` and `to` are null, and TypeScript makes you handle it.",
      ],
      api: ["RangePicker", "RangePreset", "rangeBounds", "todayIn"],
    },
  ],
};
