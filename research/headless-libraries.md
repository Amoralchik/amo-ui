# Base UI, React Aria and Radix, compared with AMO/UI

Research note, 2026-12-15. Facts about the three libraries come from their docs and GitHub pages as
read that day. Gaps are marked "not verified". Facts about AMO/UI come from this repository (0.4.0).

## Summary

- **All three are headless.** They ship behaviour and ARIA wiring with no looks, and expect you to
  style them. AMO/UI is the opposite: a styled, CSS-first system whose components are thin wrappers
  over `amo-*` classes. So the useful question is not "which should we use" but "which ideas
  should we copy into our own hand-written code". AMO/UI keeps zero runtime dependencies. Adding
  any of these would undo that, so this note recommends ideas only.
- **Base UI** (MUI, plus people from Radix and Floating UI; v1.9.0, Oct 2026, stable since
  Dec 2025) is the closest model for AMO/UI. It has the richest styling hooks
  (`data-starting-style`, `--available-height`, `--transform-origin`), an `onOpenChange` that says
  *why* something opened or closed and lets you cancel it, Field and Form validation, NumberField,
  a multi-select Combobox, submenus, Toolbar, Meter and a Drawer with snap points.
- **React Aria** (Adobe; react-aria-components v1.23.0, Dec 2026) has the deepest accessibility
  and i18n: press/hover normalisation across mouse, touch and keyboard, keyboard drag and drop,
  date *segment* fields, 13 calendar systems, virtualised collections, Tree, TagGroup, Toolbar, and
  a full colour suite. It is also the heaviest and the most opinionated.
- **Radix Primitives** (now maintained by WorkOS) set the pattern the others follow: compound
  parts, `asChild`, `data-state`, `--radix-*` CSS variables. Its releases have slowed (nothing
  between Aug 2025 and Jun 2026; latest seen Jul 2026), and Base UI is effectively its successor.
  It is still worth reading for Select's "item-aligned" positioning, the Form built on
  `ValidityState`, and the Accordion height variable.

**What to borrow, ranked by value for AMO/UI:**

1. **Open/close reasons and cancellable `onOpenChange`** across every overlay (Base UI). `useLayer()`
   already knows the reason; it just doesn't pass it on.
2. **More output from `place()`**: `--amo-available-height` / `-width`, `--amo-anchor-width`,
   `--amo-transform-origin`, and `data-anchor-hidden`. Fixes tall menus near the edge, and lets
   animations grow from the trigger.
3. **Field validation lifecycle**: `validate`, `validationMode` (submit, blur, change), `dirty` /
   `touched` state attributes, server errors keyed by field name (Base UI Field + Form, Radix Form,
   React Aria `Form validationErrors`).
4. **NumberField** with locale formatting and parsing, steps with Shift/Alt, and wheel/scrub (Base UI,
   React Aria). AMO/UI's dashboards need it, and it fits `useWords().locale`.
5. **Submenus** in `DropdownMenu` / `ContextMenu` / `Menubar`, with a hover delay and a pointer
   "grace area" (all three have them).
6. **Multi-select Combobox with chips**, and server-side filtering (Base UI Combobox, React Aria
   TagGroup / TokenField).
