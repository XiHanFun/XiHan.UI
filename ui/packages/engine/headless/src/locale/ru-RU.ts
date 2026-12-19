/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 俄语语言包。

import type { KeyTextTable } from '@xihan-ui/core/hotkey'
import type { CalendarView } from '../shared/calendar/grid'
import type { ChartDatumDetails } from '../shared/chart/types'
import type { XhLocale, XhLocaleTranslations } from './types'
import { keyText } from '@xihan-ui/core/hotkey'
import { calendarStepSpan } from './calendar-step'
import { FILTER_BUILDER_EN_US, FORMAT_INPUT_EN_US } from './en-US'
import { expressionFunctionEnUS, expressionIssueEnUS, expressionParamEnUS } from './expression-input-messages'

/** 读屏念的键名：修饰键在 Mac 与其余平台上叫法不同。 */
const KEY_NAME: KeyTextTable = {
  'Alt': { mac: 'Option', other: 'Alt' },
  'Control': { mac: 'Control', other: 'Ctrl' },
  'Meta': { mac: 'Command', other: 'Windows' },
  'Shift': 'Shift',
  ' ': 'Пробел',
  'ArrowDown': 'Стрелка вниз',
  'ArrowLeft': 'Стрелка влево',
  'ArrowRight': 'Стрелка вправо',
  'ArrowUp': 'Стрелка вверх',
  'Backspace': 'Backspace',
  'Delete': 'Delete',
  'Enter': 'Enter',
  'Escape': 'Escape',
  'Tab': 'Tab',
}

/** 键帽上写的字：Mac 用系统符号。 */
const KEY_LABEL: KeyTextTable = {
  'Alt': { mac: '⌥', other: 'Alt' },
  'Control': { mac: '⌃', other: 'Ctrl' },
  'Meta': { mac: '⌘', other: 'Win' },
  'Shift': { mac: '⇧', other: 'Shift' },
  ' ': 'Пробел',
  'ArrowDown': '↓',
  'ArrowLeft': '←',
  'ArrowRight': '→',
  'ArrowUp': '↑',
  'Backspace': { mac: '⌫', other: 'Backspace' },
  'Delete': { mac: '⌦', other: 'Del' },
  'Enter': { mac: '⏎', other: 'Enter' },
  'Escape': { mac: '⎋', other: 'Esc' },
  'Tab': { mac: '⇥', other: 'Tab' },
}

const EDGE = {
  n: 'верхний край',
  s: 'нижний край',
  e: 'правый край',
  w: 'левый край',
  ne: 'правый верхний угол',
  nw: 'левый верхний угол',
  se: 'правый нижний угол',
  sw: 'левый нижний угол',
} as const

const COLOR_CHANNEL = {
  hue: 'Оттенок',
  saturation: 'Насыщенность',
  brightness: 'Яркость',
  alpha: 'Альфа-канал',
  red: 'Красный',
  green: 'Зелёный',
  blue: 'Синий',
} as const

const COLOR_UNIT = { hue: '°', saturation: '%', brightness: '%', alpha: '%', red: '', green: '', blue: '' } as const

// 名词随数量取形：个位 1（11 除外）取单数，个位 2–4（12–14 除外）取少数，其余取多数。
function plural(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10
  const mod100 = count % 100
  // 单数形：1、21、31…
  if (mod10 === 1 && mod100 !== 11)
    return one
  // 少数形：2–4、22–24…
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14))
    return few
  return many
}

const tagged = {
  deleteItem: (label: string) => `Удалить: ${label}`,
  overflowTag: (count: number) => `+${count}`,
}

const segments = { hour: 'час', minute: 'минута', second: 'секунда', dayPeriod: 'ДП/ПП' }

const CALENDAR_PREV = ['Предыдущий месяц', 'Предыдущий год', 'Предыдущее десятилетие', 'Предыдущий век'] as const
const CALENDAR_NEXT = ['Следующий месяц', 'Следующий год', 'Следующее десятилетие', 'Следующий век'] as const

const calendar = {
  todayDate: (date: string) => `Сегодня, ${date}`,
  prevTrigger: (view: CalendarView) => CALENDAR_PREV[calendarStepSpan(view, false)],
  nextTrigger: (view: CalendarView) => CALENDAR_NEXT[calendarStepSpan(view, false)],
  prevYearTrigger: (view: CalendarView) => CALENDAR_PREV[calendarStepSpan(view, true)],
  nextYearTrigger: (view: CalendarView) => CALENDAR_NEXT[calendarStepSpan(view, true)],
}

const rangeCalendar = {
  ...calendar,
  startRangeSelectionPrompt: 'Нажмите, чтобы начать выбор диапазона дат',
  finishRangeSelectionPrompt: 'Нажмите, чтобы завершить выбор диапазона дат',
  selectedRange: (start: string, end: string) => `Выбранный диапазон: ${start} – ${end}`,
}

