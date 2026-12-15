import type { PaginationLabels } from "./components/Navigation";
import type { FeedbackTone } from "./components/Feedback";
import type { QuestionnaireLabels, TraceStatus } from "./components/Conversation";

/** Writes a number the way the app's locale does. */
export type FormatNumber = (n: number) => string;

/**
 * Every word the components show or read out, grouped by component. Strings with numbers or names in
 * them are functions: they get the raw number, for plurals, and `format` to write it in the app's locale.
 */
export interface AmoLabels {
  /** State words of alerts and toasts. */
  tone: Record<FeedbackTone, string>;
  accentPicker: { label: string; custom: string };
  alert: { dismiss: string };
  alertDialog: {
    confirm: string;
    cancel: string;
    /** Header bar. */
    label: string;
    /** Header bar of a destructive question. */
    faultLabel: string;
  };
  attachment: {
    retry: string;
    remove: (name: string) => string;
    uploading: (name: string) => string;
    /** On the thumbnail of a file without an extension. */
    file: string;
    /** From bytes to terabytes. */
    units: readonly [string, string, string, string, string];
  };
  avatarGroup: { more: (n: number) => string };
  breadcrumb: { label: string };
  calendar: { previousMonth: string; nextMonth: string };
  carousel: {
    /** Role names, read after the label. */
    carousel: string;
    slide: string;
    slides: (label: string) => string;
    position: (n: number, total: number) => string;
    /** Announced after a move. */
    moved: (n: number, total: number) => string;
    goTo: (n: number) => string;
    previous: string;
    next: string;
    play: string;
    pause: string;
  };
  chart: {
    /** Name of the focusable plot, with a hint for the arrow keys. */
    readValues: (label: string) => string;
    readCells: (label: string) => string;
    /** Opens the data table. */
    table: string;
    /** The small parts of a donut, taken together. */
    other: string;
    /** Name of the values in a histogram. */
    count: string;
    /** Name of the line at the mean, with the name of the series when there are several. */
    average: (series?: string) => string;
    /** Name of the buttons that turn series on and off. */
    series: string;
    /** Ends of the heatmap scale. */
    less: string;
    more: string;
    /** Read after the scale. `max` is already formatted. */
    scale: (max: string) => string;
  };
  chip: { remove: (name: string) => string };
  code: {
    copy: string;
    copied: string;
    failed: string;
    /** Header of a code block without a language. */
    text: string;
  };
  combobox: { placeholder: string; empty: string; toggle: string };
  commandPalette: {
    label: string;
    placeholder: string;
    empty: string;
    loading: string;
    /** Key hints in the footer. */
    move: string;
    run: string;
    close: string;
  };
  composer: { send: string; stop: string; attach: string };
  contextMenu: { label: string };
  dataState: { loading: string; error: string; retry: string };
  dataTable: {
    search: (label: string) => string;
    searchPlaceholder: string;
    empty: string;
    noMatch: string;
    clearFilters: string;
    /** Clears search and filters, in the toolbar. */
    reset: string;
    /** Menu that sorts where there are no headers, and the directions it reads out. */
    sort: string;
    ascending: string;
    descending: string;
    columns: string;
    resetColumns: string;
    export: string;
    exportSelected: (n: number, format: FormatNumber) => string;
    selected: (n: number, format: FormatNumber) => string;
    selectAll: (n: number, format: FormatNumber) => string;
    clearSelection: string;
    selectPage: string;
    selectRow: (name: string) => string;
    /** "1–10 of 200". */
    range: (from: number, to: number, total: number, format: FormatNumber) => string;
    /** "200 rows", when there are no pages or no rows. */
    rows: (n: number, format: FormatNumber) => string;
    loading: string;
    pageSize: string;
    pages: (label: string) => string;
  };
  colorEditor: {
    label: string;
    area: string;
    /** Both in percent. */
    areaValue: (saturation: number, brightness: number) => string;
    hue: string;
    hueValue: (degrees: number) => string;
    hex: string;
  };
  colorPicker: { placeholder: string; panel: string; clear: string };
  datePicker: { placeholder: string; panel: string; clear: string };
  /** What a Field says when its control fails the checks you set on it: `required`, `minLength`, `type="email"`. */
  field: {
    valueMissing: string;
    /** type="email". */
    email: string;
    /** type="url". */
    url: string;
    tooShort: (min: number, format: FormatNumber) => string;
    tooLong: (max: number, format: FormatNumber) => string;
    /** `min` and `max` arrive written already: a number in the app's locale, or a date as the input holds it. */
    rangeUnderflow: (min: string) => string;
    rangeOverflow: (max: string) => string;
    stepMismatch: string;
    patternMismatch: string;
    /** The browser could not read what was typed, as in a number field. */
    badInput: string;
  };
  dialog: {
    close: string;
    /** Header bar. */
    label: string;
    faultLabel: string;
  };
  indexRow: { entry: string };
  menubar: { label: string };
  /** Names for a message without a visible author. */
  message: { user: string; assistant: string };
  messageScroller: { latest: string; new: string };
  /** Names of navigation landmarks and of the menu button. */
  nav: { main: string; menu: string };
  otp: { label: (length: number) => string };
  pagination: PaginationLabels & { label: string };
  progress: { label: string };
  questionnaire: QuestionnaireLabels;
  rangePicker: {
    placeholder: string;
    panel: string;
    presets: string;
    today: string;
    last7Days: string;
    last30Days: string;
    last90Days: string;
    pickRange: string;
    /** After the first click. `from` is already formatted. */
    pickEnd: (from: string) => string;
    allTime: string;
    custom: string;
    /** The range from the days field: "Last 45 days". */
    lastDays: (days: number) => string;
    daysField: string;
    daysLimit: (max: number) => string;
    apply: string;
    /** The longest range. */
    upTo: (days: number) => string;
  };
  resizable: { handle: string };
  saveBar: {
    region: string;
    unsaved: string;
    /** How many sections have changes. */
    changed: (count: number) => string;
    save: string;
    saving: string;
    discard: string;
    /** `label` is the section's name. */
    failed: (label: string) => string;
    leaveTitle: string;
    leaveText: string;
    leave: string;
    stay: string;
  };
  selectMenu: { placeholder: string; empty: string };
  sheet: { label: string };
  shell: { navigation: string; toggleSidebar: string; more: string };
  spinner: { label: string };
  stat: { loading: string; up: string; down: string };
  table: { empty: string; row: string };
  toast: { region: string; dismiss: string };
  toggleGroup: { limit: (max: number) => string };
  trace: Record<TraceStatus, string>;
}