7. **Toolbar** with one tab stop and arrow-key roving (all three).
8. **Enter and exit animation attributes** (`data-starting-style` / `data-ending-style`, or
   React Aria's `data-entering` / `data-exiting`) so closing can animate.
9. `toast.promise()` and an F6 / F8 hotkey to reach toasts (Base UI, Radix, React Aria).
10. Further out: date segment fields, Meter, Tree, keyboard drag and drop, virtualisation.

## The three libraries

### Base UI (`@base-ui/react`)

**Components (37).** Accordion, Alert Dialog, Autocomplete, Avatar, Button, Checkbox, Checkbox Group,
Collapsible, Combobox, Context Menu, Dialog, Drawer, Field, Fieldset, Form, Input, Menu, Menubar, Meter,
Navigation Menu, Number Field, OTP Field, Popover, Preview Card, Progress, Radio Group, Scroll Area,
Select, Separator, Slider, Switch, Tabs, Toast, Toggle, Toggle Group, Toolbar, Tooltip.
Utilities: CSP Provider, Direction Provider, `mergeProps`, `useRender`. One package with subpath
imports (`@base-ui/react/popover`), tree-shakable. The docs also publish `llms.txt`.

What stands out:

- **Combobox** is a filterable Select: flat or grouped items, `multiple` with chips, `filter={null}`
  for server filtering, `virtualized`. **Autocomplete** is the free-text sibling.
- **NumberField**: `locale`, `format` (`Intl.NumberFormatOptions`), step / `smallStep` (Alt) /
  `largeStep` (Shift), wheel, a ScrubArea you drag, and `onValueCommitted` on blur or release.
  `onValueChange` carries a reason (`input-change`, `keyboard`, `wheel`, `scrub`…).
- **Field + Form**: `validate(value, formValues)` returns a message or messages. `validationMode` is
  `onSubmit` (default), `onBlur` or `onChange`, with debounce. `Form errors` takes server errors by
  field `name`. Field parts expose `data-valid`, `data-invalid`, `data-dirty`, `data-touched`,
  `data-filled`, `data-focused`. `Field.Error match="valueMissing"` shows a message for one
  `ValidityState` key.
- **Menu**: submenus (open on hover after 100 ms by default), `openOnHover` on the trigger,
  checkbox and radio items, `LinkItem`, filtering, `closeOnClick` per item, `loopFocus`.
- **Toast**: `limit` (extra toasts get `data-limited` and `inert`), `promise()`, `update()`, adding
  with an existing `id` updates it in place, swipe to dismiss, F6 to reach the viewport, anchored
  toasts, and stacking done in CSS through `--toast-index` and friends.
- **Drawer**: swipe direction, a SwipeArea to open by swiping, and `snapPoints` (fractions or
  lengths). Dialog defers gestures to Drawer.
- **Dialog**: nested dialogs set `data-nested` and `--nested-dialogs` on the parent so it can step back.
- **Select**: `alignItemWithTrigger` (on by default, off on touch) puts the chosen item over the
  trigger, like a native macOS select.
- **Popover / Menu `createHandle()`**: a trigger in one place opens a popup defined elsewhere, with
  a `payload`.

**API shape.** Compound parts: `Popover.Root` (renders nothing), `Trigger`, `Portal`, `Backdrop`,
`Positioner`, `Popup`, `Arrow`, `Title`, `Description`, `Close`, `Viewport`. Every part takes a
`render` prop: an element (`render={<MyButton />}`, props and refs merged, `className` joined) or a
function `(props, state) => …`. `event.preventBaseUIHandler()` skips the library's own handler.
State: `open` / `defaultOpen` / `onOpenChange`, `value` / `defaultValue` / `onValueChange`;
uncontrolled by default. **`onOpenChange(open, details)`** gets `details.reason` (`trigger-press`,
`outside-press`, `escape-key`, `focus-out`, `item-press`, `list-navigation`…), `details.event`,
`details.cancel()`, and `preventUnmountOnClose()`. `actionsRef` exposes `close()` and `unmount()`
(and `validate()` on Field and Form).

**Styling hooks.** `className` and `style` take a string or a function of state. Data attributes:
`data-open` / `data-closed`, `data-starting-style` / `data-ending-style` (for CSS transitions in and
out), `data-side`, `data-align`, `data-anchor-hidden`, `data-popup-open` on the trigger,
`data-highlighted`, `data-checked`, `data-instant`, `data-activation-direction`. CSS variables on the
positioner: `--anchor-width`, `--anchor-height`, `--available-width`, `--available-height`,
`--positioner-width`, `--transform-origin`; on the popup `--popup-width`, `--popup-height`.

**Accessibility and the rest.** WAI-ARIA APG patterns, keyboard tables per component, tested with
screen readers. `initialFocus` / `finalFocus`. Popover `modal`: `false` (default), `true` (scroll
lock, outside pointer blocked) or `'trap-focus'`. Positioning (Floating UI under the hood, per the
team's background): `side`, `align`, `sideOffset` / `alignOffset` (number or function),
`collisionAvoidance` per axis (flip, shift, none), `collisionBoundary`, `collisionPadding`, `sticky`,
anchor tracking. RTL: `DirectionProvider` changes behaviour only; the app still sets `dir`.
i18n: `locale` on NumberField, Combobox and Menu filtering; no translated strings to speak of. SSR:
`'use client'` directives, works in Next.js. Bundle size: no figures published. Maintained: monthly
minor releases through 2026, about 11.7k stars.

### React Aria (`react-aria-components`, `react-aria`)

**Components.** Autocomplete, Breadcrumbs, Button, Calendar, Checkbox, CheckboxGroup, ColorArea,
ColorField, ColorPicker, ColorSlider, ColorSwatch, ColorSwatchPicker, ColorWheel, ComboBox, DateField,
DatePicker, DateRangePicker, Disclosure, DisclosureGroup, DropZone, FileTrigger, Form, GridList,
Group, Link, ListBox, Menu, Meter, Modal, NavigationTree, NumberField, Popover, PreviewTrigger,
ProgressBar, ProgressList, RadioGroup, RangeCalendar, SearchField, Select, Separator, Sheet, Slider,
Switch, Table, Tabs, TagGroup, TextField, TimeField, Toast (unstable), ToggleButton,
ToggleButtonGroup, TokenField (alpha), Toolbar, Tooltip, Tree, Virtualizer, Wizard. Also
`FocusRing`, `FocusScope`, `I18nProvider`, `VisuallyHidden`, `mergeProps`, about 80 `useX` hooks,
and `@internationalized/date` / `number` (CalendarDate, ZonedDateTime, NumberParser…).

What stands out:

- **Interactions**: `usePress` treats mouse, touch, keyboard and screen-reader clicks the same,
  cancels on scroll and drag-off; `useHover` never "sticks" on touch; `useLongPress`, `useMove`.
  `data-hovered` is not set on touch, and `data-focus-visible` only for keyboard focus.
- **Collections**: one model (`items` + render function, stable `id`, `selectedKeys`) behind
  ListBox, Menu, Table, GridList, Tree, TagGroup. Sections, `renderEmptyState`, `LoadMoreItem` for
  infinite scroll, and a `Virtualizer` with list, grid, waterfall and table layouts.
- **Drag and drop** with full keyboard parity: Enter to pick up, Tab to targets, arrows for "before /
  on / after", Esc to cancel, and announcements for screen readers.
- **Dates**: DateField and TimeField edit each part (day, month, year) as a spin button, in the
  locale's order; 13 calendar systems; time zones.
- **Forms**: `validationBehavior` `native` (default, blocks submit) or `aria` (marks only);
  `FieldError` with a render function; `Form validationErrors` for server errors.
- **Popover** `getTargetRect` anchors to a point or a text selection; `PreviewTrigger` is a hover
  card that may hold interactive content.
- **Toast** regions are landmarks reached with F6; timers pause on hover and focus; docs ask for at
  least 5 s.

**API shape.** Two layers: hooks (`useButton`, `useListBox`…) for full control, and components that
each render one element. Compound parts talk through contexts and **slots** (`slot="increment"`).
`className`, `style` and `children` may be functions of render props (`isPressed`, `isSelected`…).
A `render` prop swaps the element (for router links). Naming: `value` / `defaultValue` /
`onChange`, `isOpen` / `defaultOpen` / `onOpenChange`, `selectedKeys` / `onSelectionChange`, `is*`
booleans.

**Styling hooks.** Default class names (`.react-aria-Select`); `data-hovered`, `data-pressed`,
`data-focused`, `data-focus-visible`, `data-selected`, `data-disabled`, `data-invalid`,
`data-entering` / `data-exiting`, `data-placement`, `data-dragging`, `data-drop-target`. CSS
variable `--trigger-width`. A Tailwind plugin turns them into `pressed:`, `selected:`,
`placement-top:` variants.

**Accessibility and the rest.** The most thorough of the three: tested with VoiceOver, JAWS, NVDA and
TalkBack; focus contained and restored in overlays. Popover: `placement`, `shouldFlip`,
`containerPadding` (12), `offset`, `crossOffset`, `boundaryElement`, `isNonModal`,
`shouldCloseOnInteractOutside`. RTL mirrors layout and keys automatically from the locale.
i18n: 30+ locales of built-in strings, 13 calendars, 5 numbering systems, locale-aware filtering
(`useFilter`) and sorting. Strings for every locale ship by default; a bundler plugin
(`@react-aria/optimize-locales-plugin`) strips the ones you don't use. SSR: server and client must
agree on the locale; CSP nonce from a meta tag. Bundle: the heaviest of the three. Maintained:
releases about every six weeks through 2026 (1.19 in June to 1.23 in December), led by Devon Govett.
Docs moved to `react-aria.adobe.com`; they publish `llms.txt`, an MCP server and agent skills.

### Radix Primitives (`radix-ui`)

**Components** (seen in the docs and release notes; the full index was not reachable): Accordion,
Alert Dialog, Avatar, Checkbox, Context Menu, Dialog, Dropdown Menu, Form, Hover Card, Label,
Menubar, Navigation Menu, Popover, Progress, Radio Group, Scroll Area, Select, Slider, Switch, Tabs,
Toast, Toolbar, Tooltip, and in preview (`unstable_`) One-Time Password Field and Password Toggle
Field. Utilities: Direction Provider, Portal, Slot. Accessible Icon, Visually Hidden, Aspect Ratio
and Toggle Group exist in the package but were not verified on the pages read. One tree-shakable
`radix-ui` package since January 2025, with subpath imports.

What stands out:

- **Select** defaults to `position="item-aligned"` (the chosen item sits over the trigger), with
  scroll up / down buttons; `position="popper"` behaves like a popover.
- **Form** is built on native constraint validation: `Form.Message match="valueMissing"` or a custom
  function, `Form.ValidityState`, and focus moves to the first invalid control on submit.
- **Toast** viewport reached with F8, swipe to dismiss with `--radix-toast-swipe-*` variables,
  `onPause` / `onResume`.
- **Accordion** exposes `--radix-accordion-content-height` so CSS can animate height to the real
  value.
- **OTP field** with Home/End, Backspace, Cmd+Backspace and a hidden input for forms.

**API shape.** Compound parts (`Root`, `Trigger`, `Portal`, `Content`, `Arrow`, `Close`). **`asChild`**
on every part clones the child through `Slot` and merges props and refs. `open` / `defaultOpen` /
`onOpenChange`, `value` / `defaultValue` / `onValueChange`, `checked` / `onCheckedChange`. Fine-grained
dismiss hooks on content: `onEscapeKeyDown`, `onPointerDownOutside`, `onFocusOutside`,
`onInteractOutside`, `onOpenAutoFocus`, `onCloseAutoFocus`; calling `preventDefault()` in them
stops the default. `forceMount` keeps content mounted for JS animation libraries.

**Styling hooks.** `data-state` (`open`/`closed`, `checked`/`unchecked`/`indeterminate`),
`data-side`, `data-align`, `data-orientation`, `data-disabled`, `data-highlighted`,
`data-placeholder`. Variables per component: `--radix-popover-content-available-height`,
`-available-width`, `-transform-origin`, `--radix-popover-trigger-width` / `-height`.

**Accessibility and the rest.** WAI-ARIA APG with keyboard tables; roving tabindex and typeahead in
menus and Select; focus returns to the trigger. Modal pieces lock scroll and hide the rest from
assistive tech (`aria-hidden`, `react-remove-scroll`). Positioning: `side`, `sideOffset`, `align`,
`alignOffset`, `avoidCollisions`, `collisionBoundary`, `collisionPadding`, `arrowPadding`, `sticky`,
`hideWhenDetached`. RTL through `Direction.Provider` or `dir` on Root. No i18n beyond that: there
are almost no built-in strings. SSR works in Next.js and Remix. Maintenance: owned by WorkOS since
2022; releases in June and July 2026 after a ten-month gap, and GitHub shows no tagged releases.
Base UI is where most of the original Radix authors now work.

## Side by side

| | Base UI | React Aria | Radix | AMO/UI |
|---|---|---|---|---|
| Looks | none | none (default class names) | none | styled, `amo-*` CSS, tokens, skins |
| Runtime deps | Floating UI etc. | many `@react-aria/*`, `@internationalized/*` | Floating UI, `react-remove-scroll`… | **none** |
| Composition | compound parts + `render` | compound parts, slots, contexts, hooks | compound parts + `asChild` | mostly data props (`items`, `options`), `trigger` element cloned by `withTrigger()` |
| Open state | `open` / `onOpenChange(open, details)` | `isOpen` / `onOpenChange` | `open` / `onOpenChange` + dismiss handlers | `open` / `onOpenChange(open)` |
| State hooks for CSS | rich `data-*` + CSS vars | rich `data-*` + `--trigger-width` | `data-state` + `--radix-*` vars | `data-side`, `--_arrow`, real ARIA attributes |
| Positioning | flip, shift, sticky, tracking | flip, boundary, point anchors | flip, sticky, hide when detached | flip + clamp, logical `start`/`end` |
| Top layer | portal | portal | portal | **native Popover API and `<dialog>`** |
| Built-in words | few | 30+ locales | few | **every word in `AmoLabels`, en / uk / ru** |
| Dates | — | fields, calendars, 13 systems, zones | — | Calendar, DatePicker, RangePicker, zones |
| Charts, tables, shell | — | Table (headless) | — | **yes, all hand-written** |
| Maintained (2026) | monthly releases | ~6-weekly releases | slowed, WorkOS | active |

## AMO/UI today: what the comparison shows

AMO/UI already covers most of what these libraries offer, and much they don't: charts, DataTable,
AppShell, Conversation, theme state, density, skins, a CommandPalette, Calendar and RangePicker with
time zones, colour editing, unsaved-changes guards and a vanilla `enhance` script.

Its overlays are sound and simpler than the others':

- `useLayer()` (`src/layer.ts`) puts the floating element in the top layer with the native Popover API,
  so there is no portal, no `z-index` and no `isolation: isolate` advice (Base UI needs it). Esc goes to
  the newest layer and is `preventDefault()`ed so a surrounding `<dialog>` stays open. Modals are native
  `<dialog>`, so focus trapping and `inert` come from the browser.
- `place()` (`src/position.ts`) flips to the opposite side, clamps to the viewport, understands
  `start` / `end` in RTL, and writes `data-side` and `--_arrow`.
- Menus have roving focus, Home/End, typeahead (`textValue`), checkbox and radio items; SelectMenu
  and Combobox use `aria-activedescendant`.

Gaps, compared with the three:

- `useLayer()` reports `"outside" | "escape"` (and menus add `"select" | "tab"`), but the public
  `onOpenChange` only gets a boolean. Nobody can tell why it closed or stop it.
- `place()` doesn't publish available space, anchor width or transform origin, doesn't shift along
  the cross axis before flipping, and doesn't notice when the anchor scrolls out of view (a menu
  stays on screen, pinned to the edge, after its trigger has gone).
- Overlays unmount at once; there is no exit-animation hook.
- `Field` (`src/components/Form.tsx`) wires id, `aria-describedby` and `aria-invalid` well, but
  validation is entirely the caller's: no `validate`, no blur / submit timing, no `dirty` /
  `touched`, no `Form` that collects server errors.
- Menus are flat lists: no submenus. Combobox picks one value. There is no NumberField, Toolbar,
  Meter, Tree, segment date field or drag and drop.

## What to borrow, in AMO/UI's terms

Ranked by how much each would help the Rem dashboard and the library's users, and how well it fits
the zero-dependency, CSS-first design.

### 1. Close reasons, and a way to say no

Base UI's `onOpenChange(open, details)` is the best idea here, and AMO/UI is a few lines from it:
`useLayer()` already passes the reason to `onDismiss`.

```ts
// Shared by Popover, HoverCard, DropdownMenu, ContextMenu, SelectMenu, Combobox, Sheet, Dialog.
export type OpenChangeReason =
  "trigger" | "outside" | "escape" | "select" | "tab" | "close-button" | "backdrop" | "programmatic";
export interface OpenChangeDetails { reason: OpenChangeReason; event?: Event; cancel(): void }

onOpenChange?: (open: boolean, details: OpenChangeDetails) => void;
```

Adding a second argument is not a breaking change. It replaces three things callers would otherwise
ask for: "don't close on outside click" (Radix `onPointerDownOutside`), "ask before closing this
Sheet with unsaved edits" (fits `useUnsavedGuard()`), and "close the menu but keep focus where it is".
For `<dialog>`, Esc arrives as a `cancel` event, which can be cancelled the same way.

### 2. Let `place()` tell CSS what it knows

Set these on the floating element in `place()`, next to `--_arrow` and `data-side`:

| Property | Use |
|---|---|
| `--amo-available-height`, `--amo-available-width` | `max-height: min(440px, var(--amo-available-height))` in `overlay.css` instead of a fixed `100dvh - 16px`, so a long menu under a low trigger scrolls instead of covering it |
| `--amo-anchor-width` | listbox width without writing `minWidth` inline (`matchWidth` today) |
| `--amo-transform-origin` | scale-in from the trigger, flipped with the side |
| `data-align` | styling per alignment, as Base UI and Radix do |
| `data-anchor-hidden` | hide or fade when the trigger scrolls out of its scroll container (Radix `hideWhenDetached`) |

Also worth taking: **shift before flip** on the cross axis (it already clamps; make it a choice:
`collision: "flip" | "shift" | "none"`), and an anchor that is a point or a text range
(React Aria `getTargetRect`). `AnchorRect` already allows the second; `ContextMenu` uses it.

Naming note: per `AGENTS.md`, `--amo-*` are tokens and `--_*` are private. These are neither; they are
outputs. `--amo-pop-available-height` or documenting a new "output" kind in DESIGN.md would keep the
convention clear.

### 3. Field validation that takes timing off the caller

Model it on Base UI Field + Form and Radix Form, but keep the browser's constraint validation as the
source, as Radix does:

```tsx
<Form errors={serverErrors} onSubmit={(values) => save(values)}>
  <Field label="Call sign" name="callsign" validate={(v) => v.length < 3 && words.form.tooShort(3)}
         validateOn="blur">
    <Input required minLength={3} />
  </Field>
</Form>
```

- `Field` gains `name`, `validate`, `validateOn` (`"submit" | "blur" | "change"`), and shows the
  browser's `ValidityState` with words from `useWords()` (`valueMissing`, `tooShort`, `typeMismatch`
  in `AmoLabels`) rather than the browser's own messages, which follow the browser's language, not
  the page's. React Aria hits the same problem and documents it; AMO/UI can solve it.