const drag = {
  moved: (name: string, position: number, total: number) => `Элемент «${name}» перемещён на позицию ${position} из ${total}.`,
  dropped: (name: string, position: number) => `Элемент «${name}» помещён на позицию ${position}.`,
  canceled: (name: string, position: number) => `Перемещение отменено. Элемент «${name}» возвращён на позицию ${position}.`,
  rejected: (name: string) => `Элемент «${name}» нельзя поместить сюда.`,
  movedInto: (name: string, into: string, position: number, total: number) =>
    `Элемент «${name}» перемещён. Расположение: ${into}, позиция ${position} из ${total}.`,
  droppedInto: (name: string, into: string, position: number) => `Элемент «${name}» помещён. Расположение: ${into}, позиция ${position}.`,
  canceledInto: (name: string, into: string, position: number) =>
    `Перемещение отменено. Элемент «${name}» возвращён. Расположение: ${into}, позиция ${position}.`,
  rootLevel: 'верхний уровень',
}

const chart = {
  chartRoleDescription: 'диаграмма',
  seriesRoleDescription: 'ряд',
  legendLabel: 'Легенда',
  missingValue: 'Нет значения',
  emptyText: 'Нет данных',
  loadingText: 'Загрузка…',
  otherLabel: 'Прочее',
  tableCaption: 'Таблица данных',
  datumLabel: (details: ChartDatumDetails) =>
    `${details.formatted.key ?? String(details.key)}, ${details.seriesName} ${details.formatted.value ?? ''}`,
}

const NO_DATA = 'Нет данных.'

