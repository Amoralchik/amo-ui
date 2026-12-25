// AMO/UI — public API.
// Styles are separate: import "amo-ui/styles.css" once at your app root.

export { cx } from "./utils";
export { useChords, type ChordOptions } from "./chords";
export type { ClassValue, Space, SpaceKey, Length, Frame } from "./utils";

export { Theme, useRootTheme, ACCENTS } from "./components/Theme";
export { ThemeProvider, useTheme } from "./components/ThemeProvider";
export type { ThemeControls, ThemeOptions, ThemeProviderProps, ThemeState } from "./components/ThemeProvider";
export { AmoProvider, useAmo } from "./components/Provider";
export type { AmoProviderProps, AmoSettings } from "./components/Provider";
export { en } from "./labels";
export type { AmoLabels, AmoLabelOverrides, FormatNumber } from "./labels";
export { accentStyle, accentTokens, contrast } from "./accent";
export type { AccentSurfaces, AccentTokens } from "./accent";
export type { Accent, AccentValue, Density, HoverMode, ThemeMode, ThemeProps } from "./components/Theme";

export {
  Container, Grid, GridSpan, AutoGrid, Stack, Cluster, Split,
  RailLayout, Section, SectionHead, SectionTitle, Surface, VerticalText,
} from "./components/Layout";
export type {
  GridProps, GridSpanProps, AutoGridProps, FlowProps, SplitProps,
  RailLayoutProps, SectionHeadProps, SectionTitleProps, SurfaceProps,
} from "./components/Layout";

export { Text, Heading, Hl, Mark } from "./components/Typography";
export type { TextProps, TextVariant, HeadingProps, HlProps } from "./components/Typography";

export { Checker, Stripes, Hatch, Dots, GridPaper, QuarterMark, Block } from "./components/Patterns";
export type { PatternProps, GlyphProps } from "./components/Patterns";

export { Button, IconButton, ButtonGroup } from "./components/Button";
export type { ButtonProps, ButtonVariant, ButtonSize, IconButtonProps } from "./components/Button";

export { Link, Tag, Chip, Dot, Status, Meta, KeyValue, Kbd, Divider, Steps } from "./components/Primitives";
export type { LinkProps, Tone, TagProps, ChipProps, DotProps, StatusProps, MetaProps, KeyValueProps, DividerProps, StepsProps } from "./components/Primitives";

export { SaveBar, UnsavedChanges, useDirtySection, useUnsavedChanges } from "./components/SaveBar";
export type {
  DirtySection, DirtySectionOptions, SaveBarProps, UnsavedChangesProps, UnsavedChangesState,
} from "./components/SaveBar";
export { useUnsavedGuard } from "./unsaved";
export type { BlockedNavigation, SectionInfo, UnsavedGuard, UnsavedGuardOptions, UseNavigationBlock } from "./unsaved";
export { useDraft } from "./draft";
export type { Draft } from "./draft";

export { AccentPicker, ColorEditor, ColorPicker, Swatch } from "./components/Color";
export type { AccentPickerProps, ColorEditorProps, ColorPickerProps, SwatchProps } from "./components/Color";

export {
  Form, Field, useField, Fieldset, Input, InputGroup, InputAddon, Textarea, Select,
  Checkbox, Radio, Switch, Range, Segmented,
} from "./components/Form";
export type {
  FormProps, FormValues, ValidateOn, FieldValidate, FieldProps, FieldsetProps, InputProps, SelectProps, SelectOption, CheckboxProps, SwitchProps,
  RangeProps, SegmentedProps, SegmentedOption,
} from "./components/Form";

export { Card, SpecCard, Panel, Stat, Terminal, TerminalComment, TerminalGlyph, CodeBlock, Barcode, barcodeBars } from "./components/Containers";
export type {
  SurfaceTone, CardProps, SpecCardProps, PanelProps, StatProps, TerminalProps, TerminalLine, CodeBlockProps, BarcodeProps,
} from "./components/Containers";

export {
  TopBar, Tabs, Breadcrumb, Pagination, pageRange, CommandPalette, useCommandPalette, useRecentCommands, filterCommands, SiteFooter,
} from "./components/Navigation";
export type {
  RenderLink, NavLinkRenderProps, TopBarProps, TopBarLink, TabsProps, TabItem, BreadcrumbProps, BreadcrumbItem,
  PaginationProps, PaginationLabels, Command, CommandPaletteProps, SiteFooterProps,
} from "./components/Navigation";

export {
  Alert, Progress, Spinner, SpinnerText, Dialog, ToastProvider, useToast,
} from "./components/Feedback";
export type {
  FeedbackTone, AlertProps, ProgressProps, SpinnerProps, DialogProps, ToastProviderProps,
} from "./components/Feedback";

export { toast } from "./toast-store";
export type { Toast, ToastDetails, ToastOptions } from "./toast-store";
export { Tooltip, Truncate } from "./components/Tooltip";
export type { TooltipProps, TruncateProps } from "./components/Tooltip";