- Put state on the root: `data-dirty`, `data-touched`, `aria-invalid` stays the styling hook.
- `Form` focuses the first invalid control on submit (Radix), takes server errors by `name`
  (all three), and could work with `useDraft()` for dirty state. Plays well with React 19
  `useActionState`.

### 4. NumberField

Dashboards edit thresholds, budgets and limits. Today that is `<Input type="number">`, which ignores
the page locale and the `en` / `uk` / `ru` decimal separator. Borrow from Base UI and React Aria:
`value: number | null`, `format: Intl.NumberFormatOptions`, parse what the user types in the
`locale` from `useWords()` (accept both `,` and `.` where the locale allows), ArrowUp/Down with
Shift ×10 and Alt ×0.1, Home/End to min/max, optional wheel, `onValueCommit` on blur. Steppers are
`IconButton`s with labels from `AmoLabels`. `role="spinbutton"` is not needed when the input stays a
text input with `inputMode="decimal"`; follow the APG spin button pattern for the buttons.

### 5. Submenus

All three have them. `MenuEntry` can grow a `{ type: "submenu", label, items }` entry, rendered with
`MenuList` again in its own `useLayer()`, placed `side="end"`, opened by ArrowRight (via
`inlineKey()`, so ArrowLeft in RTL), hover after ~100 ms, and closed by ArrowLeft or Esc (one level
at a time: the layer stack already does that). The hard part is the pointer path from the parent
item to the submenu: use a short close delay, or the "safe triangle" approach, so a diagonal
mouse move does not close it. `Menubar` and `ContextMenu` get it for free through `MenuList`.