/** Some of the labels. The rest keep their current text. */
export type AmoLabelOverrides = { [Group in keyof AmoLabels]?: Partial<AmoLabels[Group]> };

/** The default labels. */
export const en: AmoLabels = {
  tone: { neutral: "Note", info: "Notice", ok: "Stable", warn: "Caution", fault: "Fault", busy: "Initializing" },
  accentPicker: { label: "Accent color", custom: "Custom color" },
  alert: { dismiss: "Dismiss" },
  alertDialog: { confirm: "Confirm", cancel: "Cancel", label: "[ Confirm ]", faultLabel: "[ Confirm ] Cannot be undone" },
  attachment: {
    retry: "Retry", remove: (name) => `Remove ${name}`, uploading: (name) => `Uploading ${name}`, file: "FILE",
    units: ["B", "KB", "MB", "GB", "TB"],
  },
  avatarGroup: { more: (n) => `and ${n} more` },
  breadcrumb: { label: "Breadcrumb" },
  calendar: { previousMonth: "Previous month", nextMonth: "Next month" },
  carousel: {
    carousel: "carousel", slide: "slide", slides: (label) => `${label}, slides`,
    position: (n, total) => `${n} of ${total}`, moved: (n, total) => `Slide ${n} of ${total}`, goTo: (n) => `Go to slide ${n}`,
    previous: "Previous slide", next: "Next slide", play: "Play slides", pause: "Pause slides",
  },
  chart: {
    readValues: (label) => `${label}. Arrow keys read the values.`,
    readCells: (label) => `${label}. Arrow keys read the cells.`,
    table: "Data table", other: "Other", count: "Count", average: (series) => (series ? `${series}, average` : "Average"), series: "Series", less: "Less", more: "More",
    scale: (max) => `: five shades of one color, darker means more. Max ${max}.`,
  },
  chip: { remove: (name) => `Remove ${name}` },
  code: { copy: "Copy", copied: "Copied", failed: "Copy failed", text: "text" },
  combobox: { placeholder: "Search…", empty: "No matches", toggle: "Show options" },
  commandPalette: {
    label: "Command palette", placeholder: "Type a command or search", empty: "No matches", loading: "Searching", move: "Move", run: "Run", close: "Close",
  },
  composer: { send: "Send", stop: "Stop", attach: "Attach files" },
  contextMenu: { label: "Context menu" },
  dataState: { loading: "Loading", error: "Could not load this", retry: "Try again" },
  dataTable: {
    search: (label) => `Search ${label}`, searchPlaceholder: "Search",
    empty: "Nothing here yet", noMatch: "No rows match", clearFilters: "Clear filters", reset: "Reset",
    sort: "Sort", ascending: "ascending", descending: "descending",
    columns: "Columns", resetColumns: "Reset columns",
    export: "Export", exportSelected: (n, format) => `Export ${format(n)}`,
    selected: (n, format) => `${format(n)} selected`, selectAll: (n, format) => `Select all ${format(n)}`, clearSelection: "Clear",
    selectPage: "Select all rows on this page", selectRow: (name) => `Select ${name}`,
    range: (from, to, total, format) => `${format(from)}–${format(to)} of ${format(total)}`,
    rows: (n, format) => `${format(n)} ${n === 1 ? "row" : "rows"}`,
    loading: "Loading…", pageSize: "Rows", pages: (label) => `${label} pages`,
  },
  colorEditor: {
    label: "Color", area: "Saturation and brightness", areaValue: (s, b) => `Saturation ${s}%, brightness ${b}%`,
    hue: "Hue", hueValue: (degrees) => `${degrees}°`, hex: "Hex",
  },
  colorPicker: { placeholder: "Pick a color", panel: "Choose a color", clear: "Clear" },
  datePicker: { placeholder: "Pick a date", panel: "Choose a date", clear: "Clear" },
  field: {
    valueMissing: "Fill this in.",
    email: "Enter an email address, like name@example.com.",
    url: "Enter a web address that starts with https://.",
    tooShort: (n, format) => `Use at least ${format(n)} ${n === 1 ? "character" : "characters"}.`,
    tooLong: (n, format) => `Use ${format(n)} ${n === 1 ? "character" : "characters"} or fewer.`,
    rangeUnderflow: (min) => `The lowest is ${min}.`,
    rangeOverflow: (max) => `The highest is ${max}.`,
    stepMismatch: "This value isn't one of the allowed steps.",
    patternMismatch: "This isn't in the right format.",
    badInput: "This can't be read. Check what you typed.",
  },
  dialog: { close: "Close", label: "Dialog", faultLabel: "[ Fault ]" },
  indexRow: { entry: "ENTRY" },
  menubar: { label: "Menu bar" },
  message: { user: "You", assistant: "Assistant" },
  messageScroller: { latest: "Latest", new: "New messages" },
  nav: { main: "Main", menu: "Menu" },
  otp: { label: (length) => `${length}-character code` },
  pagination: {
    label: "Pagination", prev: "Prev", next: "Next", prevPage: "Previous page", nextPage: "Next page", page: (n) => `Page ${n}`,
  },
  progress: { label: "Progress" },
  questionnaire: {
    next: "Next", back: "Back", submit: "Submit", other: "Other", otherInput: "Your answer",
    required: "Pick an answer to go on.", dismiss: "Skip all", none: "No answer",
    progress: (step, total) => `${step} of ${total}`,
  },
  rangePicker: {
    placeholder: "Pick a range", panel: "Choose a date range", presets: "Presets",
    today: "Today", last7Days: "Last 7 days", last30Days: "Last 30 days", last90Days: "Last 90 days",
    pickRange: "Pick a start and an end date", pickEnd: (from) => `From ${from}: pick the end date`,
    allTime: "All time", custom: "Custom", lastDays: (days) => (days === 1 ? "Last day" : `Last ${days} days`),
    daysField: "Last days", daysLimit: (max) => `1 to ${max}`, apply: "Apply", upTo: (days) => (days === 1 ? "One day at most" : `Up to ${days} days`),
  },
  resizable: { handle: "Resize" },
  saveBar: {
    region: "Save changes", unsaved: "Unsaved changes", changed: (count) => `Changes in ${count} ${count === 1 ? "section" : "sections"}`,
    save: "Save", saving: "Saving", discard: "Discard", failed: (label) => `Could not save: ${label}`,
    leaveTitle: "Leave without saving?", leaveText: "Your changes will be lost.", leave: "Leave", stay: "Stay",
  },
  selectMenu: { placeholder: "Select…", empty: "No options" },
  sheet: { label: "Panel" },
  shell: { navigation: "Navigation", toggleSidebar: "Toggle sidebar", more: "More" },
  spinner: { label: "Loading" },
  stat: { loading: "Loading", up: "Up", down: "Down" },
  table: { empty: "No data", row: "Row" },
  toast: { region: "Notifications", dismiss: "Dismiss notification" },
  toggleGroup: { limit: (max) => `${max} at most. Turn one off to choose another.` },
  trace: { pending: "waiting", running: "in progress", done: "done", failed: "failed" },
};
