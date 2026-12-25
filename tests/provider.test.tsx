import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import * as lib from "amo-ui";
import {
  AccentPicker, Accordion, Alert, AlertDialog, AmoProvider, AppShell, ArcGauge, AspectRatio, Attachment, AttachmentList, AutoGrid, Avatar, AvatarGroup,
  Badge, BarChart, BarList, Barcode, Block, Breadcrumb, Bubble, Button, ButtonGroup, Calendar, Card, Carousel, ChartLegend, Checkbox, Chip,
  Checker, CircleIcon, Cluster, CodeBlock, ComboChart, Collapsible, Combobox, ColorEditor, ColorPicker, CommandPalette, Composer, Container, ContextMenu, CornerMeta, DataTable,
  DatePicker, Dialog, Divider, DonutChart, Dot, Dots, Drawer, DropdownMenu, Empty, DataState, Field, Fieldset, Form, Grid, GridPaper, GridSpan, Hatch,
  Heading, Heatmap, Histogram, Hl, HoverCard, IconButton, IndexList, IndexRow, Input, InputAddon, InputGroup, InputOTP, Item, ItemGroup,
  Kbd, KeyValue, LineChart, Link, Mark, Marquee, Menubar, Message, MessageScroller, MessageText, Meta, NavigationMenu, PageHeader, Pagination,
  Panel, Popover, Progress, QuarterMark, Questionnaire, Radio, RailLayout, Range, RangePicker, ResizableGroup, ResizablePanel, ScrollArea,
  SaveBar, SearchList, Section, SectionHead, SectionTitle, Segmented, SegmentedBar, Select, SelectMenu, Sheet, Sidebar, SidebarTrigger, SiteFooter, Skeleton, Sparkline,
  SpecCard, Spinner, SpinnerText, Split, Stack, Stat, Status, Steps, Stripes, Suggestions, Surface, Swatch, Switch, Table, Tabs, Tag, Terminal,
  TerminalComment, TerminalGlyph, Text, Textarea, Theme, ThemeProvider, ToastProvider, Toggle, ToggleGroup, Tooltip, TopBar, Topo, Ground, Trace, Truncate, UnsavedChanges, VerticalText,
  en, useAmo, useDirtySection, useToast, type AmoLabels, type RenderLink,
} from "amo-ui";
import { ru } from "amo-ui/locales/ru";
import { uk } from "amo-ui/locales/uk";

const user = userEvent.setup();

/* ============================================================
   No English left
   ============================================================ */
/** Every label replaced by ⟦its.path⟧, so a word in Latin letters on the page was written in a component. */
const paths: string[] = [];
const mark = (value: unknown, path: string): unknown => {
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).map(([key, v]) => [key, mark(v, path ? `${path}.${key}` : key)] as const);
    return Array.isArray(value) ? entries.map(([, v]) => v) : Object.fromEntries(entries);
  }
  paths.push(path);
  if (typeof value !== "function") return `⟦${path}⟧`;
  return (...args: unknown[]) => `⟦${path}⟧ ${args.filter((a) => typeof a === "string").join(" ")}`;
};
const marked = mark(en, "") as AmoLabels;

const seen = new Set<string>();
const SPOKEN = ["aria-label", "aria-roledescription", "aria-valuetext", "aria-description", "title", "placeholder", "alt"];
/** Latin words in the text and the spoken attributes. Notes which labels are in use. */
function english(): string[] {
  const found: string[] = [];
  const check = (text: string, where: string) => {
    for (const [, path] of text.matchAll(/⟦([^⟧]+)⟧/g)) seen.add(path!);
    const rest = text.replace(/⟦[^⟧]+⟧/g, "").replace("(Ctrl+B)", ""); // a key has the same name everywhere
    if (/[A-Za-z]{2,}/.test(rest)) found.push(`${where}: ${text}`);
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement!;
    if (!el.closest("kbd")) check(n.textContent ?? "", el.className || el.tagName);
  }
  for (const el of document.body.querySelectorAll("*")) {
    for (const name of SPOKEN) check(el.getAttribute(name) ?? "", `${el.className} ${name}`);
  }
  return found;
}