const translations = {
  'alert': { close: 'Закрыть' },
  'anchor': { root: 'Навигация по разделам' },
  'approval': {
    scopes: 'Разрешения',
    note: 'Примечание',
    reason: 'Причина отказа',
    pending: 'Ожидает вашего решения',
    approved: 'Одобрено',
    denied: 'Отклонено',
    expired: 'Срок истёк, запрос отклонён',
  },
  'back-top': { trigger: 'Наверх' },
  'breadcrumb': { root: 'Навигационная цепочка', ellipsis: 'Показать полный путь' },
  'calendar-picker': calendar,
  'calendar-range-picker': rangeCalendar,
  'carousel': {
    root: 'Карусель',
    rootRoleDescription: 'карусель',
    itemRoleDescription: 'слайд',
    prevTrigger: 'Предыдущий слайд',
    nextTrigger: 'Следующий слайд',
    autoplayTriggerPlay: 'Запустить автоматический показ слайдов',
    autoplayTriggerPause: 'Остановить автоматический показ слайдов',
    indicatorGroup: 'Выберите слайд для показа',
    indicator: page => `Перейти к слайду ${page}`,
    item: (index, count) => `${index} из ${count}`,
  },
  'cartesian-chart': {
    ...chart,
    keyLabel: 'Категория',
    seriesLabel: 'Ряд',
    valueLabel: 'Значение',
    sizeLabel: 'Размер',
    colorLabel: 'Цвет',
    referenceLabel: 'Ориентир',
    averageLabel: 'Среднее',
    ohlcLabel: ({ open, high, low, close }) => `Открытие ${open}, максимум ${high}, минимум ${low}, закрытие ${close}`,
    ohlcColumns: { open: 'Открытие', high: 'Максимум', low: 'Минимум', close: 'Закрытие' },
    boxLabel: ({ min, q1, median, q3, max }) =>
      `Минимум ${min}, первый квартиль ${q1}, медиана ${median}, третий квартиль ${q3}, максимум ${max}`,
    boxColumns: { min: 'Минимум', q1: 'Первый квартиль', median: 'Медиана', q3: 'Третий квартиль', max: 'Максимум', outliers: 'Выбросы' },
    zoomLabel: 'Масштаб',
    zoomStartLabel: 'Начало окна',
    zoomEndLabel: 'Конец окна',
    aggregatedCaption: ({ caption, rows, ranges }) => `${caption} (строк: ${rows}, диапазонов: ${ranges})`,
    annotationSummary: items => items.map(item => `${item.label}${item.series ? ` (${item.series})` : ''}: ${item.value}.`).join(' '),
    // 直角坐标图的读屏摘要：先报系列数与范围，再逐系列报最低与最高
    summary: (model) => {
      // 一个数据点都没有：只报无数据
      if (!model.range || model.series.every(s => s.count === 0))
        return NO_DATA
      const { first, last, count } = model.range
      const head = `${model.seriesCount} ${plural(model.seriesCount, 'ряд', 'ряда', 'рядов')}, ${count} ${plural(count, 'точка', 'точки', 'точек')}, диапазон: ${first} – ${last}.`
      const lines = model.series.flatMap((s) => {
        // 这个系列没有数值：跳过不报
        if (!s.min || !s.max)
          return []
        // 最低与最高是同一点（只有一个点）：只报一次
        if (s.min.key === s.max.key && s.min.value === s.max.value)
          return `${s.name}: ${s.max.value} (${s.max.key}).`
        return `${s.name}: минимум ${s.min.value} (${s.min.key}), максимум ${s.max.value} (${s.max.key}).`
      })
      return [head, ...lines].join(' ')
    },
  },
  'cascader': {
    ...tagged,
    empty: 'Нет данных',
    noMatch: 'Нет совпадений',
    loading: 'Загрузка',
    branchError: 'Не удалось загрузить вложенные элементы',
    retry: 'Повторить',
    column: 'Варианты',
    searchInput: 'Поиск',
    searchList: 'Результаты поиска',
    clearTrigger: 'Очистить',
  },
  'citation': {
    sources: 'Источники',
    preview: 'Предпросмотр источника',
    closePreview: 'Закрыть предпросмотр источника',
    citation: (index, title) => `Источник ${index}: ${title}`,
    citations: indexes => `Источники ${indexes.join(', ')}`,
    previousSource: 'Предыдущий источник',
    nextSource: 'Следующий источник',
    document: 'Документ',
    previewLinkSource: 'Открыть источник',
    previewLinkDocument: 'Открыть документ',
  },
  'clipboard': { copied: 'Скопировано' },
  'code-view': {
    code: 'Код',
    expand: 'Развернуть код',
    collapse: 'Свернуть код',
    foldBlock: (first, last) => (first === last ? `Строка ${first}` : `Строки ${first}–${last}`),
  },
  'color-field': { clearTrigger: 'Очистить' },
  'color-picker': {
    ...tagged,
    area: 'Насыщенность и яркость',
    areaValueText: (saturation, brightness) => `Насыщенность ${saturation}%, яркость ${brightness}%`,
    channel: channel => COLOR_CHANNEL[channel],
    channelValueText: (channel, value) => `${value}${COLOR_UNIT[channel]}`,
    input: channel => ({ hex: 'HEX-код', r: 'Красный', g: 'Зелёный', b: 'Синий', a: 'Альфа-канал' })[channel],
    swatch: value => `Цвет ${value}`,
    swatchGroup: 'Образцы цветов',
    recentSwatchGroup: 'Недавние цвета',
    eyeDropperTrigger: 'Выбрать цвет на экране',
    confirmTrigger: 'Добавить',
    placeholder: 'Цвет не выбран',
    clearTrigger: 'Очистить',
  },
  'color-slider': {
    label: channel => COLOR_CHANNEL[channel],
    valueText: (channel, value) => `${value}${COLOR_UNIT[channel]}`,
  },
  'color-swatch-picker': { group: 'Образцы цветов', swatch: value => `Цвет ${value}` },
  'combobox': { ...tagged, trigger: 'Показать варианты', clearTrigger: 'Очистить', loading: 'Загрузка' },
  'command': { title: 'Палитра команд', input: 'Поиск команд', list: 'Команды' },
  'context-menu': { content: 'Контекстное меню' },
  'date-field': {
    ...segments,
    year: 'год',
    quarter: 'квартал',
    month: 'месяц',
    week: 'неделя года',
    day: 'день',
    clearTrigger: 'Очистить',
  },
  'date-picker': { ...tagged, ...segments, ...calendar, presets: 'Быстрый выбор', clearTrigger: 'Очистить', confirmTrigger: 'Применить' },
  'date-range-picker': {
    ...segments,
    ...rangeCalendar,
    startDate: 'Дата начала',
    endDate: 'Дата окончания',
    startTime: 'Время начала',
    endTime: 'Время окончания',
    presets: 'Быстрый выбор',
    clearTrigger: 'Очистить',
    confirmTrigger: 'Применить',
  },
  'dialog': {
    close: 'Закрыть',
    dragTrigger: 'Переместить диалоговое окно',
    ok: 'ОК',
    cancel: 'Отмена',
    actionError: 'Не удалось выполнить действие. Повторите попытку.',
  },
  'diff-view': {
    added: 'Добавлено',
    removed: 'Удалено',
    unchanged: 'Без изменений',
    expandGap: count => `Показать ${count} ${plural(count, 'скрытую строку', 'скрытые строки', 'скрытых строк')}`,
    diff: 'Различия',
    noChanges: 'Нет изменений',
    truncated: count => `Обрезано и не показано строк: ${count}`,
    commentOn: (line, side) => `Комментировать строку ${line} ${side === 'old' ? 'старой' : 'новой'} версии`,
  },
  'drawer': { close: 'Закрыть', resizeTrigger: 'Изменить размер выдвижной панели', ok: 'ОК', cancel: 'Отмена' },
  'expression-input': {
    content: 'Подсказки',
    noMatches: 'Совпадений нет',
    kindVariable: 'Переменная',
    kindFunction: 'Функция',
    position: (line, column) => (line === null ? `Столбец ${column}` : `Строка ${line}, столбец ${column}`),
    issueRow: (position, message) => `${position}: ${message}`,
    paramOrdinal: index => `аргумент ${index}`,
    issue: expressionIssueEnUS,
    param: expressionParamEnUS,
    functionDescription: expressionFunctionEnUS,
  },
  'field-array': {
    deleteItem: (index, count) => `Удалить строку ${index} из ${count}`,
    moveUpTrigger: (index, count) => `Переместить строку ${index} из ${count} вверх`,
    moveDownTrigger: (index, count) => `Переместить строку ${index} из ${count} вниз`,
    addTrigger: 'Добавить строку',
  },
  'file-upload': {
    deleteItem: file => `Удалить: ${file.name}`,
    clearTrigger: 'Удалить все файлы',
    dropzone: 'Перетащите файлы сюда или нажмите, чтобы выбрать',
  },
  'filter-builder': {
    logic: logic => (logic === 'and' ? 'Все' : 'Любое'),
    match: 'Совпадение',
    group: logic => (logic === 'and' ? 'Выполняются все условия ниже' : 'Выполняется любое из условий ниже'),
    condition: number => `Условие ${number}`,
    field: number => `Поле условия ${number}`,
    operator: number => `Оператор условия ${number}`,
    operand: (number, end) => (end === 'from' ? `Начальное значение условия ${number}` : end === 'to' ? `Конечное значение условия ${number}` : `Значение условия ${number}`),
    source: number => `Источник значения условия ${number}`,
    sourceOption: source => (source === 'value' ? 'Значение' : 'Параметр'),
    operatorOption: operator => ({ eq: 'равно', neq: 'не равно', gt: 'больше', gte: 'не меньше', lt: 'меньше', lte: 'не больше', between: 'между', in: 'в списке', notIn: 'не в списке', contains: 'содержит', notContains: 'не содержит', startsWith: 'начинается с', endsWith: 'заканчивается на', isEmpty: 'пусто', isNotEmpty: 'не пусто' })[operator],
    ignoreCase: 'Без учёта регистра',
    rangeSeparator: 'до',
    booleanOption: value => (value ? 'Да' : 'Нет'),
    addCondition: 'Добавить условие',
    addGroup: 'Добавить группу',
    removeCondition: number => `Удалить условие ${number}`,
    removeGroup: 'Удалить группу',
    empty: 'Условий пока нет',
    added: number => `Условие ${number} добавлено`,
    removed: number => `Условие ${number} удалено`,
    moved: number => `Условие ${number} перемещено`,
    issue: FILTER_BUILDER_EN_US.issue,
  },
  'float-button': { trigger: 'Действия' },
  'floating-panel': {
    dragTrigger: 'Переместить панель',
    resizeTrigger: edge => `Изменить размер: ${EDGE[edge]}`,
    resizeValueText: size => `Ширина ${Math.round(size.width)}, высота ${Math.round(size.height)}`,
    windowStateTrigger: state => ({ default: 'Восстановить панель', maximized: 'Развернуть панель', minimized: 'Свернуть панель' })[state],
    close: 'Закрыть',
  },
  'form': {
    required: 'Поле «{name}» обязательно для заполнения',
    type: {
      string: 'Поле «{name}» должно быть строкой',
      number: 'Поле «{name}» должно быть числом',
      integer: 'Поле «{name}» должно быть целым числом',
      email: 'Поле «{name}» должно содержать корректный адрес электронной почты',
      url: 'Поле «{name}» должно содержать корректный URL',
      array: 'Поле «{name}» должно быть списком',
    },
    minLength: 'Поле «{name}» должно содержать не менее {min} симв.',
    maxLength: 'Поле «{name}» должно содержать не более {max} симв.',
    minNumber: 'Значение поля «{name}» должно быть не меньше {min}',
    maxNumber: 'Значение поля «{name}» должно быть не больше {max}',
    pattern: 'Поле «{name}» не соответствует требуемому формату',
  },
  'format-input': {
    kind: 'Формат',
    mixed: 'Несколько значений',
    kindOption: kind => ({ 'none': 'Без формата', 'number': 'Число', 'percent': 'Процент', 'date': 'Дата', 'rmb-upper': 'Юани прописью', 'numeral': 'Цифры' })[kind],
    decimalsMode: 'Знаки после запятой',
    decimalsModeOption: mode => ({ fixed: 'Фиксировано', range: 'Диапазон', exact: 'Как есть' })[mode],
    decimals: 'Знаков',
    minDecimals: 'Минимум',
    maxDecimals: 'Максимум',
    grouping: 'Разделитель тысяч',
    rounding: 'Округление',
    roundingOption: rounding => ({ 'half-up': 'Математическое', 'half-even': 'Банковское', 'floor': 'Вниз', 'ceil': 'Вверх', 'down': 'Отбросить' })[rounding],
    pattern: 'Шаблон',
    patternHint: 'yyyy год, MM месяц, dd день, HH час, mm минута, ss секунда, SSS миллисекунда',
    numeralStyle: 'Стиль',
    numeralStyleOption: style => ({ 'roman-upper': 'Римские (прописные)', 'roman-lower': 'Римские (строчные)', 'cn-lower': 'Китайские', 'cn-upper': 'Китайские (финансовые)' })[style],
    preview: text => `Пример: ${text}`,
    sampleUnavailable: 'Значение примера не подходит к этому формату',
    issue: FORMAT_INPUT_EN_US.issue,
  },
  'funnel-chart': {
    ...chart,
    datumLabel: (details) => {
      const head = `${details.seriesName}, ${details.formatted.value ?? ''}`
      return details.formatted.previous ? `${head}, ${details.formatted.previous} от предыдущего этапа` : head
    },
    nameLabel: 'Этап',
    valueLabel: 'Значение',
    previousLabel: 'От предыдущего',
    firstLabel: 'От первого',
    // 漏斗图的读屏摘要：阶段数与首末值，再补整体转化率和流失最多的一步
    summary: (model) => {
      // 没有阶段：只报无数据
      if (model.stageCount === 0 || !model.first || !model.last)
        return NO_DATA
      // 只有一个阶段：没有转化可言，报它自己就够
      if (model.stageCount === 1)
        return `1 этап: ${model.first.name} ${model.first.value}.`
      const parts = [
        `${model.stageCount} ${plural(model.stageCount, 'этап', 'этапа', 'этапов')}. Первый: ${model.first.name} (${model.first.value}), последний: ${model.last.name} (${model.last.value}).`,
      ]
      // 算得出整体转化率才报
      if (model.overall)
        parts.push(`Общая конверсия: ${model.overall}.`)
      // 有流失才指出流失最多的一步
      if (model.steepest)
        parts.push(`Наибольшее падение: ${model.steepest.from} – ${model.steepest.to}, осталось ${model.steepest.rate}.`)
      return parts.join(' ')
    },
  },
  'graph-chart': {
    ...chart,
    // 节点的读屏名称：所属系列、数值（有才报）、连线条数
    datumLabel: (details) => {
      const parts = [details.seriesName]
      // 节点带数值才报数值
      if (details.formatted.value)
        parts.push(details.formatted.value)
      parts.push(`связей: ${details.formatted.links ?? '0'}`)
      return parts.join(', ')
    },
    sourceLabel: 'Источник',
    targetLabel: 'Цель',
    valueLabel: 'Значение',
    linkLabel: 'Подпись',
    linksLabel: 'Связи',
    incomingLabel: 'Входящие',
    outgoingLabel: 'Исходящие',
    // 关系图的读屏摘要：节点与连线总数，再报连线最多的节点
    summary: (model) => {
      // 没有节点：只报无数据
      if (model.nodeCount === 0)
        return NO_DATA
      const head = `${model.nodeCount} ${plural(model.nodeCount, 'узел', 'узла', 'узлов')}, ${model.linkCount} ${plural(model.linkCount, 'связь', 'связи', 'связей')}.`
      return model.hub
        ? `${head} Больше всего связей: ${model.hub.name} (${model.hub.degree} ${plural(model.hub.degree, 'связь', 'связи', 'связей')}).`
        : head
    },
  },
  'grid-list': { root: 'Элементы' },
  'heatmap': {
    gridLabel: 'Тепловая карта активности',
    cellLabel: details => `${details.date}: ${details.formatted.value}`,
    matrixCellLabel: details => `${details.row} ${details.column}: ${details.formatted.value}`,
    legendLabel: 'Уровень активности',
    legendLow: 'Меньше',
    legendHigh: 'Больше',
    emptyText: chart.emptyText,
    loadingText: chart.loadingText,
  },
  'hierarchy-chart': {
    ...chart,
    chartRoleDescription: 'древовидная диаграмма',
    datumLabel: (details) => {
      const head = `${details.seriesName}, ${details.formatted.value ?? ''}`
      return details.formatted.parentShare ? `${head}, ${details.formatted.parentShare} от группы «${details.formatted.parent ?? ''}»` : head
    },
    rootLabel: 'Все',
    pathLabel: 'Путь',
    nameLabel: 'Путь',
    valueLabel: 'Значение',
    levelLabel: level => `Уровень ${level}`,
    parentShareLabel: 'Доля от группы',
    rootShareLabel: 'Доля от итога',
    // 层级图的读屏摘要：当前层的项数与合计，再报最大的一项
    summary: (model) => {
      // 当前层没有子项：只报无数据
      if (model.childCount === 0)
        return NO_DATA
      const head = `${model.root}: ${model.childCount} ${plural(model.childCount, 'элемент', 'элемента', 'элементов')}, итого ${model.total}.`
      return model.largest ? `${head} Наибольший: ${model.largest.name} ${model.largest.value} (${model.largest.share}).` : head
    },
  },
  'image-cropper': {
    cropArea: 'Область обрезки',
    valueText: rect => `X ${rect.x}, Y ${rect.y}, ширина ${rect.width}, высота ${rect.height}`,
    handleTopLeft: 'Маркер левого верхнего угла',
    handleTop: 'Маркер верхнего края',
    handleTopRight: 'Маркер правого верхнего угла',
    handleRight: 'Маркер правого края',
    handleBottomRight: 'Маркер правого нижнего угла',
    handleBottom: 'Маркер нижнего края',
    handleBottomLeft: 'Маркер левого нижнего угла',
    handleLeft: 'Маркер левого края',
    zoomSlider: 'Масштаб',
    rotateSlider: 'Поворот',
    flipHorizontal: 'Отразить по горизонтали',
    flipVertical: 'Отразить по вертикали',
  },
  'image-viewer': {
    content: 'Просмотр изображения',
    toolbar: 'Инструменты изображения',
    close: 'Закрыть',
    zoomIn: 'Увеличить',
    zoomOut: 'Уменьшить',
    rotateLeft: 'Повернуть влево',
    rotateRight: 'Повернуть вправо',
    flipHorizontal: 'Отразить по горизонтали',
    flipVertical: 'Отразить по вертикали',
    reset: 'Сбросить',
    prev: 'Предыдущее изображение',
    next: 'Следующее изображение',
    counter: (index, count) => `${index} / ${count}`,
  },
  'json-viewer': {
    text: 'Исходный код JSON',
    tree: 'JSON',
    root: 'корень',
    objectPreview: count => `{…} ${count}`,
    arrayPreview: count => `[…] ${count}`,
    collapsedBranchLabel: (name, count) => `${name}, ${count} ${plural(count, 'элемент', 'элемента', 'элементов')}`,
    moreItems: count => `… ещё ${count}`,
    empty: 'Нет данных',
    toolbar: 'Инструменты JSON',
    expandAll: 'Развернуть всё',
    collapseAll: 'Свернуть всё',
    wrap: 'Перенос строк',
    copy: 'Копировать JSON',
    copied: 'Скопировано',
    showText: 'Показать исходный JSON',
    showTree: 'Показать дерево',
  },
  'kbd': {
    keyName: (key, platform) => keyText(KEY_NAME, key, platform),
    keyLabel: (key, platform) => keyText(KEY_LABEL, key, platform),
    hotkey: names => names.join(' + '),
  },
  'listbox': { empty: 'Нет данных', loading: 'Загрузка' },
  'loading-bar': { root: 'Загрузка' },
  'log': { log: 'Журнал', scrollToBottom: 'Прокрутить в конец' },
  'markdown-stream': { completed: 'Ответ готов' },
  'marquee': { autoplayTriggerPause: 'Приостановить прокрутку', autoplayTriggerPlay: 'Возобновить прокрутку' },
  'mention': { content: 'Упоминания', empty: 'Нет совпадений', loading: 'Загрузка' },
  'menubar': { root: 'Строка меню' },
  'message-feed': {
    feed: 'Беседа',
    scrollToBottom: 'Прокрутить в конец',
    scrollToBottomUnread: count => `Прокрутить в конец, ${count} ${plural(count, 'новое сообщение', 'новых сообщения', 'новых сообщений')}`,
    item: (position, size, role) => {
      const who = role == null ? '' : `, ${({ user: 'пользователь', assistant: 'ассистент', system: 'система' })[role]}`
      return size > 0 ? `Сообщение ${position} из ${size}${who}` : `Сообщение ${position}${who}`
    },
  },
  'navigation-menu': { root: 'Основная навигация' },
  'notification': { region: 'Уведомления', close: 'Закрыть' },
  'pagination': {
    root: 'Навигация по страницам',
    firstTrigger: 'Первая страница',
    prevTrigger: 'Предыдущая страница',
    nextTrigger: 'Следующая страница',
    lastTrigger: 'Последняя страница',
    item: page => `Страница ${page}`,
    ellipsis: count => `Ещё ${count} ${plural(count, 'страница', 'страницы', 'страниц')}`,
    pageSizeSelect: 'Элементов на странице',
    pageSizeOption: size => `${size} / стр.`,
    summary: (start, end, count) => `${start}–${end} из ${count}`,
    jumper: 'Перейти к странице',
  },
  'password-input': {
    visibilityTriggerShow: 'Показать пароль',
    visibilityTriggerHide: 'Скрыть пароль',
    capsLockOn: 'Включён Caps Lock',
    strengthMeter: 'Надёжность пароля',
  },
  'pie-chart': {
    ...chart,
    datumLabel: details => `${details.seriesName}, ${details.formatted.value ?? ''}, ${details.formatted.share ?? ''}`,
    centerLabel: 'Итого',
    nameLabel: 'Название',
    valueLabel: 'Значение',
    shareLabel: 'Доля',
    // 饼图的读屏摘要：扇区数与合计，再报最大和最小的扇区
    summary: (model) => {
      const first = model.slices[0]
      const last = model.slices.at(-1)
      // 没有扇区：只报无数据
      if (model.sliceCount === 0 || !first || !last)
        return NO_DATA
      const head = `${model.sliceCount} ${plural(model.sliceCount, 'сектор', 'сектора', 'секторов')}, итого ${model.total}.`
      // 只有一个扇区：不分最大最小
      if (model.sliceCount === 1)
        return `${head} ${first.name}: ${first.share}.`
      return `${head} Наибольший: ${first.name} ${first.share}. Наименьший: ${last.name} ${last.share}.`
    },
  },
  'pin-input': { input: (index, length) => `Символ ${index} из ${length}` },
  'popconfirm': { ok: 'ОК', cancel: 'Отмена' },
  'popover': { close: 'Закрыть' },
  'progress': { segmentValueText: ({ value, label }) => `${value}, ${label}` },
  'prompt-input': { send: 'Отправить', stop: 'Остановить генерацию' },
  'question-flow': {
    prompt: 'Вопрос',
    options: 'Варианты',
    note: 'Другой ответ',
    prev: 'Предыдущий вопрос',
    next: 'Следующий вопрос',
    progress: (current, total) => `Вопрос ${current} из ${total}`,
    submitted: 'Ответы отправлены',
    // 题目下方的选择数量提示，按上下限换说法
    selectionRange: (min, max) => {
      // 没设上限：只说至少选几项
      if (max === undefined)
        return `Выберите не менее ${min} ${plural(min, 'варианта', 'вариантов', 'вариантов')}`
      // 上下限相同：要求恰好这么多项
      if (min === max)
        return `Выберите ${min} ${plural(min, 'вариант', 'варианта', 'вариантов')}`
      return min > 1
        ? `Выберите от ${min} до ${max} ${plural(max, 'варианта', 'вариантов', 'вариантов')}`
        : `Выберите не более ${max} ${plural(max, 'варианта', 'вариантов', 'вариантов')}`
    },
  },
  'radar-chart': {
    ...chart,
    nameLabel: 'Название',
    // 雷达图的读屏摘要：系列与指标数，再逐系列报最高和最低的指标
    summary: (model) => {
      // 没有系列：只报无数据
      if (model.seriesCount === 0)
        return NO_DATA
      const head = `${model.seriesCount} ${plural(model.seriesCount, 'ряд', 'ряда', 'рядов')}, ${model.indicatorCount} ${plural(model.indicatorCount, 'показатель', 'показателя', 'показателей')}.`
      const parts = model.series.map((s) => {
        // 这个系列一个数值都没有
        if (!s.highest)
          return `${s.name}: нет значений.`
        return s.lowest
          ? `${s.name}: максимум — ${s.highest.indicator} ${s.highest.value}, минимум — ${s.lowest.indicator} ${s.lowest.value}.`
          : `${s.name}: ${s.highest.indicator} ${s.highest.value}.`
      })
      return [head, ...parts].join(' ')
    },
  },
  'rating': { item: (value, count) => `${value} из ${count} звёзд` },
  'reasoning': {
    label: 'Ход размышлений',
    thinking: 'Размышление…',
    thinkingFor: 'Размышление: {seconds} с',
    thoughtFor: 'Размышление заняло {seconds} с',
  },
  'resizable': { root: 'Область с изменяемым размером', handle: edge => `Изменить размер: ${EDGE[edge]}` },
  'sankey-chart': {
    ...chart,
    datumLabel: details => `${details.seriesName}, ${details.formatted.value ?? ''}`,
    sourceLabel: 'Источник',
    targetLabel: 'Цель',
    valueLabel: 'Объём',
    inflowLabel: 'Приток:',
    outflowLabel: 'Отток:',
    // 桑基图的读屏摘要：节点与流的条数、合计，再报最大的一条流
    summary: (model) => {
      // 没有流：只报无数据
      if (model.linkCount === 0)
        return NO_DATA
      const head = `${model.nodeCount} ${plural(model.nodeCount, 'узел', 'узла', 'узлов')}, ${model.linkCount} ${plural(model.linkCount, 'поток', 'потока', 'потоков')}, итого ${model.total}.`
      return model.largest ? `${head} Крупнейший поток: ${model.largest.source} – ${model.largest.target}, ${model.largest.value}.` : head
    },
  },
  'scrollbar': { thumb: 'Полоса прокрутки' },
  'select': { ...tagged, clearTrigger: 'Очистить', content: 'Варианты', empty: 'Нет данных', loading: 'Загрузка', loadError: 'Не удалось загрузить варианты', retry: 'Повторить' },
  'side-nav': { root: 'Боковая панель', input: 'Фильтр навигации', noMatch: 'Нет совпадений' },
  'signature-pad': {
    label: 'Подпись',
    clearTrigger: 'Очистить подпись',
    undoTrigger: 'Отменить последний штрих',
    redoTrigger: 'Повторить штрих',
    statusEmpty: 'Подписи пока нет',
    statusSigned: 'Подписано',
  },
  'sortable': {
    root: 'Сортируемый список',
    itemDragTrigger: name => `Изменить порядок: ${name}`,
    itemDragTriggerRoleDescription: 'сортируемый элемент',
    picked: (name, position, total) =>
      `Элемент «${name}» взят. Позиция ${position} из ${total}. Используйте клавиши со стрелками для перемещения, пробел — чтобы поместить, Escape — чтобы отменить.`,
    moved: (_name, position, total) => `Перемещено на позицию ${position} из ${total}.`,
    dropped: (name, position) => `Элемент «${name}» помещён на позицию ${position}.`,
    canceled: (name, position) => `Сортировка отменена. Элемент «${name}» возвращён на позицию ${position}.`,
    movedToList: (listName, listPosition, listTotal, position, total) =>
      `Перемещено в список «${listName}» (${listPosition} из ${listTotal}). Позиция ${position} из ${total}.`,
    droppedInList: (name, listName, listPosition, position) =>
      `Элемент «${name}» помещён в список «${listName}» (список ${listPosition}), позиция ${position}.`,
  },
  'sparkline': {
    // 迷你图的读屏摘要：胜负图报各有几次，其余报范围、参考值与末值走向
    summary: (model) => {
      // 没有数据点：只报无数据
      if (model.count === 0)
        return NO_DATA
      // 胜负图：报胜、负次数，有平局再加上平
      if (model.variant === 'win-loss') {
        const parts = [
          `${model.wins} ${plural(model.wins, 'победа', 'победы', 'побед')}`,
          `${model.losses} ${plural(model.losses, 'поражение', 'поражения', 'поражений')}`,
        ]
        if (model.ties > 0)
          parts.push(`${model.ties} ${plural(model.ties, 'ничья', 'ничьи', 'ничьих')}`)
        return `${model.count} ${plural(model.count, 'результат', 'результата', 'результатов')}: ${parts.join(', ')}.`
      }
      const reference = model.reference == null ? '' : ` Опорное значение: ${model.reference}.`
      // 只有一个点：没有范围和走向可报
      if (model.count === 1)
        return `1 точка: ${model.last}.${reference}`
      const range = model.min === model.max ? `все значения равны ${model.max}` : `значения от ${model.min} до ${model.max}`
      const head = `${model.count} ${plural(model.count, 'точка', 'точки', 'точек')}, ${range}.${reference}`
      // 首末相同：说明持平
      if (model.direction === 'flat')
        return `${head} Последнее значение: ${model.last}, без изменений относительно первого.`
      // 算不出变化量：只报末值
      if (model.change == null)
        return `${head} Последнее значение: ${model.last}.`
      return `${head} Последнее значение: ${model.last}, ${model.direction === 'up' ? 'рост' : 'снижение'} на ${model.change} относительно первого.`
    },
  },
  'spinner': { label: 'Загрузка' },
  'splitter': { root: 'Разделённые панели', resizeTrigger: index => `Изменить размер панели ${index + 1}` },
  'steps': { progressLabel: 'Ход выполнения шагов', progressValueText: percent => `Выполнено ${percent}%` },
  'table': {
    ...drag,
    sort: column => `Сортировать по столбцу «${column}»`,
    columnResize: column => `Изменить ширину столбца «${column}»`,
    columnDrag: column => `Переместить столбец «${column}»`,
    columnDragRoleDescription: 'перетаскиваемый столбец',
    selectAll: 'Выбрать все строки',
    toolbar: 'Панель инструментов таблицы',
    columnList: 'Настройка столбцов',
    columnVisibility: column => `Показать столбец «${column}»`,
    filter: column => `Фильтр «${column}»`,
    empty: 'Нет данных',
    loading: 'Загрузка',
  },
  'tabs': { ...drag, overflowTrigger: 'Другие вкладки', addTrigger: 'Добавить вкладку' },
  'tag': { close: 'Удалить' },
  'tag-group': { deleteItem: label => `Удалить: ${label}`, list: 'Теги' },
  'tags-input': { deleteItem: value => `Удалить: ${value}`, editTagInput: value => `Изменить: ${value}`, clearTrigger: 'Очистить' },
  'text-field': { clearTrigger: 'Очистить' },
  'time-field': { ...segments, clearTrigger: 'Очистить' },
  'time-picker': { ...tagged, ...segments, presets: 'Быстрый выбор', clearTrigger: 'Очистить', confirmTrigger: 'Добавить' },
  'time-range-picker': { ...segments, startTime: 'Время начала', endTime: 'Время окончания', presets: 'Быстрый выбор', clearTrigger: 'Очистить' },
  'timer': {
    time: ({ days, hours, minutes, seconds }) =>
      `${days > 0 ? `${days} ${plural(days, 'день', 'дня', 'дней')} ` : ''}${hours} ${plural(hours, 'час', 'часа', 'часов')} ${minutes} ${plural(minutes, 'минута', 'минуты', 'минут')} ${seconds} ${plural(seconds, 'секунда', 'секунды', 'секунд')}`,
    start: 'Запустить',
    pause: 'Приостановить',
    resume: 'Продолжить',
    reset: 'Сбросить',
  },
  'tool-call': {
    inputStreaming: 'Подготовка…',
    inputAvailable: 'Выполнение…',
    awaitingApproval: 'Ожидает подтверждения',
    outputAvailable: 'Завершено',
    outputError: 'Ошибка',
  },
  'toolbar': { overflowTrigger: 'Ещё' },
  'tooltip': { keyLabel: (key, platform) => keyText(KEY_LABEL, key, platform) },
  'tour': { close: 'Закрыть', progress: (step, count) => `Шаг ${step} из ${count}` },
  'transfer': { toTarget: 'Переместить в целевой список', toSource: 'Переместить в исходный список', sourceTitle: 'Исходный список', targetTitle: 'Целевой список', selectAll: 'Выбрать все', empty: 'Нет данных', loading: 'Загрузка' },
  'tree': {
    ...drag,
    loading: 'Загрузка',
    branchError: 'Не удалось загрузить вложенные элементы',
    retry: 'Повторить',
    branchEmpty: 'Нет вложенных элементов',
  },
  'tree-select': {
    ...tagged,
    tree: 'Дерево вариантов',
    clearTrigger: 'Очистить',
    empty: 'Нет данных',
    loading: 'Загрузка',
    branchError: 'Не удалось загрузить вложенные элементы',
    retry: 'Повторить',
    branchEmpty: 'Нет вложенных элементов',
    searchInput: 'Поиск',
    searchPlaceholder: 'Поиск вариантов',
    noMatch: 'Нет совпадений',
  },
  'truncate': { expand: 'Показать больше', collapse: 'Свернуть' },
} satisfies XhLocaleTranslations

/** Русский。 */
export const ruRU: XhLocale = { locale: 'ru-RU', translations }
