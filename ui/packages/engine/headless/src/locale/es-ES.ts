/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 西班牙语语言包。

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
  'Alt': { mac: 'Opción', other: 'Alt' },
  'Control': 'Control',
  'Meta': { mac: 'Comando', other: 'Windows' },
  'Shift': 'Mayúsculas',
  ' ': 'Espacio',
  'ArrowDown': 'Flecha abajo',
  'ArrowLeft': 'Flecha izquierda',
  'ArrowRight': 'Flecha derecha',
  'ArrowUp': 'Flecha arriba',
  'Backspace': 'Retroceso',
  'Delete': 'Suprimir',
  'Enter': 'Intro',
  'Escape': 'Escape',
  'Tab': 'Tabulador',
}

/** 键帽上写的字：Mac 用系统符号。 */
const KEY_LABEL: KeyTextTable = {
  'Alt': { mac: '⌥', other: 'Alt' },
  'Control': { mac: '⌃', other: 'Ctrl' },
  'Meta': { mac: '⌘', other: 'Win' },
  'Shift': { mac: '⇧', other: 'Mayús' },
  ' ': 'Espacio',
  'ArrowDown': '↓',
  'ArrowLeft': '←',
  'ArrowRight': '→',
  'ArrowUp': '↑',
  'Backspace': { mac: '⌫', other: 'Retroceso' },
  'Delete': { mac: '⌦', other: 'Supr' },
  'Enter': { mac: '⏎', other: 'Intro' },
  'Escape': { mac: '⎋', other: 'Esc' },
  'Tab': { mac: '⇥', other: 'Tab' },
}

const EDGE = {
  n: 'el borde superior',
  s: 'el borde inferior',
  e: 'el borde derecho',
  w: 'el borde izquierdo',
  ne: 'la esquina superior derecha',
  nw: 'la esquina superior izquierda',
  se: 'la esquina inferior derecha',
  sw: 'la esquina inferior izquierda',
} as const

const COLOR_CHANNEL = {
  hue: 'Tono',
  saturation: 'Saturación',
  brightness: 'Brillo',
  alpha: 'Alfa',
  red: 'Rojo',
  green: 'Verde',
  blue: 'Azul',
} as const

const COLOR_UNIT = { hue: '°', saturation: '%', brightness: '%', alpha: '%', red: '', green: '', blue: '' } as const

const tagged = {
  deleteItem: (label: string) => `Eliminar ${label}`,
  overflowTag: (count: number) => `+${count}`,
}

const segments = { hour: 'hora', minute: 'minuto', second: 'segundo', dayPeriod: 'a. m./p. m.' }

const CALENDAR_PREV = ['Mes anterior', 'Año anterior', 'Década anterior', 'Siglo anterior'] as const
const CALENDAR_NEXT = ['Mes siguiente', 'Año siguiente', 'Década siguiente', 'Siglo siguiente'] as const

const calendar = {
  todayDate: (date: string) => `Hoy, ${date}`,
  prevTrigger: (view: CalendarView) => CALENDAR_PREV[calendarStepSpan(view, false)],
  nextTrigger: (view: CalendarView) => CALENDAR_NEXT[calendarStepSpan(view, false)],
  prevYearTrigger: (view: CalendarView) => CALENDAR_PREV[calendarStepSpan(view, true)],
  nextYearTrigger: (view: CalendarView) => CALENDAR_NEXT[calendarStepSpan(view, true)],
}

const rangeCalendar = {
  ...calendar,
  startRangeSelectionPrompt: 'Haz clic para empezar a seleccionar el intervalo de fechas',
  finishRangeSelectionPrompt: 'Haz clic para terminar de seleccionar el intervalo de fechas',
  selectedRange: (start: string, end: string) => `Intervalo seleccionado: de ${start} a ${end}`,
}

const drag = {
  moved: (name: string, position: number, total: number) => `Se ha movido ${name} a la posición ${position} de ${total}.`,
  dropped: (name: string, position: number) => `Se ha soltado ${name} en la posición ${position}.`,
  canceled: (name: string, position: number) => `Movimiento cancelado. ${name} ha vuelto a la posición ${position}.`,
  rejected: (name: string) => `${name} no se puede soltar aquí.`,
  movedInto: (name: string, into: string, position: number, total: number) => `Se ha movido ${name} a ${into}, posición ${position} de ${total}.`,
  droppedInto: (name: string, into: string, position: number) => `Se ha soltado ${name} en ${into}, en la posición ${position}.`,
  canceledInto: (name: string, into: string, position: number) => `Movimiento cancelado. ${name} ha vuelto a ${into}, posición ${position}.`,
  rootLevel: 'la raíz',
}