const nothing = () => {};
const DAY = new Date(2026, 11, 12);
const ROWS = Array.from({ length: 12 }, (_, i) => ({ id: `${i}`, name: `Вузол ${i}`, load: i * 1000 }));
const COLUMNS = [{ key: "name", header: "Назва", rowHeader: true }, { key: "load", header: "Обсяг", sortable: true }] as const;
const DATA = [{ x: "Пн", a: 12000, b: 3 }, { x: "Вт", a: 15000, b: 4 }];
const SERIES = [{ key: "a", label: "Перша" }, { key: "b", label: "Друга" }];
const PARTS = Array.from({ length: 9 }, (_, i) => ({ label: `Частина ${i}`, value: i + 1 }));
const OPTIONS = [{ value: "1", label: "Один" }, { value: "2", label: "Два" }];

function Toasts() {
  const { toast } = useToast();
  return <Button onClick={() => (["neutral", "info", "ok", "warn", "fault", "busy"] as const).forEach((tone) => toast({ title: "Готово", tone, id: tone }))}>Сповістити</Button>;
}

const Layout = () => (
  <ThemeProvider storageKey={null}><Theme><Container><Section><SectionHead title="Розділ" /><SectionTitle title="Блок" count={12} /><Grid><GridSpan>а</GridSpan></Grid><AutoGrid>б</AutoGrid><Stack>в</Stack><Cluster>г</Cluster>
    <Split><i>д</i><i>е</i></Split><RailLayout rail="є">ж</RailLayout><Surface>з</Surface><VerticalText>и</VerticalText></Section></Container>
    <Text>і</Text><Heading>Заголовок</Heading><Hl>ї</Hl><Mark>й</Mark>
    <Checker /><Stripes /><Hatch /><Dots /><GridPaper /><QuarterMark /><Block /></Theme></ThemeProvider>
);
const Primitives = () => (
  <>
    <ButtonGroup aria-label="Дії"><Button>Далі</Button><IconButton label="Оновити" icon="↻" /></ButtonGroup>
    <Link href="/a">Посилання</Link><Tag>Мітка</Tag><Chip icon="⚑" value="+1" valueTone="ok" onRemove={nothing}>Репутація</Chip><Dot /><Status>Працює</Status><Meta items={["Бот"]} /><KeyValue items={[["Ключ", "Значення"]]} />
    <Kbd>Ж</Kbd><Divider label="або" /><Steps items={["Крок"]} />
    <Field label="Назва" hint="Підказка" error="Помилка"><Input /></Field>
    <Fieldset legend="Група"><Checkbox label="Так" /><Radio name="r" label="Ні" /><Switch label="Увімкнено" /></Fieldset>
    <InputGroup><InputAddon>₴</InputAddon><Input aria-label="Сума" /></InputGroup><Textarea aria-label="Текст" />
    <Select aria-label="Вибір" options={OPTIONS} /><Range aria-label="Гучність" /><Segmented aria-label="Вигляд" options={OPTIONS} />
  </>
);
// Each field breaks one rule, so submitting shows every message Field has.
const Forms = () => (
  <Form>
    <Field label="Порожнє"><Input required /></Field>
    <Field label="Пошта"><Input type="email" defaultValue="а" /></Field>
    <Field label="Адреса"><Input type="url" defaultValue="а" /></Field>
    <Field label="Коротке"><Input minLength={3} defaultValue="аб" /></Field>
    <Field label="Довге"><Input maxLength={2} defaultValue="абв" /></Field>
    <Field label="Мало"><Input type="number" min={5} defaultValue={1} /></Field>
    <Field label="Багато"><Input type="number" max={5} defaultValue={9} /></Field>
    <Field label="Крок"><Input type="number" step={2} defaultValue={3} /></Field>
    <Field label="Взірець"><Input pattern="[0-9]+" defaultValue="аб" /></Field>
    <Button type="submit">Зберегти</Button>
  </Form>
);
const Containers = () => (
  <>
    <Card title="Картка" href="/a" corner /><SpecCard code="ЖЖ-9" /><Panel title="Панель">а</Panel>
    <Stat label="Учасники" value="12" delta="+8%" trend="up" spark={[1, 2]} sparkLabel="Зростає" /><Stat label="Канали" value="3" delta="−1" trend="down" /><Stat label="Голос" value="" loading />
    <Terminal title="Журнал" lines={[{ text: <>а <TerminalGlyph /> <TerminalComment># б</TerminalComment></> }]} />
    <CodeBlock code="а = 1" /><Barcode value="Ж" />
  </>
);
const Navigation = () => (
  <>
    <TopBar brand="Рем" links={[{ href: "/a", label: "Огляд" }]} /><Tabs items={[{ value: "a", label: "Вкладка", content: "Вміст" }]} />
    <Breadcrumb items={[{ label: "Дім", href: "/" }, { label: "Тут" }]} /><Pagination page={2} count={3} onPageChange={nothing} />
    <SiteFooter wordmark="РЕМ" items={["Підвал"]} ticker="РЕМ" />
    <NavigationMenu items={[{ label: "Ще", links: [{ href: "/b", label: "Сторінка" }] }]} />
    <Menubar menus={[{ label: "Файл", items: [{ label: "Новий" }] }]} />
    <PageHeader title="Учасники" /><PageHeader variant="display" title="Пульс" /><ResizableGroup><ResizablePanel>а</ResizablePanel><ResizablePanel>б</ResizablePanel></ResizableGroup>
  </>
);
const Feedback = () => (
  <>
    {(["neutral", "info", "ok", "warn", "fault", "busy"] as const).map((tone) => <Alert key={tone} tone={tone} onDismiss={nothing}>Текст</Alert>)}
    <Progress value={40} /><Spinner /><Spinner variant="dots" /><SpinnerText /><Truncate>Довгий текст</Truncate><Tooltip content="Підказка" shortcut="Ж"><Button>Наведіть</Button></Tooltip>
    <ToastProvider max={6}><Toasts /></ToastProvider>
  </>
);
const Display = () => (
  <>
    <Accordion items={[{ id: "1", title: "Питання", content: "Відповідь" }]} /><Collapsible summary="Більше">Вміст</Collapsible><Avatar name="Ярина" />
    <AvatarGroup max={1} label="Усі"><Avatar name="Ярина" /><Avatar name="Юрій" /></AvatarGroup><Badge>3</Badge><Skeleton /><Empty title="Порожньо" /><DataState status="pending">а</DataState><DataState status="error" onRetry={nothing}>а</DataState>
    <ItemGroup><Item title="Рядок" href="/a" /></ItemGroup><AspectRatio ratio={1}>а</AspectRatio><ScrollArea label="Список">а</ScrollArea>
    <Toggle>Жирний</Toggle><ToggleGroup label="Стиль" type="single" items={OPTIONS} /><ToggleGroup label="Рядки" type="multiple" max={1} defaultValue={[OPTIONS[0]!.value]} items={OPTIONS} />
    <Marquee>Рядок</Marquee><Topo /><Ground /><CircleIcon>→</CircleIcon><ArcGauge label="Обсяг" value={5} /><CornerMeta>а</CornerMeta>
    <IndexList><IndexRow no="1" title="Запис" /></IndexList><Table columns={COLUMNS} rows={[]} numbered />
    <Carousel label="Плакати" autoplay={5000}><i>а</i><i>б</i></Carousel>
  </>
);
const Charts = () => (
  <>
    <LineChart label="Лінії" data={DATA} x="x" series={SERIES} showTable /><BarChart label="Стовпці" data={DATA} x="x" series={SERIES} />
    <Histogram label="Години" bins={[{ label: "1", value: 12345 }]} /><BarList items={[{ label: "Канал", value: 12345 }]} /><Sparkline values={[1, 2]} label="Зростає" names={["а", "б"]} />
    <DonutChart label="Частки" parts={PARTS} /><SegmentedBar label="Частки" parts={PARTS} size="tall" /><ChartLegend items={[{ label: "Ряд", color: "red" }]} />
    <Heatmap label="Активність" rows={["Пн"]} columns={["1", "2"]} values={[[1, 20000]]} />
    <ComboChart label="Два масштаби" data={DATA} x="x" series={SERIES} axes={{ start: { label: "Ліворуч" }, end: { label: "Праворуч" } }} toggleable average />
    <SegmentedBar label="Решта" parts={PARTS} ramp="accent" rest={5} />
  </>
);
const Conversation = () => (
  <>
    <Message from="user">Привіт</Message><Message from="assistant"><MessageText>{"Ось\n\n```\nа\n```"}</MessageText></Message><Bubble>Так</Bubble>
    <MessageScroller label="Розмова">а</MessageScroller><Suggestions items={["Питання"]} onPick={nothing} />
    <Trace summary="Кроки" steps={(["pending", "running", "done", "failed"] as const).map((status) => ({ label: "Крок", status }))} />
    <AttachmentList>
      <Attachment name="а" progress={5} onRemove={nothing} /><Attachment name="б" error="Завеликий" onRetry={nothing} />
      {[1, 2e3, 2e6, 2e9, 2e12].map((size) => <Attachment key={size} name="в" size={size} />)}
    </AttachmentList>
    <Composer label="Повідомлення" onSend={nothing} onFiles={nothing} /><Composer label="Ще" onSend={nothing} busy onStop={nothing} />
    <Questionnaire label="Питання" onSubmit={nothing} onDismiss={nothing} questions={[
      { id: "1", title: "Перше", options: OPTIONS, allowOther: true }, { id: "2", title: "Друге", type: "text", optional: true },
    ]} />
  </>
);
const Dates = () => (
  <>
    <Calendar today={DAY} /><DatePicker aria-label="День" today={DAY} /><DatePicker aria-label="Обраний день" today={DAY} defaultValue={DAY} clearable />
    <RangePicker aria-label="Період" today={DAY} /><RangePicker variant="inline" allTime lastDays={90} maxSpan={30} aria-label="Фільтр" today={DAY} defaultValue={{ from: DAY, to: DAY, days: 1 }} /><InputOTP />
  </>
);
const Colors = () => (
  <ThemeProvider storageKey={null}><ColorPicker aria-label="Роль" /><ColorPicker aria-label="Обраний колір" defaultValue="#112233" clearable /><ColorEditor /><Swatch color="#fff" label="Білий" /><AccentPicker names={{ acid: "Лайм", signal: "Сигнал", cobalt: "Кобальт" }} /></ThemeProvider>
);
const Dirty = ({ label, save }: { label: string; save: () => unknown }) => {
  const { ref } = useDirtySection({ id: label, label, dirty: true, save, discard: nothing });
  return <section ref={ref}>{label}</section>;
};
let goAway = nothing;
const Unsaved = () => (
  <>
    <SaveBar open onDiscard={nothing} /><SaveBar open busy blockedReason="Немає назви" />
    <UnsavedChanges useNavigationBlock={(_, onBlocked) => { goAway = () => onBlocked({ leave: nothing, stay: nothing }); }}>
      <Dirty label="Загальне" save={() => false} /><Dirty label="Ролі" save={nothing} />
    </UnsavedChanges>
  </>
);
const Overlays = () => (
  <>
    <Popover trigger={<Button>Відкрити</Button>} label="Вікно">а</Popover><HoverCard trigger={<Link href="/a">Профіль</Link>}>а</HoverCard>
    <DropdownMenu trigger={<Button>Меню дій</Button>} items={[{ label: "Дія" }]} /><ContextMenu items={[{ label: "Дія" }]}><p>Область</p></ContextMenu>
    <SelectMenu aria-label="Порожній вибір" options={[]} /><Combobox aria-label="Місто" options={[]} />
    <SearchList label="Пошук учасників" options={[]} onPick={nothing} /><SearchList label="Пошук ролей" options={[]} onPick={nothing} loading />
  </>
);
const Shell = () => (
  <AppShell header={<SidebarTrigger />} defaultCollapsed sidebar={<Sidebar groups={[{ id: "1", items: [{ href: "/a", label: "Огляд", pinned: true }, { href: "/b", label: "Рівні" }] }]} />}>Вміст</AppShell>
);
const Members = () => (
  <DataTable label="Учасники" columns={COLUMNS} rows={ROWS} rowKey={(r) => r.id} selectable cards defaultSort={{ key: "load", direction: "descending" }} exportName="а"
    filters={[{ key: "name", label: "Назва", options: [{ value: "Вузол 1" }] }]} />
);

const speak = (ui: ReactNode) => render(<AmoProvider locale="uk" labels={marked}>{ui}</AmoProvider>);
const label = (path: string) => new RegExp(`⟦${path.replace(".", "\\.")}⟧`);
const button = (path: string) => screen.getByRole("button", { name: label(path) });

const still: Record<string, () => ReactNode> = { Layout, Primitives, Containers, Navigation, Display, Charts, Conversation, Dates, Colors, Unsaved, Overlays, Shell, Members, Feedback };
test.each(Object.entries(still))("%s: no English in text or spoken attributes", (_name, Page) => {
  speak(<Page />);
  expect(english()).toEqual([]);
});

test("no English in what opens, changes or fails", async () => {
  const clean = () => expect(english()).toEqual([]);
  let view = speak(<Feedback />);
  await user.click(screen.getByRole("button", { name: "Сповістити" }));
  clean();
  view.unmount();

  for (const tone of ["default", "fault"] as const) {
    for (const ui of [
      <Dialog key="1" open onOpenChange={nothing} title="Вікно" tone={tone} />,
      <AlertDialog key="2" open onOpenChange={nothing} onConfirm={nothing} title="Видалити?" tone={tone} />,
    ]) { view = speak(ui); clean(); view.unmount(); }
  }
  for (const ui of [
    <Sheet key="1" open onOpenChange={nothing} title="Фільтри" />, <Drawer key="2" open onOpenChange={nothing} title="Фільтри" />,
    <CommandPalette key="3" open onOpenChange={nothing} commands={[]} />,
    <CommandPalette key="3b" open loading onOpenChange={nothing} commands={[]} />,
    <DataTable key="4" label="Учасники" columns={COLUMNS} rows={[]} rowKey={(r: (typeof ROWS)[0]) => r.id} />,
    <DataTable key="5" label="Учасники" columns={COLUMNS} rows={[]} rowKey={(r: (typeof ROWS)[0]) => r.id} loading />,
  ]) { view = speak(ui); clean(); view.unmount(); }

  view = speak(<Overlays />);
  await user.click(screen.getByRole("combobox", { name: "Порожній вибір" }));
  clean();
  await user.click(screen.getByRole("combobox", { name: "Місто" }));
  await user.keyboard("{ArrowDown}");
  clean();
  fireEvent.contextMenu(screen.getByText("Область"));
  clean();
  view.unmount();

  view = speak(<Dates />);
  await user.click(screen.getByRole("button", { name: "Обраний день" }));
  clean();
  await user.keyboard("{Escape}");
  await user.click(screen.getByRole("button", { name: "Період" }));
  clean();
  const panel = screen.getByRole("dialog", { name: label("rangePicker.panel") });
  await user.click(within(panel).getAllByRole("button", { name: /5 грудня/ })[0]!);
  clean();
  await user.keyboard("{Escape}");
  await user.click(screen.getByRole("button", { name: new RegExp(label("rangePicker.custom")) }));
  clean();
  view.unmount();

  view = speak(<Colors />);
  await user.click(screen.getByRole("button", { name: "Обраний колір" }));
  clean();
  view.unmount();

  view = speak(<Unsaved />);
  await user.click(screen.getAllByRole("button", { name: label("saveBar.save") }).at(-1)!);
  await screen.findByText(label("saveBar.failed"));
  clean();
  act(() => goAway());
  clean();
  view.unmount();

  // jsdom has no layout, so give the two slides and the thread one.
  const layout = [
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100),
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(200),
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(900),
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) { return this.previousElementSibling ? 100 : 0; }),
  ];
  view = speak(<Display />);
  await user.click(button("carousel.next"));
  clean();
  await user.click(button("carousel.pause"));
  clean();
  view.unmount();
  view = speak(<MessageScroller label="Розмова">а</MessageScroller>);
  const thread = screen.getByRole("log");
  for (const top of [500, 100]) { thread.scrollTop = top; fireEvent.scroll(thread); }
  clean();
  view.unmount();
  layout.forEach((spy) => spy.mockRestore());

  const phone = vi.spyOn(window, "matchMedia").mockImplementation((media) => Object.assign(new EventTarget(), { matches: true, media }) as MediaQueryList);
  view = speak(<Shell />);
  await user.click(button("shell.toggleSidebar"));
  clean();
  view.unmount();
  phone.mockRestore();

  view = speak(<Containers />);
  for (const copy of [() => Promise.resolve(), () => Promise.reject(new Error("no"))]) {
    vi.spyOn(navigator.clipboard, "writeText").mockImplementationOnce(copy);
    vi.useFakeTimers();
    fireEvent.click(button("code.copy"));
    await act(async () => {});
    clean();
    act(() => vi.runAllTimers());
    vi.useRealTimers();
  }
  view.unmount();

  view = speak(<Members />);
  for (const path of ["dataTable.descending", "dataTable.ascending"]) {
    await user.click(button("dataTable.sort"));
    clean();
    await user.click(screen.getByRole("menuitemradio", { name: label(path) })); // flips it
  }
  await user.click(button("dataTable.columns"));
  clean();
  await user.keyboard("{Escape}");
  await user.click(screen.getByRole("checkbox", { name: label("dataTable.selectPage") }));
  clean();
  await user.click(button("dataTable.clearSelection"));
  await user.type(screen.getByRole("searchbox"), "ззз");
  clean();
  view.unmount();

  view = speak(<Forms />);
  await user.click(screen.getByRole("button", { name: "Зберегти" }));
  clean();
  view.unmount();

  view = speak(<Conversation />);
  await user.click(button("questionnaire.next"));
  clean();
  await user.click(screen.getByRole("radio", { name: label("questionnaire.other") }));
  clean();
  await user.click(screen.getByRole("radio", { name: "Один" }));
  await user.click(button("questionnaire.next"));
  clean();
  await user.click(button("questionnaire.submit"));
  clean();
  view.unmount();
});