### 6. Multi-select Combobox and chips

The `DataTable` filters and the Rem dashboard both need "pick several". Base UI does it with
`multiple` on the Combobox and chips inside the input; React Aria with TagGroup (removable,
arrow-key navigable chips). AMO/UI already has `Chip`. A `Combobox multiple` with
`value: T[]`, chips before the input, Backspace removing the last chip, and an announcement
("Removed: …", a function in `AmoLabels`) would cover it. Add a `filter={null}` style option for
server search, as Base UI does.

### 7. Toolbar

A `role="toolbar"` wrapper that gives a group of buttons, toggles and menus a single tab stop and
arrow-key movement (Home/End, `inlineKey()`, optional `orientation="vertical"`). `DataTable`'s
toolbar, `ButtonGroup` and editor bars would use it. Base UI's guidance applies: be careful with
text inputs inside it, since arrow keys belong to the caret.

### 8. Animate out, not just in

`overlay.css` animates in under `prefers-reduced-motion: no-preference`; closing is instant.
Two routes:

- **CSS only, matching AMO/UI's approach**: `@starting-style` for entry, and for exit
  `transition-behavior: allow-discrete` on `display` and `overlay`. It works with the Popover API and
  `<dialog>` in the browsers AMO/UI already targets (`light-dark()` sets a newer floor). No JS.
