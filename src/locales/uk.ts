import type { AmoLabels } from "../labels";

const rules = new Intl.PluralRules("uk");
/** 1 рядок, 2 рядки, 5 рядків. */
const plural = (n: number, one: string, few: string, many: string) => ({ one, few }[rules.select(n) as "one" | "few"] ?? many);

/** Ukrainian labels for `<AmoProvider locale="uk" labels={uk}>`. */
export const uk: AmoLabels = {
  tone: { neutral: "Примітка", info: "До відома", ok: "Стабільно", warn: "Увага", fault: "Збій", busy: "Запуск" },
  accentPicker: { label: "Акцентний колір", custom: "Власний колір" },
  alert: { dismiss: "Закрити" },
  alertDialog: { confirm: "Підтвердити", cancel: "Скасувати", label: "[ Підтвердження ]", faultLabel: "[ Підтвердження ] Це не можна скасувати" },
  attachment: {
    retry: "Повторити", remove: (name) => `Прибрати ${name}`, uploading: (name) => `Завантаження ${name}`, file: "ФАЙЛ",
    units: ["Б", "КБ", "МБ", "ГБ", "ТБ"],
  },
  avatarGroup: { more: (n) => `і ще ${n}` },
  breadcrumb: { label: "Шлях до сторінки" },
  calendar: { previousMonth: "Попередній місяць", nextMonth: "Наступний місяць" },
  carousel: {
    carousel: "карусель", slide: "слайд", slides: (label) => `${label}, слайди`,
    position: (n, total) => `${n} з ${total}`, moved: (n, total) => `Слайд ${n} з ${total}`, goTo: (n) => `Перейти до слайда ${n}`,
    previous: "Попередній слайд", next: "Наступний слайд", play: "Увімкнути показ слайдів", pause: "Зупинити показ слайдів",
  },
  chart: {
    readValues: (label) => `${label}. Клавіші зі стрілками читають значення.`,
    readCells: (label) => `${label}. Клавіші зі стрілками читають клітинки.`,
    table: "Таблиця даних", other: "Інше", count: "Кількість", average: (series) => (series ? `${series}, середнє` : "Середнє"), series: "Ряди", less: "Менше", more: "Більше",
    scale: (max) => `: п’ять відтінків одного кольору, темніший означає більше. Максимум ${max}.`,
  },
  code: { copy: "Копіювати", copied: "Скопійовано", failed: "Не вдалося скопіювати", text: "текст" },
  combobox: { placeholder: "Пошук…", empty: "Нічого не знайдено", toggle: "Показати варіанти" },
  commandPalette: {
    label: "Палітра команд", placeholder: "Введіть команду або запит", empty: "Нічого не знайдено",
    loading: "Триває пошук", move: "Перейти", run: "Виконати", close: "Закрити",
  },
  composer: { send: "Надіслати", stop: "Зупинити", attach: "Додати файли" },
  contextMenu: { label: "Контекстне меню" },
  dataState: { loading: "Завантаження", error: "Не вдалося завантажити", retry: "Спробувати ще раз" },
  dataTable: {
    search: (label) => `Пошук: ${label}`, searchPlaceholder: "Пошук",
    empty: "Тут поки нічого немає", noMatch: "Немає відповідних рядків", clearFilters: "Очистити фільтри", reset: "Скинути",
    sort: "Сортування", ascending: "за зростанням", descending: "за спаданням",
    columns: "Стовпці", resetColumns: "Скинути стовпці",
    export: "Експорт", exportSelected: (n, format) => `Експортувати ${format(n)}`,
    selected: (n, format) => `Вибрано: ${format(n)}`, selectAll: (n, format) => `Вибрати всі ${format(n)}`, clearSelection: "Зняти вибір",
    selectPage: "Вибрати всі рядки на цій сторінці", selectRow: (name) => `Вибрати ${name}`,
    range: (from, to, total, format) => `${format(from)}–${format(to)} з ${format(total)}`,
    rows: (n, format) => `${format(n)} ${plural(n, "рядок", "рядки", "рядків")}`,
    loading: "Завантаження…", pageSize: "Рядків", pages: (label) => `${label}: сторінки`,
  },
  colorEditor: {
    label: "Колір", area: "Насиченість і яскравість", areaValue: (s, b) => `Насиченість ${s}%, яскравість ${b}%`,
    hue: "Відтінок", hueValue: (degrees) => `${degrees}°`, hex: "Код кольору",
  },
  colorPicker: { placeholder: "Виберіть колір", panel: "Вибір кольору", clear: "Очистити" },
  datePicker: { placeholder: "Виберіть дату", panel: "Вибір дати", clear: "Очистити" },
  dialog: { close: "Закрити", label: "Діалог", faultLabel: "[ Збій ]" },
  indexRow: { entry: "ЗАПИС" },
  menubar: { label: "Рядок меню" },
  message: { user: "Ви", assistant: "Асистент" },
  messageScroller: { latest: "До останніх", new: "Нові повідомлення" },
  nav: { main: "Головна навігація", menu: "Меню" },
  otp: { label: (length) => `Код із ${length} ${plural(length, "символу", "символів", "символів")}` },
  pagination: {
    label: "Сторінки", prev: "Назад", next: "Далі", prevPage: "Попередня сторінка", nextPage: "Наступна сторінка", page: (n) => `Сторінка ${n}`,
  },
  progress: { label: "Перебіг" },
  questionnaire: {
    next: "Далі", back: "Назад", submit: "Надіслати", other: "Інше", otherInput: "Ваша відповідь",
    required: "Щоб продовжити, дайте відповідь.", dismiss: "Пропустити все", none: "Без відповіді",
    progress: (step, total) => `${step} з ${total}`,
  },
  rangePicker: {
    placeholder: "Виберіть період", panel: "Вибір періоду", presets: "Готові періоди",
    today: "Сьогодні", last7Days: "Останні 7 днів", last30Days: "Останні 30 днів", last90Days: "Останні 90 днів",
    pickRange: "Виберіть дату початку та кінця", pickEnd: (from) => `Від ${from}: виберіть дату кінця`,
    allTime: "Увесь час", custom: "Інший період",
    lastDays: (days) => `${plural(days, "Останній", "Останні", "Останні")} ${days} ${plural(days, "день", "дні", "днів")}`,
    daysField: "Останні дні", daysLimit: (max) => `Від 1 до ${max}`, apply: "Застосувати",
    upTo: (days) => `Не більше ${days} ${plural(days, "дня", "днів", "днів")}`,
  },
  resizable: { handle: "Змінити розмір" },
  saveBar: {
    region: "Збереження змін", unsaved: "Незбережені зміни",
    changed: (count) => `Зміни в ${count} ${plural(count, "розділі", "розділах", "розділах")}`,
    save: "Зберегти", saving: "Збереження", discard: "Скасувати зміни", failed: (label) => `Не вдалося зберегти: ${label}`,
    leaveTitle: "Піти без збереження?", leaveText: "Ваші зміни буде втрачено.", leave: "Піти", stay: "Залишитися",
  },
  selectMenu: { placeholder: "Виберіть…", empty: "Немає варіантів" },
  sheet: { label: "Панель" },
  shell: { navigation: "Навігація", toggleSidebar: "Згорнути або розгорнути бічну панель", more: "Більше" },
  spinner: { label: "Завантаження" },
  stat: { loading: "Завантаження", up: "Зростання", down: "Спад" },
  table: { empty: "Немає даних", row: "Рядок" },
  toast: { region: "Сповіщення", dismiss: "Закрити сповіщення" },
  toggleGroup: { limit: (max) => `Не більше ${max}. Вимкніть щось, щоб вибрати інше.` },
  trace: { pending: "очікує", running: "виконується", done: "готово", failed: "помилка" },
};