// Keep these two after the tests above: they read what was collected.
test("every label is used by a component", () => {
  // messageScroller.new: shown when a ResizeObserver reports new text, which jsdom can't.
  // field.badInput, field.stepMismatch: jsdom never reports either.
  const unseen = ["field.stepMismatch", "field.badInput", "messageScroller.new"];
  expect(paths.filter((p) => !seen.has(p))).toEqual(unseen);
});

test("every component is in the pages above", () => {
  const source = readFileSync("tests/provider.test.tsx", "utf8");
  const components = Object.entries(lib).filter(([name, value]) => /^[A-Z][a-z]|^In/.test(name) && typeof value === "function").map(([name]) => name);
  expect(components.length).toBeGreaterThan(100);
  expect(components.filter((name) => !new RegExp(`<${name}[\\s/>]`).test(source))).toEqual([]);
});

/* ============================================================
   Settings
   ============================================================ */
test("a prop wins over the provider, an inner provider over an outer one, and gaps stay as they were", () => {
  render(
    <AmoProvider locale="de" labels={{ spinner: { label: "Lädt" }, pagination: { prev: "Zurück", next: undefined } }}>
      <Spinner /><Spinner label="Moment" /><Pagination page={1} count={2} />
      <AmoProvider labels={{ spinner: { label: "Працює" } }}><Spinner /><BarList items={[{ label: "x", value: 1234.5 }]} /></AmoProvider>
    </AmoProvider>,
  );
  expect(screen.getAllByRole("status").map((el) => el.textContent)).toEqual(["Lädt", "Moment", "Працює"]);
  expect(screen.getByText("Zurück")).toBeTruthy();
  expect(screen.getByText("Next")).toBeTruthy();
  expect(screen.getByText("1.234,5")).toBeTruthy(); // the locale comes from the outer one
});