- **Attributes, like Base UI and React Aria**: set `data-closing` and wait for `animationend` before
  `hidePopover()`. More control, more code. Try the CSS route first.

### 9. Toasts: promise, update, a hotkey

`toast-store.ts` already updates in place by id and pauses on hover and focus. Missing:
`toast.promise(p, { loading, success, error })` (Base UI), and a key to reach the toast region
(F8 in Radix, F6 landmarks in React Aria and Base UI) with a visually hidden hint. F6 clashes with
the browser's address bar shortcut in some browsers; F8 is the safer default, read with
`isKey()` from `src/chords.ts`.

### 10. Smaller ideas

- **`asChild` / `render` for triggers.** `withTrigger()` already does what `asChild` does for
  triggers (composed handlers that respect `defaultPrevented`, merged refs). Base UI's addition is
  `event.preventBaseUIHandler()`: a way for the caller's handler to skip ours without stopping
  the event. AMO/UI's rule "ours runs only if yours didn't `preventDefault()`" is close enough; document it.
- **Focus-visible only after a key.** AMO/UI's `Tooltip.tsx` already tracks "did a key just move
  focus", which is the same idea as React Aria's `useFocusRing`. Expose it as a shared helper
  (or a `data-focus-visible` attribute) so menus and the calendar can use it too.