export {
  Popover, HoverCard, DropdownMenu, ContextMenu, SelectMenu, Combobox, SearchList, Sheet, Drawer, AlertDialog,
} from "./components/Overlay";
export type {
  PopoverProps, HoverCardProps, DropdownMenuProps, ContextMenuProps, MenuEntry, MenuActionItem, MenuCheckboxItem,
  MenuRadioItem, MenuSeparator, MenuLabel, ListOption, ListGroup, ListSeparator, ListEntry, SelectMenuProps, ComboboxProps, SearchListProps, SheetProps, AlertDialogProps,
  Side, Align,
} from "./components/Overlay";
export type { OpenChangeDetails, OpenChangeHandler, OpenChangeReason } from "./open-change";
export {
  Accordion, Collapsible, Avatar, AvatarGroup, Badge, Skeleton, Empty, DataState, Item, ItemGroup, AspectRatio, ScrollArea, Toggle, ToggleGroup,
} from "./components/Display";
export type {
  AccordionItem, AccordionProps, CollapsibleProps, AvatarProps, AvatarSize, AvatarGroupProps, BadgeProps, SkeletonProps, EmptyProps, DataStateProps,
  ItemProps, ItemGroupProps, AspectRatioProps, ScrollAreaProps, ToggleProps, ToggleGroupItem, ToggleGroupProps,
  ToggleGroupSingleProps, ToggleGroupRequiredProps, ToggleGroupMultipleProps,
} from "./components/Display";
export {
  AppShell, SidebarTrigger, Sidebar, useSidebar, SHELL_MOBILE_QUERY, PageHeader, ResizableGroup, ResizablePanel, NavigationMenu, Menubar,
} from "./components/Shell";
export type {
  AppShellProps, SidebarState, SidebarTriggerProps, SidebarLink, SidebarGroup, SidebarProps, PageHeaderProps, ResizableGroupProps,
  ResizablePanelProps, NavMenuLink, NavMenuItem, NavigationMenuProps, MenubarMenu, MenubarProps,
} from "./components/Shell";
export {
  LineChart, BarChart, ComboChart, Histogram, BarList, Sparkline, DonutChart, SegmentedBar, Heatmap, ChartLegend, formatValue,
} from "./components/Chart";
export { niceTicks, durationTicks, formatDuration, alignPeriods } from "./chart-math";
export type { DurationUnit, NiceTicksOptions } from "./chart-math";
export type {
  ChartColor, ChartSeries, ChartRow, ChartLegendItem, ReferenceLine, LineChartProps, BarChartProps, ComboChartProps, ComboSeries, ChartAxis,
  HistogramProps, BarListItem,
  BarListProps, SparklineProps, ChartPart, DonutChartProps, SegmentedBarProps, HeatmapProps,
} from "./components/Chart";
export { place } from "./position";
export type { PlaceOptions, AnchorRect } from "./position";

export { Table, Marquee, Topo, Ground, CircleIcon, ArcGauge, CornerMeta, IndexList, IndexRow } from "./components/Data";
export type {
  TableProps, TableColumn, SortState, SortDirection, MarqueeProps, TopoProps, GroundProps, CircleIconProps, ArcGaugeProps, CornerMetaProps,
  IndexListProps, IndexRowProps,
} from "./components/Data";
export { seededRandom } from "./utils";
export {
  Calendar, DatePicker, RangePicker, InputOTP, DEFAULT_RANGE_PRESETS, ALL_TIME,
  toISODate, parseISODate, formatDate, formatRange, addDays, addMonths, startOfDay, sameDay,
} from "./components/Dates";
export type {
  CalendarProps, CalendarSingleProps, CalendarRangeProps, DateRange, DatePickerProps,
  RangePickerProps, RangePickerAllTimeProps, RangePreset, RangeValue, AllTime, InputOTPProps,
} from "./components/Dates";
export { rangeBounds, todayIn } from "./time-zone";
export { DataTable, toCSV } from "./components/DataTable";
export { readTableParams, writeTableParams } from "./table-params";
export type { TableParams, TableParamsOptions } from "./table-params";
export type { DataTableColumn, DataTableFilter, DataTableProps, DataTableSelection, FilterValues } from "./components/DataTable";
export { Carousel } from "./components/Carousel";
export type { CarouselProps } from "./components/Carousel";
export {
  Message, Bubble, MessageText, MessageScroller, Suggestions, Trace, Attachment, AttachmentList, Composer, Questionnaire, formatBytes,
} from "./components/Conversation";
export type {
  MessageProps, MessageFrom, BubbleProps, BubbleTone, MessageTextProps, MessageScrollerProps, SuggestionsProps, TraceProps, TraceStep,
  TraceStatus, AttachmentProps, ComposerProps, Question, QuestionOption, Answers, QuestionnaireLabels, QuestionnaireProps,
} from "./components/Conversation";