const chart = {
  chartRoleDescription: 'gráfico',
  seriesRoleDescription: 'serie',
  legendLabel: 'Leyenda',
  missingValue: 'Sin valor',
  emptyText: 'Sin datos',
  loadingText: 'Cargando…',
  otherLabel: 'Otros',
  tableCaption: 'Tabla de datos',
  datumLabel: (details: ChartDatumDetails) =>
    `${details.formatted.key ?? String(details.key)}, ${details.seriesName} ${details.formatted.value ?? ''}`,
}

const NO_DATA = 'Sin datos.'

const translations = {
  'alert': { close: 'Cerrar' },
  'anchor': { root: 'Navegación por anclas' },
  'approval': {
    scopes: 'Permisos',
    note: 'Nota',
    reason: 'Motivo del rechazo',
    pending: 'Esperando tu decisión',
    approved: 'Aprobado',
    denied: 'Denegado',
    expired: 'Caducado, se considera denegado',
  },
  'back-top': { trigger: 'Volver arriba' },
  'breadcrumb': { root: 'Ruta de navegación', ellipsis: 'Mostrar la ruta completa' },
  'calendar-picker': calendar,
  'calendar-range-picker': rangeCalendar,
  'carousel': {
    root: 'Carrusel',
    rootRoleDescription: 'carrusel',
    itemRoleDescription: 'diapositiva',
    prevTrigger: 'Diapositiva anterior',
    nextTrigger: 'Diapositiva siguiente',
    autoplayTriggerPlay: 'Iniciar la presentación automática',
    autoplayTriggerPause: 'Detener la presentación automática',
    indicatorGroup: 'Elegir la diapositiva que se muestra',
    indicator: page => `Ir a la diapositiva ${page}`,
    item: (index, count) => `${index} de ${count}`,
  },
  'cartesian-chart': {
    ...chart,
    keyLabel: 'Categoría',
    seriesLabel: 'Serie',
    valueLabel: 'Valor',
    sizeLabel: 'Tamaño',
    colorLabel: 'Color',
    referenceLabel: 'Referencia',
    averageLabel: 'Media',
    ohlcLabel: ({ open, high, low, close }) => `Apertura ${open}, máximo ${high}, mínimo ${low}, cierre ${close}`,
    ohlcColumns: { open: 'Apertura', high: 'Máximo', low: 'Mínimo', close: 'Cierre' },
    boxLabel: ({ min, q1, median, q3, max }) => `Mínimo ${min}, Q1 ${q1}, mediana ${median}, Q3 ${q3}, máximo ${max}`,
    boxColumns: { min: 'Mínimo', q1: 'Q1', median: 'Mediana', q3: 'Q3', max: 'Máximo', outliers: 'Valores atípicos' },
    zoomLabel: 'Zoom',
    zoomStartLabel: 'Inicio de la ventana',
    zoomEndLabel: 'Fin de la ventana',
    aggregatedCaption: ({ caption, rows, ranges }) => `${caption} (${rows} filas en ${ranges} intervalos)`,
    annotationSummary: items => items.map(item => `${item.label}${item.series ? ` (${item.series})` : ''}: ${item.value}.`).join(' '),
    // 直角坐标图的读屏摘要：先报系列数与范围，再逐系列报最低与最高
    summary: (model) => {
      // 一个数据点都没有：只报无数据
      if (!model.range || model.series.every(s => s.count === 0))
        return NO_DATA
      const { first, last, count } = model.range
      const head = `${model.seriesCount} ${model.seriesCount === 1 ? 'serie' : 'series'}, ${count} ${count === 1 ? 'punto' : 'puntos'} de ${first} a ${last}.`
      const lines = model.series.flatMap((s) => {
        // 这个系列没有数值：跳过不报
        if (!s.min || !s.max)
          return []
        // 最低与最高是同一点（只有一个点）：只报一次
        if (s.min.key === s.max.key && s.min.value === s.max.value)
          return `${s.name}: ${s.max.value} en ${s.max.key}.`
        return `${s.name}: mínimo ${s.min.value} en ${s.min.key}, máximo ${s.max.value} en ${s.max.key}.`
      })
      return [head, ...lines].join(' ')
    },
  },
  'cascader': {
    ...tagged,
    empty: 'Sin datos',
    noMatch: 'Sin resultados',
    loading: 'Cargando',
    branchError: 'No se pudieron cargar los elementos secundarios',
    retry: 'Reintentar',
    column: 'Opciones',
    searchInput: 'Buscar',
    searchList: 'Resultados de la búsqueda',
    clearTrigger: 'Borrar',
  },
  'citation': {
    sources: 'Fuentes',
    preview: 'Vista previa de la fuente',
    closePreview: 'Cerrar la vista previa de la fuente',
    citation: (index, title) => `Fuente ${index}: ${title}`,
    citations: indexes => `Fuentes ${indexes.join(', ')}`,
    previousSource: 'Fuente anterior',
    nextSource: 'Fuente siguiente',
    document: 'Documento',
    previewLinkSource: 'Abrir la fuente',
    previewLinkDocument: 'Abrir el documento',
  },
  'clipboard': { copied: 'Copiado' },
  'code-view': {
    code: 'Código',
    expand: 'Expandir código',
    collapse: 'Contraer código',
    foldBlock: (first, last) => (first === last ? `Línea ${first}` : `Líneas ${first}–${last}`),
  },
  'color-field': { clearTrigger: 'Borrar' },
  'color-picker': {
    ...tagged,
    area: 'Saturación y brillo',
    areaValueText: (saturation, brightness) => `Saturación ${saturation}%, brillo ${brightness}%`,
    channel: channel => COLOR_CHANNEL[channel],
    channelValueText: (channel, value) => `${value}${COLOR_UNIT[channel]}`,
    input: channel => ({ hex: 'Hexadecimal', r: 'Rojo', g: 'Verde', b: 'Azul', a: 'Alfa' })[channel],
    swatch: value => `Color ${value}`,
    swatchGroup: 'Muestras de color',
    recentSwatchGroup: 'Colores recientes',
    eyeDropperTrigger: 'Seleccionar un color de la pantalla',
    confirmTrigger: 'Añadir',
    placeholder: 'Sin color',
    clearTrigger: 'Borrar',
  },
  'color-slider': {
    label: channel => COLOR_CHANNEL[channel],
    valueText: (channel, value) => `${value}${COLOR_UNIT[channel]}`,
  },
  'color-swatch-picker': { group: 'Muestras de color', swatch: value => `Color ${value}` },
  'combobox': { ...tagged, trigger: 'Mostrar sugerencias', clearTrigger: 'Borrar', loading: 'Cargando' },
  'command': { title: 'Paleta de comandos', input: 'Buscar comandos', list: 'Comandos' },
  'context-menu': { content: 'Menú contextual' },
  'date-field': {
    ...segments,
    year: 'año',
    quarter: 'trimestre',
    month: 'mes',
    week: 'semana del año',
    day: 'día',
    clearTrigger: 'Borrar',
  },
  'date-picker': { ...tagged, ...segments, ...calendar, presets: 'Accesos directos', clearTrigger: 'Borrar', confirmTrigger: 'Aceptar' },
  'date-range-picker': {
    ...segments,
    ...rangeCalendar,
    startDate: 'Fecha de inicio',
    endDate: 'Fecha de fin',
    startTime: 'Hora de inicio',
    endTime: 'Hora de fin',
    presets: 'Accesos directos',
    clearTrigger: 'Borrar',
    confirmTrigger: 'Aceptar',
  },
  'dialog': {
    close: 'Cerrar',
    dragTrigger: 'Mover el cuadro de diálogo',
    ok: 'Aceptar',
    cancel: 'Cancelar',
    actionError: 'La acción ha fallado. Inténtalo de nuevo.',
  },
  'diff-view': {
    added: 'Añadido',
    removed: 'Eliminado',
    unchanged: 'Sin modificar',
    expandGap: count => (count === 1 ? 'Mostrar 1 línea oculta' : `Mostrar ${count} líneas ocultas`),
    diff: 'Diferencias',
    noChanges: 'Sin cambios',
    truncated: count => (count === 1 ? 'Hay 1 línea más recortada que no se muestra' : `Hay ${count} líneas más recortadas que no se muestran`),
    commentOn: (line, side) => `Comentar la línea ${line} de la versión ${side === 'old' ? 'anterior' : 'nueva'}`,
  },
  'drawer': { close: 'Cerrar', resizeTrigger: 'Cambiar el tamaño del panel lateral', ok: 'Aceptar', cancel: 'Cancelar' },
  'expression-input': {
    content: 'Sugerencias',
    noMatches: 'Sin coincidencias',
    kindVariable: 'Variable',
    kindFunction: 'Función',
    position: (line, column) => (line === null ? `Columna ${column}` : `Línea ${line}, columna ${column}`),
    issueRow: (position, message) => `${position}: ${message}`,
    paramOrdinal: index => `argumento ${index}`,
    issue: expressionIssueEnUS,
    param: expressionParamEnUS,
    functionDescription: expressionFunctionEnUS,
  },
  'field-array': {
    deleteItem: (index, count) => `Quitar la fila ${index} de ${count}`,
    moveUpTrigger: (index, count) => `Subir la fila ${index} de ${count}`,
    moveDownTrigger: (index, count) => `Bajar la fila ${index} de ${count}`,
    addTrigger: 'Añadir fila',
  },
  'file-upload': {
    deleteItem: file => `Eliminar ${file.name}`,
    clearTrigger: 'Quitar todos los archivos',
    dropzone: 'Arrastra archivos aquí o haz clic para examinar',
  },
  'filter-builder': {
    logic: logic => (logic === 'and' ? 'Todas' : 'Alguna'),
    match: 'Coincidencia',
    group: logic => (logic === 'and' ? 'Cumplir todas las condiciones siguientes' : 'Cumplir alguna de las condiciones siguientes'),
    condition: number => `Condición ${number}`,
    field: number => `Campo de la condición ${number}`,
    operator: number => `Operador de la condición ${number}`,
    operand: (number, end) => (end === 'from' ? `Valor inicial de la condición ${number}` : end === 'to' ? `Valor final de la condición ${number}` : `Valor de la condición ${number}`),
    source: number => `Origen del valor de la condición ${number}`,
    sourceOption: source => (source === 'value' ? 'Valor' : 'Parámetro'),
    operatorOption: operator => ({ eq: 'es igual a', neq: 'no es igual a', gt: 'mayor que', gte: 'al menos', lt: 'menor que', lte: 'como máximo', between: 'entre', in: 'en', notIn: 'no en', contains: 'contiene', notContains: 'no contiene', startsWith: 'empieza por', endsWith: 'termina en', isEmpty: 'está vacío', isNotEmpty: 'no está vacío' })[operator],
    ignoreCase: 'Ignorar mayúsculas',
    rangeSeparator: 'a',
    booleanOption: value => (value ? 'Sí' : 'No'),
    addCondition: 'Añadir condición',
    addGroup: 'Añadir grupo',
    removeCondition: number => `Quitar la condición ${number}`,
    removeGroup: 'Quitar grupo',
    empty: 'Todavía no hay condiciones',
    added: number => `Condición ${number} añadida`,
    removed: number => `Condición ${number} quitada`,
    moved: number => `Condición ${number} movida`,
    issue: FILTER_BUILDER_EN_US.issue,
  },
  'float-button': { trigger: 'Acciones' },
  'floating-panel': {
    dragTrigger: 'Mover el panel',
    resizeTrigger: edge => `Cambiar el tamaño desde ${EDGE[edge]}`,
    resizeValueText: size => `Ancho ${Math.round(size.width)}, alto ${Math.round(size.height)}`,
    windowStateTrigger: state => ({ default: 'Restaurar el panel', maximized: 'Maximizar el panel', minimized: 'Minimizar el panel' })[state],
    close: 'Cerrar',
  },
  'form': {
    required: '{name} es obligatorio',
    type: {
      string: '{name} debe ser una cadena de texto',
      number: '{name} debe ser un número',
      integer: '{name} debe ser un número entero',
      email: '{name} no es un correo electrónico válido',
      url: '{name} no es una URL válida',
      array: '{name} debe ser una lista',
    },
    minLength: '{name} debe tener al menos {min} caracteres',
    maxLength: '{name} no puede superar los {max} caracteres',
    minNumber: '{name} debe ser como mínimo {min}',
    maxNumber: '{name} no puede ser mayor que {max}',
    pattern: '{name} no tiene el formato requerido',
  },
  'format-input': {
    kind: 'Formato',
    mixed: 'Varios valores',
    kindOption: kind => ({ 'none': 'Sin formato', 'number': 'Número', 'percent': 'Porcentaje', 'date': 'Fecha', 'rmb-upper': 'RMB en letras', 'numeral': 'Numeral' })[kind],
    decimalsMode: 'Decimales',
    decimalsModeOption: mode => ({ fixed: 'Fijo', range: 'Rango', exact: 'Sin redondear' })[mode],
    decimals: 'Posiciones',
    minDecimals: 'Mínimo',
    maxDecimals: 'Máximo',
    grouping: 'Separador de miles',
    rounding: 'Redondeo',
    roundingOption: rounding => ({ 'half-up': 'Mitad hacia arriba', 'half-even': 'Mitad al par', 'floor': 'Hacia abajo', 'ceil': 'Hacia arriba', 'down': 'Truncar' })[rounding],
    pattern: 'Patrón',
    patternHint: 'yyyy año, MM mes, dd día, HH hora, mm minuto, ss segundo, SSS milisegundo',
    numeralStyle: 'Estilo',
    numeralStyleOption: style => ({ 'roman-upper': 'Romano (mayúsculas)', 'roman-lower': 'Romano (minúsculas)', 'cn-lower': 'Chino', 'cn-upper': 'Chino (financiero)' })[style],
    preview: text => `Ejemplo: ${text}`,
    sampleUnavailable: 'El valor de ejemplo no encaja en este formato',
    issue: FORMAT_INPUT_EN_US.issue,
  },
  'funnel-chart': {
    ...chart,
    datumLabel: (details) => {
      const head = `${details.seriesName}, ${details.formatted.value ?? ''}`
      return details.formatted.previous ? `${head}, ${details.formatted.previous} de la etapa anterior` : head
    },
    nameLabel: 'Etapa',
    valueLabel: 'Valor',
    previousLabel: 'Respecto a la anterior',
    firstLabel: 'Respecto a la primera',
    // 漏斗图的读屏摘要：阶段数与首末值，再补整体转化率和流失最多的一步
    summary: (model) => {
      // 没有阶段：只报无数据
      if (model.stageCount === 0 || !model.first || !model.last)
        return NO_DATA
      // 只有一个阶段：没有转化可言，报它自己就够
      if (model.stageCount === 1)
        return `1 etapa: ${model.first.name} ${model.first.value}.`
      const parts = [`${model.stageCount} etapas, de ${model.first.name} (${model.first.value}) a ${model.last.name} (${model.last.value}).`]
      // 算得出整体转化率才报
      if (model.overall)
        parts.push(`Conversión global: ${model.overall}.`)
      // 有流失才指出流失最多的一步
      if (model.steepest)
        parts.push(`Mayor caída: de ${model.steepest.from} a ${model.steepest.to}, se conserva el ${model.steepest.rate}.`)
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
      parts.push(`${details.formatted.links ?? '0'} ${details.values.links === 1 ? 'enlace' : 'enlaces'}`)
      return parts.join(', ')
    },
    sourceLabel: 'Origen',
    targetLabel: 'Destino',
    valueLabel: 'Valor',
    linkLabel: 'Etiqueta',
    linksLabel: 'Enlaces',
    incomingLabel: 'Entrantes',
    outgoingLabel: 'Salientes',
    // 关系图的读屏摘要：节点与连线总数，再报连线最多的节点
    summary: (model) => {
      // 没有节点：只报无数据
      if (model.nodeCount === 0)
        return NO_DATA
      const head = `${model.nodeCount} ${model.nodeCount === 1 ? 'nodo' : 'nodos'}, ${model.linkCount} ${model.linkCount === 1 ? 'enlace' : 'enlaces'}.`
      return model.hub ? `${head} Nodo más conectado: ${model.hub.name} (${model.hub.degree} ${model.hub.degree === 1 ? 'enlace' : 'enlaces'}).` : head
    },
  },
  'grid-list': { root: 'Elementos' },
  'heatmap': {
    gridLabel: 'Mapa de calor de actividad',
    cellLabel: details => `${details.date}: ${details.formatted.value}`,
    matrixCellLabel: details => `${details.row} ${details.column}: ${details.formatted.value}`,
    legendLabel: 'Nivel de actividad',
    legendLow: 'Menos',
    legendHigh: 'Más',
    emptyText: chart.emptyText,
    loadingText: chart.loadingText,
  },
  'hierarchy-chart': {
    ...chart,
    chartRoleDescription: 'gráfico de árbol',
    datumLabel: (details) => {
      const head = `${details.seriesName}, ${details.formatted.value ?? ''}`
      return details.formatted.parentShare ? `${head}, ${details.formatted.parentShare} de ${details.formatted.parent ?? ''}` : head
    },
    rootLabel: 'Todo',
    pathLabel: 'Ruta',
    nameLabel: 'Ruta',
    valueLabel: 'Valor',
    levelLabel: level => `Nivel ${level}`,
    parentShareLabel: 'Porcentaje del nivel superior',
    rootShareLabel: 'Porcentaje del total',
    // 层级图的读屏摘要：当前层的项数与合计，再报最大的一项
    summary: (model) => {
      // 当前层没有子项：只报无数据
      if (model.childCount === 0)
        return NO_DATA
      const head = `${model.root}: ${model.childCount} ${model.childCount === 1 ? 'elemento' : 'elementos'}, total ${model.total}.`
      return model.largest ? `${head} Mayor: ${model.largest.name} ${model.largest.value} (${model.largest.share}).` : head
    },
  },
  'image-cropper': {
    cropArea: 'Área de recorte',
    valueText: rect => `X ${rect.x}, Y ${rect.y}, ancho ${rect.width}, alto ${rect.height}`,
    handleTopLeft: 'Controlador de la esquina superior izquierda',
    handleTop: 'Controlador del borde superior',
    handleTopRight: 'Controlador de la esquina superior derecha',
    handleRight: 'Controlador del borde derecho',
    handleBottomRight: 'Controlador de la esquina inferior derecha',
    handleBottom: 'Controlador del borde inferior',
    handleBottomLeft: 'Controlador de la esquina inferior izquierda',
    handleLeft: 'Controlador del borde izquierdo',
    zoomSlider: 'Zoom',
    rotateSlider: 'Girar',
    flipHorizontal: 'Voltear horizontalmente',
    flipVertical: 'Voltear verticalmente',
  },
  'image-viewer': {
    content: 'Vista previa de la imagen',
    toolbar: 'Herramientas de imagen',
    close: 'Cerrar',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    rotateLeft: 'Girar a la izquierda',
    rotateRight: 'Girar a la derecha',
    flipHorizontal: 'Voltear horizontalmente',
    flipVertical: 'Voltear verticalmente',
    reset: 'Restablecer',
    prev: 'Imagen anterior',
    next: 'Imagen siguiente',
    counter: (index, count) => `${index} / ${count}`,
  },
  'json-viewer': {
    text: 'Código fuente JSON',
    tree: 'JSON',
    root: 'raíz',
    objectPreview: count => `{…} ${count}`,
    arrayPreview: count => `[…] ${count}`,
    collapsedBranchLabel: (name, count) => `${name}, ${count === 1 ? '1 elemento' : `${count} elementos`}`,
    moreItems: count => `… ${count} más`,
    empty: 'Sin datos',
    toolbar: 'Herramientas JSON',
    expandAll: 'Expandir todo',
    collapseAll: 'Contraer todo',
    wrap: 'Ajustar líneas',
    copy: 'Copiar JSON',
    copied: 'Copiado',
    showText: 'Ver JSON sin formato',
    showTree: 'Ver árbol',
  },
  'kbd': {
    keyName: (key, platform) => keyText(KEY_NAME, key, platform),
    keyLabel: (key, platform) => keyText(KEY_LABEL, key, platform),
    hotkey: names => names.join(' + '),
  },
  'listbox': { empty: 'Sin datos', loading: 'Cargando' },
  'loading-bar': { root: 'Cargando' },
  'log': { log: 'Registro', scrollToBottom: 'Desplazarse al final' },
  'markdown-stream': { completed: 'Respuesta completada' },
  'marquee': { autoplayTriggerPause: 'Pausar el desplazamiento', autoplayTriggerPlay: 'Reanudar el desplazamiento' },
  'mention': { content: 'Menciones', empty: 'Sin resultados', loading: 'Cargando' },
  'menubar': { root: 'Barra de menús' },
  'message-feed': {
    feed: 'Conversación',
    scrollToBottom: 'Desplazarse al final',
    scrollToBottomUnread: count => (count === 1 ? 'Desplazarse al final, 1 mensaje nuevo' : `Desplazarse al final, ${count} mensajes nuevos`),
    item: (position, size, role) => {
      const who = role == null ? '' : `, ${({ user: 'usuario', assistant: 'asistente', system: 'sistema' })[role]}`
      return size > 0 ? `Mensaje ${position} de ${size}${who}` : `Mensaje ${position}${who}`
    },
  },
  'navigation-menu': { root: 'Navegación principal' },
  'notification': { region: 'Notificaciones', close: 'Cerrar' },
  'pagination': {
    root: 'Paginación',
    firstTrigger: 'Primera página',
    prevTrigger: 'Página anterior',
    nextTrigger: 'Página siguiente',
    lastTrigger: 'Última página',
    item: page => `Página ${page}`,
    ellipsis: count => (count === 1 ? '1 página más' : `${count} páginas más`),
    pageSizeSelect: 'Elementos por página',
    pageSizeOption: size => `${size} / página`,
    summary: (start, end, count) => `${start}-${end} de ${count}`,
    jumper: 'Ir a la página',
  },
  'password-input': {
    visibilityTriggerShow: 'Mostrar contraseña',
    visibilityTriggerHide: 'Ocultar contraseña',
    capsLockOn: 'Bloq Mayús está activado',
    strengthMeter: 'Seguridad de la contraseña',
  },
  'pie-chart': {
    ...chart,
    datumLabel: details => `${details.seriesName}, ${details.formatted.value ?? ''}, ${details.formatted.share ?? ''}`,
    centerLabel: 'Total',
    nameLabel: 'Nombre',
    valueLabel: 'Valor',
    shareLabel: 'Porcentaje',
    // 饼图的读屏摘要：扇区数与合计，再报最大和最小的扇区
    summary: (model) => {
      const first = model.slices[0]
      const last = model.slices.at(-1)
      // 没有扇区：只报无数据
      if (model.sliceCount === 0 || !first || !last)
        return NO_DATA
      const head = `${model.sliceCount} ${model.sliceCount === 1 ? 'sector' : 'sectores'}, total ${model.total}.`
      // 只有一个扇区：不分最大最小
      if (model.sliceCount === 1)
        return `${head} ${first.name}: ${first.share}.`
      return `${head} Mayor: ${first.name} ${first.share}. Menor: ${last.name} ${last.share}.`
    },
  },
  'pin-input': { input: (index, length) => `Carácter ${index} de ${length}` },
  'popconfirm': { ok: 'Aceptar', cancel: 'Cancelar' },
  'popover': { close: 'Cerrar' },
  'progress': { segmentValueText: ({ value, label }) => `${value}, ${label}` },
  'prompt-input': { send: 'Enviar', stop: 'Detener la generación' },
  'question-flow': {
    prompt: 'Pregunta',
    options: 'Opciones',
    note: 'Otra respuesta',
    prev: 'Pregunta anterior',
    next: 'Pregunta siguiente',
    progress: (current, total) => `Pregunta ${current} de ${total}`,
    submitted: 'Respuestas enviadas',
    // 题目下方的选择数量提示，按上下限换说法
    selectionRange: (min, max) => {
      // 没设上限：只说至少选几项
      if (max === undefined)
        return `Elige al menos ${min}`
      // 上下限相同：要求恰好这么多项
      if (min === max)
        return `Elige ${min}`
      return min > 1 ? `Elige de ${min} a ${max}` : `Elige hasta ${max}`
    },
  },
  'radar-chart': {
    ...chart,
    nameLabel: 'Nombre',
    // 雷达图的读屏摘要：系列与指标数，再逐系列报最高和最低的指标
    summary: (model) => {
      // 没有系列：只报无数据
      if (model.seriesCount === 0)
        return NO_DATA
      const head = `${model.seriesCount} ${model.seriesCount === 1 ? 'serie' : 'series'} en ${model.indicatorCount} ${model.indicatorCount === 1 ? 'indicador' : 'indicadores'}.`
      const parts = model.series.map((s) => {
        // 这个系列一个数值都没有
        if (!s.highest)
          return `${s.name}: sin valores.`
        return s.lowest
          ? `${s.name}: máximo en ${s.highest.indicator} (${s.highest.value}), mínimo en ${s.lowest.indicator} (${s.lowest.value}).`
          : `${s.name}: ${s.highest.indicator} ${s.highest.value}.`
      })
      return [head, ...parts].join(' ')
    },
  },
  'rating': { item: (value, count) => `${value} de ${count} estrellas` },
  'reasoning': {
    label: 'Proceso de razonamiento',
    thinking: 'Pensando…',
    thinkingFor: 'Pensando durante {seconds} s',
    thoughtFor: 'Ha pensado durante {seconds} s',
  },
  'resizable': { root: 'Área redimensionable', handle: edge => `Cambiar el tamaño desde ${EDGE[edge]}` },
  'sankey-chart': {
    ...chart,
    datumLabel: details => `${details.seriesName}, ${details.formatted.value ?? ''}`,
    sourceLabel: 'Origen',
    targetLabel: 'Destino',
    valueLabel: 'Valor',
    inflowLabel: 'Desde',
    outflowLabel: 'Hacia',
    // 桑基图的读屏摘要：节点与流的条数、合计，再报最大的一条流
    summary: (model) => {
      // 没有流：只报无数据
      if (model.linkCount === 0)
        return NO_DATA
      const head = `${model.nodeCount} ${model.nodeCount === 1 ? 'nodo' : 'nodos'}, ${model.linkCount} ${model.linkCount === 1 ? 'flujo' : 'flujos'}, total ${model.total}.`
      return model.largest ? `${head} Mayor flujo: de ${model.largest.source} a ${model.largest.target}, ${model.largest.value}.` : head
    },
  },
  'scrollbar': { thumb: 'Barra de desplazamiento' },
  'select': { ...tagged, clearTrigger: 'Borrar', content: 'Opciones', empty: 'Sin datos', loading: 'Cargando', loadError: 'No se pudieron cargar las opciones', retry: 'Reintentar' },
  'side-nav': { root: 'Barra lateral', input: 'Filtrar la navegación', noMatch: 'Sin resultados' },
  'signature-pad': {
    label: 'Firma',
    clearTrigger: 'Borrar la firma',
    undoTrigger: 'Deshacer el último trazo',
    redoTrigger: 'Rehacer el trazo',
    statusEmpty: 'Aún no hay firma',
    statusSigned: 'Firmado',
  },
  'sortable': {
    root: 'Lista ordenable',
    itemDragTrigger: name => `Reordenar ${name}`,
    itemDragTriggerRoleDescription: 'elemento ordenable',
    picked: (name, position, total) => `Se ha levantado ${name}. Posición ${position} de ${total}. Usa las teclas de flecha para mover, Espacio para soltar y Escape para cancelar.`,
    moved: (_name, position, total) => `Se ha movido a la posición ${position} de ${total}.`,
    dropped: (name, position) => `Se ha soltado ${name} en la posición ${position}.`,
    canceled: (name, position) => `Ordenación cancelada. ${name} ha vuelto a la posición ${position}.`,
    movedToList: (listName, listPosition, listTotal, position, total) =>
      `Se ha movido a ${listName}, lista ${listPosition} de ${listTotal}. Posición ${position} de ${total}.`,
    droppedInList: (name, listName, listPosition, position) => `Se ha soltado ${name} en ${listName}, lista ${listPosition}, en la posición ${position}.`,
  },
  'sparkline': {
    // 迷你图的读屏摘要：胜负图报各有几次，其余报范围、参考值与末值走向
    summary: (model) => {
      // 没有数据点：只报无数据
      if (model.count === 0)
        return NO_DATA
      // 胜负图：报胜、负次数，有平局再加上平
      if (model.variant === 'win-loss') {
        const parts = [`${model.wins} ${model.wins === 1 ? 'victoria' : 'victorias'}`, `${model.losses} ${model.losses === 1 ? 'derrota' : 'derrotas'}`]
        if (model.ties > 0)
          parts.push(`${model.ties} ${model.ties === 1 ? 'empate' : 'empates'}`)
        return `${model.count} ${model.count === 1 ? 'resultado' : 'resultados'}: ${parts.join(', ')}.`
      }
      const reference = model.reference == null ? '' : ` Referencia: ${model.reference}.`
      // 只有一个点：没有范围和走向可报
      if (model.count === 1)
        return `1 punto: ${model.last}.${reference}`
      const range = model.min === model.max ? `todos con valor ${model.max}` : `entre ${model.min} y ${model.max}`
      const head = `${model.count} puntos, ${range}.${reference}`
      // 首末相同：说明持平
      if (model.direction === 'flat')
        return `${head} Último valor: ${model.last}, sin cambios respecto al primero.`
      // 算不出变化量：只报末值
      if (model.change == null)
        return `${head} Último valor: ${model.last}.`
      return `${head} Último valor: ${model.last}, ${model.direction === 'up' ? 'un aumento' : 'un descenso'} del ${model.change} respecto al primero.`
    },
  },
  'spinner': { label: 'Cargando' },
  'splitter': { root: 'Paneles divididos', resizeTrigger: index => `Cambiar el tamaño del panel ${index + 1}` },
  'steps': { progressLabel: 'Progreso de los pasos', progressValueText: percent => `${percent}% completado` },
  'table': {
    ...drag,
    sort: column => `Ordenar por ${column}`,
    columnResize: column => `Cambiar el tamaño de la columna ${column}`,
    columnDrag: column => `Reordenar la columna ${column}`,
    columnDragRoleDescription: 'columna arrastrable',
    selectAll: 'Seleccionar todas las filas',
    toolbar: 'Barra de herramientas de la tabla',
    columnList: 'Configuración de columnas',
    columnVisibility: column => `Mostrar la columna ${column}`,
    filter: column => `Filtrar ${column}`,
    empty: 'Sin datos',
    loading: 'Cargando',
  },
  'tabs': { ...drag, overflowTrigger: 'Más pestañas', addTrigger: 'Añadir pestaña' },
  'tag': { close: 'Eliminar' },
  'tag-group': { deleteItem: label => `Eliminar ${label}`, list: 'Etiquetas' },
  'tags-input': { deleteItem: value => `Eliminar ${value}`, editTagInput: value => `Editar ${value}`, clearTrigger: 'Borrar' },
  'text-field': { clearTrigger: 'Borrar' },
  'time-field': { ...segments, clearTrigger: 'Borrar' },
  'time-picker': { ...tagged, ...segments, presets: 'Accesos directos', clearTrigger: 'Borrar', confirmTrigger: 'Añadir' },
  'time-range-picker': { ...segments, startTime: 'Hora de inicio', endTime: 'Hora de fin', presets: 'Accesos directos', clearTrigger: 'Borrar' },
  'timer': {
    time: ({ days, hours, minutes, seconds }) =>
      `${days > 0 ? `${days} ${days === 1 ? 'día' : 'días'} ` : ''}${hours} ${hours === 1 ? 'hora' : 'horas'} ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'} ${seconds} ${seconds === 1 ? 'segundo' : 'segundos'}`,
    start: 'Iniciar',
    pause: 'Pausar',
    resume: 'Reanudar',
    reset: 'Restablecer',
  },
  'tool-call': {
    inputStreaming: 'Preparando…',
    inputAvailable: 'Ejecutando…',
    awaitingApproval: 'Esperando aprobación',
    outputAvailable: 'Completado',
    outputError: 'Error',
  },
  'toolbar': { overflowTrigger: 'Más' },
  'tooltip': { keyLabel: (key, platform) => keyText(KEY_LABEL, key, platform) },
  'tour': { close: 'Cerrar', progress: (step, count) => `Paso ${step} de ${count}` },
  'transfer': { toTarget: 'Mover a la lista de destino', toSource: 'Mover a la lista de origen', sourceTitle: 'Lista de origen', targetTitle: 'Lista de destino', selectAll: 'Seleccionar todo', empty: 'Sin datos', loading: 'Cargando' },
  'tree': {
    ...drag,
    loading: 'Cargando',
    branchError: 'No se pudieron cargar los elementos secundarios',
    retry: 'Reintentar',
    branchEmpty: 'Sin elementos secundarios',
  },
  'tree-select': {
    ...tagged,
    tree: 'Opciones en árbol',
    clearTrigger: 'Borrar',
    empty: 'Sin datos',
    loading: 'Cargando',
    branchError: 'No se pudieron cargar los elementos secundarios',
    retry: 'Reintentar',
    branchEmpty: 'Sin elementos secundarios',
    searchInput: 'Buscar',
    searchPlaceholder: 'Buscar opciones',
    noMatch: 'Sin resultados',
  },
  'truncate': { expand: 'Mostrar más', collapse: 'Mostrar menos' },
} satisfies XhLocaleTranslations

/** Español。 */
export const esES: XhLocale = { locale: 'es-ES', translations }