- **Hover is not touch.** React Aria never applies hover on touch. Check that `HoverCard`, `Tooltip`
  and `--amo-hover-lift` are gated with `@media (hover: hover)` everywhere.
- **Meter vs Progress.** Base UI and React Aria separate a value in a range (`role="meter"`, disk
  usage, quota) from task progress. `ArcGauge` and `Progress` could take a `meter` mode with the right role.
- **Nested dialogs.** Base UI marks a parent dialog with `data-nested-dialog-open` so it can step back
  visually. AMO/UI's Sheet → AlertDialog flow ("discard changes?") would look better with it.
- **Drawer gestures.** Swipe to dismiss and snap points (Base UI Drawer) for the bottom `Sheet` on
  phones. The handle is already drawn.
- **Docs for agents.** Base UI and React Aria publish `llms.txt`; React Aria adds an MCP server.
  AMO/UI's docs already produce per-page Markdown and prompts; an `llms.txt` index is a small step.

### Further out, only if a real page needs them

- **Date segment fields** (React Aria DateField): typed dates in the locale's order with each part a
  spin button. Good for accessibility; a lot of code. `DatePicker` could accept typed input first.
- **Tree / NavigationTree**: for file browsers. The `Sidebar` covers nav one level deep.
- **Keyboard drag and drop**: React Aria's model (Enter, Tab to target, arrows, Esc, announcements)
  is the reference if `DataTable` ever reorders rows or columns.