test("without a provider everything is English", () => {
  render(<DataTable label="Nodes" columns={COLUMNS} rows={ROWS} rowKey={(r) => r.id} />);
  expect(screen.getByRole("button", { name: "Columns" })).toBeTruthy();
  expect(screen.getByText("1–10 of 12")).toBeTruthy();
});

test("preset names follow the labels, an app's own presets don't", async () => {
  const own = { id: "all", label: "Увесь час", range: () => ({ from: DAY, to: DAY }) };
  render(<AmoProvider labels={ru}><RangePicker aria-label="p" today={DAY} presets={[...lib.DEFAULT_RANGE_PRESETS, own]} defaultValue={{ from: DAY, to: DAY, preset: "7d" }} /></AmoProvider>);
  const field = screen.getByRole("button", { name: "p" });
  expect(field.textContent).toContain("Последние 7 дней");
  await user.click(field);
  expect(within(screen.getByRole("list", { name: "Готовые периоды" })).getAllByRole("button").map((b) => b.textContent?.replace("✓", ""))).toEqual([
    "Сегодня", "Последние 7 дней", "Последние 30 дней", "Последние 90 дней", "Увесь час",
  ]);
});

test("Ukrainian and Russian count rows correctly", () => {
  const rows = (set: AmoLabels) => [1, 2, 5, 11, 21, 22, 25, 1000].map((n) => set.dataTable.rows(n, String));
  expect(rows(uk)).toEqual(["1 рядок", "2 рядки", "5 рядків", "11 рядків", "21 рядок", "22 рядки", "25 рядків", "1000 рядків"]);
  expect(rows(ru)).toEqual(["1 строка", "2 строки", "5 строк", "11 строк", "21 строка", "22 строки", "25 строк", "1000 строк"]);
});

