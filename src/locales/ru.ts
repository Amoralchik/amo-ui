import type { AmoLabels } from "../labels";

const rules = new Intl.PluralRules("ru");
/** 1 строка, 2 строки, 5 строк. */
const plural = (n: number, one: string, few: string, many: string) => ({ one, few }[rules.select(n) as "one" | "few"] ?? many);

/** Russian labels for `<AmoProvider locale="ru" labels={ru}>`. */
export const ru: AmoLabels = {
  tone: { neutral: "Примечание", info: "К сведению", ok: "Стабильно", warn: "Внимание", fault: "Сбой", busy: "Запуск" },
  accentPicker: { label: "Акцентный цвет", custom: "Свой цвет" },
  alert: { dismiss: "Закрыть" },
  alertDialog: { confirm: "Подтвердить", cancel: "Отмена", label: "[ Подтверждение ]", faultLabel: "[ Подтверждение ] Это нельзя отменить" },
  attachment: {
    retry: "Повторить", remove: (name) => `Убрать ${name}`, uploading: (name) => `Загрузка ${name}`, file: "ФАЙЛ",
    units: ["Б", "КБ", "МБ", "ГБ", "ТБ"],
  },
  avatarGroup: { more: (n) => `и ещё ${n}` },
  breadcrumb: { label: "Путь к странице" },
  calendar: { previousMonth: "Предыдущий месяц", nextMonth: "Следующий месяц" },
  carousel: {
    carousel: "карусель", slide: "слайд", slides: (label) => `${label}, слайды`,
    position: (n, total) => `${n} из ${total}`, moved: (n, total) => `Слайд ${n} из ${total}`, goTo: (n) => `Перейти к слайду ${n}`,
    previous: "Предыдущий слайд", next: "Следующий слайд", play: "Включить показ слайдов", pause: "Остановить показ слайдов",
  },
  chart: {
    readValues: (label) => `${label}. Клавиши со стрелками читают значения.`,
    readCells: (label) => `${label}. Клавиши со стрелками читают ячейки.`,
    table: "Таблица данных", other: "Другое", count: "Количество", average: (series) => (series ? `${series}, среднее` : "Среднее"), series: "Ряды", less: "Меньше", more: "Больше",
    scale: (max) => `: пять оттенков одного цвета, темнее значит больше. Максимум ${max}.`,
  },
  code: { copy: "Копировать", copied: "Скопировано", failed: "Не удалось скопировать", text: "текст" },
  combobox: { placeholder: "Поиск…", empty: "Ничего не найдено", toggle: "Показать варианты" },
  commandPalette: {
    label: "Палитра команд", placeholder: "Введите команду или запрос", empty: "Ничего не найдено",
    loading: "Идёт поиск", move: "Перейти", run: "Выполнить", close: "Закрыть",
  },
  composer: { send: "Отправить", stop: "Остановить", attach: "Добавить файлы" },
  contextMenu: { label: "Контекстное меню" },
  dataState: { loading: "Загрузка", error: "Не удалось загрузить", retry: "Попробовать ещё раз" },
  dataTable: {
    search: (label) => `Поиск: ${label}`, searchPlaceholder: "Поиск",
    empty: "Здесь пока ничего нет", noMatch: "Нет подходящих строк", clearFilters: "Очистить фильтры", reset: "Сбросить",
    sort: "Сортировка", ascending: "по возрастанию", descending: "по убыванию",
    columns: "Столбцы", resetColumns: "Сбросить столбцы",
    export: "Экспорт", exportSelected: (n, format) => `Экспортировать ${format(n)}`,
    selected: (n, format) => `Выбрано: ${format(n)}`, selectAll: (n, format) => `Выбрать все ${format(n)}`, clearSelection: "Снять выбор",
    selectPage: "Выбрать все строки на этой странице", selectRow: (name) => `Выбрать ${name}`,
    range: (from, to, total, format) => `${format(from)}–${format(to)} из ${format(total)}`,
    rows: (n, format) => `${format(n)} ${plural(n, "строка", "строки", "строк")}`,
    loading: "Загрузка…", pageSize: "Строк", pages: (label) => `${label}: страницы`,
  },
  colorEditor: {
    label: "Цвет", area: "Насыщенность и яркость", areaValue: (s, b) => `Насыщенность ${s}%, яркость ${b}%`,
    hue: "Оттенок", hueValue: (degrees) => `${degrees}°`, hex: "Код цвета",
  },
  colorPicker: { placeholder: "Выберите цвет", panel: "Выбор цвета", clear: "Очистить" },
  datePicker: { placeholder: "Выберите дату", panel: "Выбор даты", clear: "Очистить" },
  dialog: { close: "Закрыть", label: "Диалог", faultLabel: "[ Сбой ]" },
  indexRow: { entry: "ЗАПИСЬ" },
  menubar: { label: "Строка меню" },
  message: { user: "Вы", assistant: "Ассистент" },
  messageScroller: { latest: "К последним", new: "Новые сообщения" },
  nav: { main: "Главная навигация", menu: "Меню" },
  otp: { label: (length) => `Код из ${length} ${plural(length, "символа", "символов", "символов")}` },
  pagination: {
    label: "Страницы", prev: "Назад", next: "Далее", prevPage: "Предыдущая страница", nextPage: "Следующая страница", page: (n) => `Страница ${n}`,
  },
  progress: { label: "Ход выполнения" },
  questionnaire: {
    next: "Далее", back: "Назад", submit: "Отправить", other: "Другое", otherInput: "Ваш ответ",
    required: "Чтобы продолжить, дайте ответ.", dismiss: "Пропустить всё", none: "Без ответа",
    progress: (step, total) => `${step} из ${total}`,
  },
  rangePicker: {
    placeholder: "Выберите период", panel: "Выбор периода", presets: "Готовые периоды",
    today: "Сегодня", last7Days: "Последние 7 дней", last30Days: "Последние 30 дней", last90Days: "Последние 90 дней",
    pickRange: "Выберите дату начала и конца", pickEnd: (from) => `С ${from}: выберите дату конца`,
    allTime: "Всё время", custom: "Другой период",
    lastDays: (days) => `${plural(days, "Последний", "Последние", "Последние")} ${days} ${plural(days, "день", "дня", "дней")}`,
    daysField: "Последние дни", daysLimit: (max) => `От 1 до ${max}`, apply: "Применить",
    upTo: (days) => `Не больше ${days} ${plural(days, "дня", "дней", "дней")}`,
  },
  resizable: { handle: "Изменить размер" },
  saveBar: {
    region: "Сохранение изменений", unsaved: "Несохранённые изменения",
    changed: (count) => `Изменения в ${count} ${plural(count, "разделе", "разделах", "разделах")}`,
    save: "Сохранить", saving: "Сохранение", discard: "Отменить изменения", failed: (label) => `Не удалось сохранить: ${label}`,
    leaveTitle: "Уйти без сохранения?", leaveText: "Ваши изменения будут потеряны.", leave: "Уйти", stay: "Остаться",
  },
  selectMenu: { placeholder: "Выберите…", empty: "Нет вариантов" },
  sheet: { label: "Панель" },
  shell: { navigation: "Навигация", toggleSidebar: "Свернуть или развернуть боковую панель", more: "Ещё" },
  spinner: { label: "Загрузка" },
  stat: { loading: "Загрузка", up: "Рост", down: "Спад" },
  table: { empty: "Нет данных", row: "Строка" },
  toast: { region: "Уведомления", dismiss: "Закрыть уведомление" },
  toggleGroup: { limit: (max) => `Не больше ${max}. Выключите что-то, чтобы выбрать другое.` },
  trace: { pending: "ожидает", running: "выполняется", done: "готово", failed: "ошибка" },
};