- **Virtualisation**: for `DataTable` past a few thousand rows. Server mode covers most cases now.
- **Item-aligned Select** (Radix, Base UI): looks native on macOS but is fiddly near edges and
  disabled on touch; low value for AMO/UI's square, editorial style.

## Where AMO/UI is ahead or deliberately different

- **Zero runtime dependencies.** The three bring Floating UI, scroll-lock and focus-trap packages, or
  (React Aria) dozens of `@react-aria/*` and `@internationalized/*` packages. AMO/UI does positioning
  in 70 lines and layering in about 130 by leaning on the platform.
- **The platform's top layer.** Native Popover API and `<dialog>` instead of portals: no stacking
  context bugs, `inert` and focus containment from the browser, no `isolation: isolate` or iOS backdrop
  workarounds (both listed in Base UI's docs).
- **Styled and CSS-first.** Headless libraries leave every pixel, contrast check and dark theme to the
  user. AMO/UI ships tokens, skins, density, `light-dark()` themes and an AA check of every accent
  (`npm run contrast`), and the CSS works without React. The headless libraries' styling hooks
  (`data-state`, CSS variables) are what AMO/UI's own CSS consumes internally.
- **Words are part of the API.** React Aria is the only one of the three that ships translated
  strings; Base UI and Radix leave every label to you. AMO/UI's `AmoLabels`, `useWords()` and
  `tests/provider.test.tsx` (which fails on stray English) are stricter than all three, and the
  validation-message idea above extends that lead.
- **Higher-level components.** None of them has charts, a data table with filters and CSV, an app
  shell, a command palette, theme persistence with a pre-paint script, unsaved-changes guards or a
  conversation UI. Their scope stops at primitives.
- **Data-driven props where it helps.** `DropdownMenu items={…}` and `SelectMenu options={…}` are
  shorter than compound parts and serialisable (CommandPalette and menus can share data). The cost is
  less freedom inside an item; `label: ReactNode` and `icon` cover most of it. Keep this; add
  compound parts only where people need to put arbitrary content in the popup (Popover already does).
- **Server rendering and static pages.** Every component renders with `renderToStaticMarkup`, and
  `amo-ui/enhance` makes static pages work without React. None of the three addresses pages without
  client React.
- **RTL from the start.** `place()` takes logical `start` / `end`, keys go through `inlineKey()`,
  translations through `--amo-dir`. Base UI and Radix need a `DirectionProvider` *and* the `dir`
  attribute; AMO/UI reads `dir` from the DOM.

## Sources

Read on 2026-12-15:

- Base UI: base-ui.com/react — quick start, releases, styling, composition, customization,
  accessibility, Popover, Menu, Combobox, Number Field, Field, Form, Select, Toast, Dialog, Drawer,
  Meter, Toolbar, Direction Provider; github.com/mui/base-ui.
- React Aria: react-aria.adobe.com (formerly react-spectrum.adobe.com/react-aria) — home, llms.txt,
  getting started, styling, quality (i18n, interactions), frameworks (SSR), forms, collections,
  Popover, ComboBox, DatePicker, NumberField, dnd, Toast, Toolbar, ColorPicker, Virtualizer,
  TagGroup, useFocusRing, usePress; github.com/adobe/react-spectrum/releases.
- Radix: radix-ui.com/primitives/docs — introduction, getting started, accessibility, releases,
  styling, animation, composition, server-side rendering, Direction Provider, Popover, Dropdown Menu,
  Select, Form, Toast, One-Time Password Field, Accordion; github.com/radix-ui/primitives.

Not verified: Radix's full component index (its `llms.txt` returned 404) and its latest npm version;
bundle sizes for all three (none publish figures); Base UI's submenu "safe triangle".