test.each([["uk", uk], ["ru", ru]])("the %s set has no English left", (_name, set) => {
  const two = Object.assign((n: number) => `${n}`, { toString: () => "2" }); // a number to some labels, the formatter to others
  const words = (v: unknown): string[] => (typeof v === "string" ? [v] : typeof v === "function" ? [String(v(1, two, 3, String))] : Object.values(v as object).flatMap(words));
  expect(words(set).filter((w) => w.trim() === "" || /[a-z]/i.test(w))).toEqual([]);
});

/* ============================================================
   Links
   ============================================================ */
const routed: RenderLink = ({ href, ...rest }) => <a data-routed="" href={href} {...rest} />;
const isRouted = (name: string) => screen.getByRole("link", { name }).hasAttribute("data-routed");

test("every component with an href uses the app's link", async () => {
  render(
    <AmoProvider renderLink={routed}>
      <Button href="/1">b1</Button><Link href="/2">b2</Link><Card href="/3" title="b3" /><Item href="/4" title="b4" />
      <BarList items={[{ label: "b5", value: 1, href: "/5" }]} /><IndexList><IndexRow href="/6" title="b6" /></IndexList><Attachment name="b7" href="/7" />
      <MessageText>{"[b8](/8)"}</MessageText><TopBar brand="b9" /><Breadcrumb items={[{ label: "b10", href: "/10" }, { label: "x" }]} />
      <Pagination page={1} count={2} getHref={(p) => `/${p}`} /><Sidebar groups={[{ id: "a", items: [{ href: "/12", label: "b12" }] }]} />
      <NavigationMenu items={[{ label: "b13", href: "/13" }]} /><DropdownMenu trigger={<Button>menu</Button>} items={[{ label: "b14", href: "/14" }]} />
    </AmoProvider>,
  );
  const links = screen.getAllByRole("link");
  expect(links.filter((a) => !a.hasAttribute("data-routed")).map((a) => a.textContent)).toEqual([]);
  expect(links.length).toBeGreaterThanOrEqual(13);
  await user.click(screen.getByRole("button", { name: "menu" }));
  expect(screen.getByRole("menuitem", { name: "b14" }).hasAttribute("data-routed")).toBe(true);
});

test("links a router can't follow stay plain", () => {
  render(
    <AmoProvider renderLink={routed}>
      <Button href="https://example.com">site</Button><Button href="//example.com">protocol</Button><Link href="mailto:a@example.com">mail</Link>
      <Link href="/a" target="_blank">tab</Link><Link href="/a.csv" download>file</Link><Link href="#part">anchor</Link>
      <MessageText>{"[chat](https://example.com)"}</MessageText><Link href="/a" target="_self">here</Link>
    </AmoProvider>,
  );
  for (const name of ["site", "protocol", "mail", "tab", "file", "anchor", "chat"]) expect(isRouted(name), name).toBe(false);
  expect(isRouted("here")).toBe(true);
  expect(screen.getByRole("link", { name: "chat" })).toHaveProperty("target", "_blank");
});

test("links keep their props, ref and handlers, and a component's own renderLink wins", async () => {
  const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault());
  const ref = vi.fn();
  render(
    <AmoProvider renderLink={routed}>
      <Button href="/a" ref={ref} onClick={onClick} data-x="1" variant="accent">go</Button>
      <Button href="/a" disabled>off</Button>
      <Breadcrumb items={[{ label: "own", href: "/b" }, { label: "x" }]} renderLink={({ href, children }) => <a href={`/base${href}`}>{children}</a>} />
    </AmoProvider>,
  );
  const go = screen.getByRole("link", { name: "go" });
  await user.click(go);
  expect(onClick).toHaveBeenCalledOnce();
  expect(ref).toHaveBeenCalledWith(go);
  expect(go.className).toBe("amo-btn amo-btn--accent");
  expect(go.dataset.x).toBe("1");
  expect(screen.getByText("off").getAttribute("href")).toBeNull();
  expect(screen.getByRole("link", { name: "own" }).getAttribute("href")).toBe("/base/b");
});

test("useAmo gives an app's own components the same settings", () => {
  function Own() {
    const { locale, labels, formatNumber, renderLink } = useAmo();
    const [n] = useState(1234.5);
    return <p>{locale} {labels.dialog.close} {formatNumber(n)} {renderLink({ href: "/a", className: "", children: "own" })}</p>;
  }
  const { container, rerender } = render(<Own />);
  expect(container.textContent).toBe("en-US Close 1,234.5 own");
  rerender(<AmoProvider locale="uk" labels={uk} renderLink={routed}><Own /></AmoProvider>);
  expect(container.textContent?.replace(/\s/g, " ")).toBe("uk Закрити 1 234,5 own");
  expect(isRouted("own")).toBe(true);
});
