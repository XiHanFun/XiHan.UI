/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 法语语言包。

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
  'Control': { mac: 'Contrôle', other: 'Ctrl' },
  'Meta': { mac: 'Commande', other: 'Windows' },
  'Shift': 'Maj',
  ' ': 'Espace',
  'ArrowDown': 'Flèche bas',
  'ArrowLeft': 'Flèche gauche',
  'ArrowRight': 'Flèche droite',
  'ArrowUp': 'Flèche haut',
  'Backspace': 'Retour arrière',
  'Delete': 'Suppr',
  'Enter': 'Entrée',
  'Escape': 'Échap',
  'Tab': 'Tab',
}

/** 键帽上写的字：Mac 用系统符号。 */
const KEY_LABEL: KeyTextTable = {
  'Alt': { mac: '⌥', other: 'Alt' },
  'Control': { mac: '⌃', other: 'Ctrl' },
  'Meta': { mac: '⌘', other: 'Win' },
  'Shift': { mac: '⇧', other: 'Maj' },
  ' ': 'Espace',
  'ArrowDown': '↓',
  'ArrowLeft': '←',
  'ArrowRight': '→',
  'ArrowUp': '↑',
  'Backspace': { mac: '⌫', other: 'Retour' },
  'Delete': { mac: '⌦', other: 'Suppr' },
  'Enter': { mac: '⏎', other: 'Entrée' },
  'Escape': { mac: '⎋', other: 'Échap' },
  'Tab': { mac: '⇥', other: 'Tab' },
}

const EDGE = {
  n: 'bord supérieur',
  s: 'bord inférieur',
  e: 'bord droit',
  w: 'bord gauche',
  ne: 'coin supérieur droit',
  nw: 'coin supérieur gauche',
  se: 'coin inférieur droit',
  sw: 'coin inférieur gauche',
} as const

const COLOR_CHANNEL = {
  hue: 'Teinte',
  saturation: 'Saturation',
  brightness: 'Luminosité',
  alpha: 'Opacité',
  red: 'Rouge',
  green: 'Vert',
  blue: 'Bleu',
} as const

const COLOR_UNIT = { hue: '°', saturation: ' %', brightness: ' %', alpha: ' %', red: '', green: '', blue: '' } as const

const tagged = {
  deleteItem: (label: string) => `Supprimer ${label}`,
  overflowTag: (count: number) => `+${count}`,
}

const segments = { hour: 'heure', minute: 'minute', second: 'seconde', dayPeriod: 'matin/après-midi' }

const CALENDAR_PREV = ['Mois précédent', 'Année précédente', 'Décennie précédente', 'Siècle précédent'] as const
const CALENDAR_NEXT = ['Mois suivant', 'Année suivante', 'Décennie suivante', 'Siècle suivant'] as const

const calendar = {
  todayDate: (date: string) => `Aujourd’hui, ${date}`,
  prevTrigger: (view: CalendarView) => CALENDAR_PREV[calendarStepSpan(view, false)],
  nextTrigger: (view: CalendarView) => CALENDAR_NEXT[calendarStepSpan(view, false)],
  prevYearTrigger: (view: CalendarView) => CALENDAR_PREV[calendarStepSpan(view, true)],
  nextYearTrigger: (view: CalendarView) => CALENDAR_NEXT[calendarStepSpan(view, true)],
}

const rangeCalendar = {
  ...calendar,
  startRangeSelectionPrompt: 'Cliquez pour commencer à sélectionner une plage de dates',
  finishRangeSelectionPrompt: 'Cliquez pour terminer la sélection de la plage de dates',
  selectedRange: (start: string, end: string) => `Plage sélectionnée : du ${start} au ${end}`,
}

const drag = {
  moved: (name: string, position: number, total: number) => `${name} est maintenant en position ${position} sur ${total}.`,
  dropped: (name: string, position: number) => `Dépôt terminé : ${name} en position ${position}.`,
  canceled: (name: string, position: number) => `Déplacement annulé. ${name} revient en position ${position}.`,
  rejected: (name: string) => `Impossible de déposer ${name} ici.`,
  movedInto: (name: string, into: string, position: number, total: number) => `${name} est maintenant dans ${into}, en position ${position} sur ${total}.`,
  droppedInto: (name: string, into: string, position: number) => `Dépôt terminé : ${name} dans ${into}, en position ${position}.`,
  canceledInto: (name: string, into: string, position: number) => `Déplacement annulé. ${name} revient dans ${into}, en position ${position}.`,
  rootLevel: 'le niveau racine',
}

const chart = {
  chartRoleDescription: 'graphique',
  seriesRoleDescription: 'série',
  legendLabel: 'Légende',
  missingValue: 'Aucune valeur',
  emptyText: 'Aucune donnée',
  loadingText: 'Chargement…',
  otherLabel: 'Autres',
  tableCaption: 'Tableau de données',
  datumLabel: (details: ChartDatumDetails) =>
    `${details.formatted.key ?? String(details.key)}, ${details.seriesName} ${details.formatted.value ?? ''}`,
}

const NO_DATA = 'Aucune donnée.'

const translations = {
  'alert': { close: 'Fermer' },
  'anchor': { root: 'Navigation par ancres' },
  'approval': {
    scopes: 'Autorisations',
    note: 'Remarque',
    reason: 'Motif du refus',
    pending: 'En attente de votre décision',
    approved: 'Approuvé',
    denied: 'Refusé',
    expired: 'Expiré, considéré comme refusé',
  },
  'back-top': { trigger: 'Retour en haut' },
  'breadcrumb': { root: 'Fil d’Ariane', ellipsis: 'Afficher le chemin complet' },
  'calendar-picker': calendar,
  'calendar-range-picker': rangeCalendar,
  'carousel': {
    root: 'Carrousel',
    rootRoleDescription: 'carrousel',
    itemRoleDescription: 'diapositive',
    prevTrigger: 'Diapositive précédente',
    nextTrigger: 'Diapositive suivante',
    autoplayTriggerPlay: 'Démarrer le défilement automatique',
    autoplayTriggerPause: 'Arrêter le défilement automatique',
    indicatorGroup: 'Choisir la diapositive à afficher',
    indicator: page => `Aller à la diapositive ${page}`,
    item: (index, count) => `${index} sur ${count}`,
  },
  'cartesian-chart': {
    ...chart,
    keyLabel: 'Catégorie',
    seriesLabel: 'Série',
    valueLabel: 'Valeur',
    sizeLabel: 'Taille',
    colorLabel: 'Couleur',
    referenceLabel: 'Référence',
    averageLabel: 'Moyenne',
    ohlcLabel: ({ open, high, low, close }) => `Ouverture ${open}, plus haut ${high}, plus bas ${low}, clôture ${close}`,
    ohlcColumns: { open: 'Ouverture', high: 'Plus haut', low: 'Plus bas', close: 'Clôture' },
    boxLabel: ({ min, q1, median, q3, max }) => `Minimum ${min}, Q1 ${q1}, médiane ${median}, Q3 ${q3}, maximum ${max}`,
    boxColumns: { min: 'Minimum', q1: 'Q1', median: 'Médiane', q3: 'Q3', max: 'Maximum', outliers: 'Valeurs aberrantes' },
    zoomLabel: 'Zoom',
    zoomStartLabel: 'Début de la fenêtre',
    zoomEndLabel: 'Fin de la fenêtre',
    aggregatedCaption: ({ caption, rows, ranges }) => `${caption} (${rows} lignes regroupées en ${ranges} plages)`,
    annotationSummary: items => items.map(item => `${item.label}${item.series ? ` (${item.series})` : ''} : ${item.value}.`).join(' '),
    // 直角坐标图的读屏摘要：先报系列数与范围，再逐系列报最低与最高
    summary: (model) => {
      // 一个数据点都没有：只报无数据
      if (!model.range || model.series.every(s => s.count === 0))
        return NO_DATA
      const { first, last, count } = model.range
      const head = `${model.seriesCount} ${model.seriesCount < 2 ? 'série' : 'séries'}, ${count} ${count < 2 ? 'point' : 'points'} entre ${first} et ${last}.`
      const lines = model.series.flatMap((s) => {
        // 这个系列没有数值：跳过不报
        if (!s.min || !s.max)
          return []
        // 最低与最高是同一点（只有一个点）：只报一次
        if (s.min.key === s.max.key && s.min.value === s.max.value)
          return `${s.name} : ${s.max.value} (${s.max.key}).`
        return `${s.name} : minimum ${s.min.value} (${s.min.key}), maximum ${s.max.value} (${s.max.key}).`
      })
      return [head, ...lines].join(' ')
    },
  },
  'cascader': {
    ...tagged,
    empty: 'Aucune donnée',
    noMatch: 'Aucun résultat',
    loading: 'Chargement',
    branchError: 'Impossible de charger les sous-éléments',
    retry: 'Réessayer',
    column: 'Options',
    searchInput: 'Rechercher',
    searchList: 'Résultats de la recherche',
    clearTrigger: 'Effacer',
  },
  'citation': {
    sources: 'Sources',
    preview: 'Aperçu de la source',
    closePreview: 'Fermer l’aperçu de la source',
    citation: (index, title) => `Source ${index} : ${title}`,
    citations: indexes => `Sources ${indexes.join(', ')}`,
    previousSource: 'Source précédente',
    nextSource: 'Source suivante',
    document: 'Document',
    previewLinkSource: 'Ouvrir la source',
    previewLinkDocument: 'Ouvrir le document',
  },
  'clipboard': { copied: 'Copié' },
  'code-view': {
    code: 'Code',
    expand: 'Développer le code',
    collapse: 'Réduire le code',
    foldBlock: (first, last) => (first === last ? `Ligne ${first}` : `Lignes ${first}–${last}`),
  },
  'color-field': { clearTrigger: 'Effacer' },
  'color-picker': {
    ...tagged,
    area: 'Saturation et luminosité',
    areaValueText: (saturation, brightness) => `Saturation ${saturation} %, luminosité ${brightness} %`,
    channel: channel => COLOR_CHANNEL[channel],
    channelValueText: (channel, value) => `${value}${COLOR_UNIT[channel]}`,
    input: channel => ({ hex: 'Hexadécimal', r: 'Rouge', g: 'Vert', b: 'Bleu', a: 'Opacité' })[channel],
    swatch: value => `Couleur ${value}`,
    swatchGroup: 'Nuancier',
    recentSwatchGroup: 'Couleurs récentes',
    eyeDropperTrigger: 'Prélever une couleur à l’écran',
    confirmTrigger: 'Ajouter',
    placeholder: 'Aucune couleur',
    clearTrigger: 'Effacer',
  },
  'color-slider': {
    label: channel => COLOR_CHANNEL[channel],
    valueText: (channel, value) => `${value}${COLOR_UNIT[channel]}`,
  },
  'color-swatch-picker': { group: 'Nuancier', swatch: value => `Couleur ${value}` },
  'combobox': { ...tagged, trigger: 'Afficher les suggestions', clearTrigger: 'Effacer', loading: 'Chargement' },
  'command': { title: 'Palette de commandes', input: 'Rechercher des commandes', list: 'Commandes' },
  'context-menu': { content: 'Menu contextuel' },
  'date-field': {
    ...segments,
    year: 'année',
    quarter: 'trimestre',
    month: 'mois',
    week: 'semaine de l’année',
    day: 'jour',
    clearTrigger: 'Effacer',
  },
  'date-picker': { ...tagged, ...segments, ...calendar, presets: 'Raccourcis', clearTrigger: 'Effacer', confirmTrigger: 'Valider' },
  'date-range-picker': {
    ...segments,
    ...rangeCalendar,
    startDate: 'Date de début',
    endDate: 'Date de fin',
    startTime: 'Heure de début',
    endTime: 'Heure de fin',
    presets: 'Raccourcis',
    clearTrigger: 'Effacer',
    confirmTrigger: 'Valider',
  },
  'dialog': {
    close: 'Fermer',
    dragTrigger: 'Déplacer la boîte de dialogue',
    ok: 'OK',
    cancel: 'Annuler',
    actionError: 'L’action a échoué. Veuillez réessayer.',
  },
  'diff-view': {
    added: 'Ajouté',
    removed: 'Supprimé',
    unchanged: 'Inchangé',
    expandGap: count => `Afficher ${count} ${count < 2 ? 'ligne masquée' : 'lignes masquées'}`,
    diff: 'Différences',
    noChanges: 'Aucune modification',
    truncated: count => (count < 2
      ? `${count} ligne supplémentaire tronquée, non affichée`
      : `${count} lignes supplémentaires tronquées, non affichées`),
    commentOn: (line, side) => `Commenter la ligne ${line} de ${side === 'old' ? 'l’ancienne' : 'la nouvelle'} version`,
  },
  'drawer': { close: 'Fermer', resizeTrigger: 'Redimensionner le panneau', ok: 'OK', cancel: 'Annuler' },
  'expression-input': {
    content: 'Suggestions',
    noMatches: 'Aucun résultat',
    kindVariable: 'Variable',
    kindFunction: 'Fonction',
    position: (line, column) => (line === null ? `Colonne ${column}` : `Ligne ${line}, colonne ${column}`),
    issueRow: (position, message) => `${position} : ${message}`,
    paramOrdinal: index => `argument ${index}`,
    issue: expressionIssueEnUS,
    param: expressionParamEnUS,
    functionDescription: expressionFunctionEnUS,
  },
  'field-array': {
    deleteItem: (index, count) => `Supprimer la ligne ${index} sur ${count}`,
    moveUpTrigger: (index, count) => `Monter la ligne ${index} sur ${count}`,
    moveDownTrigger: (index, count) => `Descendre la ligne ${index} sur ${count}`,
    addTrigger: 'Ajouter une ligne',
  },
  'file-upload': {
    deleteItem: file => `Supprimer ${file.name}`,
    clearTrigger: 'Retirer tous les fichiers',
    dropzone: 'Glissez des fichiers ici ou cliquez pour parcourir',
  },
  'filter-builder': {
    logic: logic => (logic === 'and' ? 'Toutes' : 'Au moins une'),
    match: 'Correspondance',
    group: logic => (logic === 'and' ? 'Remplir toutes les conditions suivantes' : 'Remplir au moins une des conditions suivantes'),
    condition: number => `Condition ${number}`,
    field: number => `Champ de la condition ${number}`,
    operator: number => `Opérateur de la condition ${number}`,
    operand: (number, end) => (end === 'from' ? `Valeur de début de la condition ${number}` : end === 'to' ? `Valeur de fin de la condition ${number}` : `Valeur de la condition ${number}`),
    source: number => `Origine de la valeur de la condition ${number}`,
    sourceOption: source => (source === 'value' ? 'Valeur' : 'Paramètre'),
    operatorOption: operator => ({ eq: 'égal à', neq: 'différent de', gt: 'supérieur à', gte: 'au moins', lt: 'inférieur à', lte: 'au plus', between: 'entre', in: 'parmi', notIn: 'hors de', contains: 'contient', notContains: 'ne contient pas', startsWith: 'commence par', endsWith: 'se termine par', isEmpty: 'est vide', isNotEmpty: 'n’est pas vide' })[operator],
    ignoreCase: 'Ignorer la casse',
    rangeSeparator: 'à',
    booleanOption: value => (value ? 'Oui' : 'Non'),
    addCondition: 'Ajouter une condition',
    addGroup: 'Ajouter un groupe',
    removeCondition: number => `Supprimer la condition ${number}`,
    removeGroup: 'Supprimer le groupe',
    empty: 'Aucune condition pour l’instant',
    added: number => `Condition ${number} ajoutée`,
    removed: number => `Condition ${number} supprimée`,
    moved: number => `Condition ${number} déplacée`,
    issue: FILTER_BUILDER_EN_US.issue,
  },
  'float-button': { trigger: 'Actions' },
  'floating-panel': {
    dragTrigger: 'Déplacer le panneau',
    resizeTrigger: edge => `Redimensionner depuis le ${EDGE[edge]}`,
    resizeValueText: size => `Largeur ${Math.round(size.width)}, hauteur ${Math.round(size.height)}`,
    windowStateTrigger: state => ({ default: 'Restaurer le panneau', maximized: 'Agrandir le panneau', minimized: 'Réduire le panneau' })[state],
    close: 'Fermer',
  },
  'form': {
    required: '{name} est obligatoire',
    type: {
      string: '{name} doit être une chaîne de caractères',
      number: '{name} doit être un nombre',
      integer: '{name} doit être un nombre entier',
      email: '{name} n’est pas une adresse e-mail valide',
      url: '{name} n’est pas une URL valide',
      array: '{name} doit être une liste',
    },
    minLength: '{name} doit contenir au moins {min} caractères',
    maxLength: '{name} ne peut pas dépasser {max} caractères',
    minNumber: '{name} doit être supérieur ou égal à {min}',
    maxNumber: '{name} doit être inférieur ou égal à {max}',
    pattern: '{name} ne respecte pas le format requis',
  },
  'format-input': {
    kind: 'Format',
    mixed: 'Plusieurs valeurs',
    kindOption: kind => ({ 'none': 'Aucun format', 'number': 'Nombre', 'percent': 'Pourcentage', 'date': 'Date', 'rmb-upper': 'RMB en lettres', 'numeral': 'Numération' })[kind],
    decimalsMode: 'Décimales',
    decimalsModeOption: mode => ({ fixed: 'Fixe', range: 'Plage', exact: 'Tel quel' })[mode],
    decimals: 'Positions',
    minDecimals: 'Minimum',
    maxDecimals: 'Maximum',
    grouping: 'Séparateur de milliers',
    rounding: 'Arrondi',
    roundingOption: rounding => ({ 'half-up': 'Au plus proche', 'half-even': 'Au pair', 'floor': 'Vers le bas', 'ceil': 'Vers le haut', 'down': 'Tronquer' })[rounding],
    pattern: 'Motif',
    patternHint: 'yyyy année, MM mois, dd jour, HH heure, mm minute, ss seconde, SSS milliseconde',
    numeralStyle: 'Style',
    numeralStyleOption: style => ({ 'roman-upper': 'Romain (majuscules)', 'roman-lower': 'Romain (minuscules)', 'cn-lower': 'Chinois', 'cn-upper': 'Chinois (financier)' })[style],
    preview: text => `Exemple : ${text}`,
    sampleUnavailable: 'La valeur d’exemple ne convient pas à ce format',
    issue: FORMAT_INPUT_EN_US.issue,
  },
  'funnel-chart': {
    ...chart,
    datumLabel: (details) => {
      const head = `${details.seriesName}, ${details.formatted.value ?? ''}`
      return details.formatted.previous ? `${head}, ${details.formatted.previous} de l’étape précédente` : head
    },
    nameLabel: 'Étape',
    valueLabel: 'Valeur',
    previousLabel: 'Depuis l’étape précédente',
    firstLabel: 'Depuis la première étape',
    // 漏斗图的读屏摘要：阶段数与首末值，再补整体转化率和流失最多的一步
    summary: (model) => {
      // 没有阶段：只报无数据
      if (model.stageCount === 0 || !model.first || !model.last)
        return NO_DATA
      // 只有一个阶段：没有转化可言，报它自己就够
      if (model.stageCount === 1)
        return `1 étape : ${model.first.name} ${model.first.value}.`
      const parts = [`${model.stageCount} étapes, depuis ${model.first.name} (${model.first.value}) jusqu’à ${model.last.name} (${model.last.value}).`]
      // 算得出整体转化率才报
      if (model.overall)
        parts.push(`Conversion globale : ${model.overall}.`)
      // 有流失才指出流失最多的一步
      if (model.steepest)
        parts.push(`Plus forte baisse entre ${model.steepest.from} et ${model.steepest.to}, ${model.steepest.rate} conservés.`)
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
      parts.push(`${details.formatted.links ?? '0'} ${Number(details.values.links ?? 0) < 2 ? 'lien' : 'liens'}`)
      return parts.join(', ')
    },
    sourceLabel: 'Source',
    targetLabel: 'Cible',
    valueLabel: 'Valeur',
    linkLabel: 'Libellé',
    linksLabel: 'Liens',
    incomingLabel: 'Entrants',
    outgoingLabel: 'Sortants',
    // 关系图的读屏摘要：节点与连线总数，再报连线最多的节点
    summary: (model) => {
      // 没有节点：只报无数据
      if (model.nodeCount === 0)
        return NO_DATA
      const head = `${model.nodeCount} ${model.nodeCount < 2 ? 'nœud' : 'nœuds'}, ${model.linkCount} ${model.linkCount < 2 ? 'lien' : 'liens'}.`
      return model.hub ? `${head} Le plus connecté : ${model.hub.name} (${model.hub.degree} ${model.hub.degree < 2 ? 'lien' : 'liens'}).` : head
    },
  },
  'grid-list': { root: 'Éléments' },
  'heatmap': {
    gridLabel: 'Carte de chaleur de l’activité',
    cellLabel: details => `${details.date} : ${details.formatted.value}`,
    matrixCellLabel: details => `${details.row} ${details.column} : ${details.formatted.value}`,
    legendLabel: 'Niveau d’activité',
    legendLow: 'Moins',
    legendHigh: 'Plus',
    emptyText: chart.emptyText,
    loadingText: chart.loadingText,
  },
  'hierarchy-chart': {
    ...chart,
    chartRoleDescription: 'graphique en arbre',
    datumLabel: (details) => {
      const head = `${details.seriesName}, ${details.formatted.value ?? ''}`
      return details.formatted.parentShare ? `${head}, ${details.formatted.parentShare} dans ${details.formatted.parent ?? ''}` : head
    },
    rootLabel: 'Tout',
    pathLabel: 'Chemin',
    nameLabel: 'Chemin',
    valueLabel: 'Valeur',
    levelLabel: level => `Niveau ${level}`,
    parentShareLabel: 'Part du parent',
    rootShareLabel: 'Part du total',
    // 层级图的读屏摘要：当前层的项数与合计，再报最大的一项
    summary: (model) => {
      // 当前层没有子项：只报无数据
      if (model.childCount === 0)
        return NO_DATA
      const head = `${model.root} : ${model.childCount} ${model.childCount < 2 ? 'élément' : 'éléments'}, total ${model.total}.`
      return model.largest ? `${head} Le plus grand : ${model.largest.name} ${model.largest.value} (${model.largest.share}).` : head
    },
  },
  'image-cropper': {
    cropArea: 'Zone de recadrage',
    valueText: rect => `X ${rect.x}, Y ${rect.y}, largeur ${rect.width}, hauteur ${rect.height}`,
    handleTopLeft: 'Poignée du coin supérieur gauche',
    handleTop: 'Poignée du bord supérieur',
    handleTopRight: 'Poignée du coin supérieur droit',
    handleRight: 'Poignée du bord droit',
    handleBottomRight: 'Poignée du coin inférieur droit',
    handleBottom: 'Poignée du bord inférieur',
    handleBottomLeft: 'Poignée du coin inférieur gauche',
    handleLeft: 'Poignée du bord gauche',
    zoomSlider: 'Zoom',
    rotateSlider: 'Rotation',
    flipHorizontal: 'Retourner horizontalement',
    flipVertical: 'Retourner verticalement',
  },
  'image-viewer': {
    content: 'Aperçu de l’image',
    toolbar: 'Outils d’image',
    close: 'Fermer',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    rotateLeft: 'Faire pivoter à gauche',
    rotateRight: 'Faire pivoter à droite',
    flipHorizontal: 'Retourner horizontalement',
    flipVertical: 'Retourner verticalement',
    reset: 'Réinitialiser',
    prev: 'Image précédente',
    next: 'Image suivante',
    counter: (index, count) => `${index} / ${count}`,
  },
  'json-viewer': {
    text: 'Source JSON',
    tree: 'JSON',
    root: 'racine',
    objectPreview: count => `{…} ${count}`,
    arrayPreview: count => `[…] ${count}`,
    collapsedBranchLabel: (name, count) => `${name}, ${count} ${count < 2 ? 'élément' : 'éléments'}`,
    moreItems: count => `… ${count} de plus`,
    empty: 'Aucune donnée',
    toolbar: 'Outils JSON',
    expandAll: 'Tout déplier',
    collapseAll: 'Tout replier',
    wrap: 'Retour à la ligne',
    copy: 'Copier le JSON',
    copied: 'Copié',
    showText: 'Afficher le JSON brut',
    showTree: 'Afficher l’arbre',
  },
  'kbd': {
    keyName: (key, platform) => keyText(KEY_NAME, key, platform),
    keyLabel: (key, platform) => keyText(KEY_LABEL, key, platform),
    hotkey: names => names.join(' + '),
  },
  'listbox': { empty: 'Aucune donnée', loading: 'Chargement' },
  'loading-bar': { root: 'Chargement' },
  'log': { log: 'Journal', scrollToBottom: 'Faire défiler jusqu’en bas' },
  'markdown-stream': { completed: 'Réponse terminée' },
  'marquee': { autoplayTriggerPause: 'Suspendre le défilement', autoplayTriggerPlay: 'Reprendre le défilement' },
  'mention': { content: 'Mentions', empty: 'Aucun résultat', loading: 'Chargement' },
  'menubar': { root: 'Barre de menus' },
  'message-feed': {
    feed: 'Conversation',
    scrollToBottom: 'Faire défiler jusqu’en bas',
    scrollToBottomUnread: count => `Faire défiler jusqu’en bas, ${count} ${count < 2 ? 'nouveau message' : 'nouveaux messages'}`,
    item: (position, size, role) => {
      const who = role == null ? '' : `, ${({ user: 'utilisateur', assistant: 'assistant', system: 'système' })[role]}`
      return size > 0 ? `Message ${position} sur ${size}${who}` : `Message ${position}${who}`
    },
  },
  'navigation-menu': { root: 'Navigation principale' },
  'notification': { region: 'Notifications', close: 'Fermer' },
  'pagination': {
    root: 'Pagination',
    firstTrigger: 'Première page',
    prevTrigger: 'Page précédente',
    nextTrigger: 'Page suivante',
    lastTrigger: 'Dernière page',
    item: page => `Page ${page}`,
    ellipsis: count => `${count} ${count < 2 ? 'autre page' : 'autres pages'}`,
    pageSizeSelect: 'Éléments par page',
    pageSizeOption: size => `${size} / page`,
    summary: (start, end, count) => `${start}-${end} sur ${count}`,
    jumper: 'Aller à la page',
  },
  'password-input': {
    visibilityTriggerShow: 'Afficher le mot de passe',
    visibilityTriggerHide: 'Masquer le mot de passe',
    capsLockOn: 'Verrouillage des majuscules activé',
    strengthMeter: 'Robustesse du mot de passe',
  },
  'pie-chart': {
    ...chart,
    datumLabel: details => `${details.seriesName}, ${details.formatted.value ?? ''}, ${details.formatted.share ?? ''}`,
    centerLabel: 'Total',
    nameLabel: 'Nom',
    valueLabel: 'Valeur',
    shareLabel: 'Part',
    // 饼图的读屏摘要：扇区数与合计，再报最大和最小的扇区
    summary: (model) => {
      const first = model.slices[0]
      const last = model.slices.at(-1)
      // 没有扇区：只报无数据
      if (model.sliceCount === 0 || !first || !last)
        return NO_DATA
      const head = `${model.sliceCount} ${model.sliceCount < 2 ? 'secteur' : 'secteurs'}, total ${model.total}.`
      // 只有一个扇区：不分最大最小
      if (model.sliceCount === 1)
        return `${head} ${first.name} : ${first.share}.`
      return `${head} Le plus grand : ${first.name} ${first.share}. Le plus petit : ${last.name} ${last.share}.`
    },
  },
  'pin-input': { input: (index, length) => `Caractère ${index} sur ${length}` },
  'popconfirm': { ok: 'OK', cancel: 'Annuler' },
  'popover': { close: 'Fermer' },
  'progress': { segmentValueText: ({ value, label }) => `${value}, ${label}` },
  'prompt-input': { send: 'Envoyer', stop: 'Arrêter la génération' },
  'question-flow': {
    prompt: 'Question',
    options: 'Options',
    note: 'Autre réponse',
    prev: 'Question précédente',
    next: 'Question suivante',
    progress: (current, total) => `Question ${current} sur ${total}`,
    submitted: 'Réponses envoyées',
    // 题目下方的选择数量提示，按上下限换说法
    selectionRange: (min, max) => {
      // 没设上限：只说至少选几项
      if (max === undefined)
        return `Choisissez au moins ${min} ${min < 2 ? 'option' : 'options'}`
      // 上下限相同：要求恰好这么多项
      if (min === max)
        return `Choisissez ${min} ${min < 2 ? 'option' : 'options'}`
      return min > 1 ? `Choisissez entre ${min} et ${max} options` : `Choisissez jusqu’à ${max} ${max < 2 ? 'option' : 'options'}`
    },
  },
  'radar-chart': {
    ...chart,
    nameLabel: 'Nom',
    // 雷达图的读屏摘要：系列与指标数，再逐系列报最高和最低的指标
    summary: (model) => {
      // 没有系列：只报无数据
      if (model.seriesCount === 0)
        return NO_DATA
      const head = `${model.seriesCount} ${model.seriesCount < 2 ? 'série' : 'séries'} sur ${model.indicatorCount} ${model.indicatorCount < 2 ? 'indicateur' : 'indicateurs'}.`
      const parts = model.series.map((s) => {
        // 这个系列一个数值都没有
        if (!s.highest)
          return `${s.name} : aucune valeur.`
        return s.lowest
          ? `${s.name} : plus élevé ${s.highest.indicator} ${s.highest.value}, plus bas ${s.lowest.indicator} ${s.lowest.value}.`
          : `${s.name} : ${s.highest.indicator} ${s.highest.value}.`
      })
      return [head, ...parts].join(' ')
    },
  },
  'rating': { item: (value, count) => `${value} sur ${count} étoiles` },
  'reasoning': {
    label: 'Processus de réflexion',
    thinking: 'Réflexion…',
    thinkingFor: 'Réflexion depuis {seconds} s',
    thoughtFor: 'A réfléchi pendant {seconds} s',
  },
  'resizable': { root: 'Zone redimensionnable', handle: edge => `Redimensionner depuis le ${EDGE[edge]}` },
  'sankey-chart': {
    ...chart,
    datumLabel: details => `${details.seriesName}, ${details.formatted.value ?? ''}`,
    sourceLabel: 'Source',
    targetLabel: 'Cible',
    valueLabel: 'Valeur',
    inflowLabel: 'Depuis',
    outflowLabel: 'Vers',
    // 桑基图的读屏摘要：节点与流的条数、合计，再报最大的一条流
    summary: (model) => {
      // 没有流：只报无数据
      if (model.linkCount === 0)
        return NO_DATA
      const head = `${model.nodeCount} ${model.nodeCount < 2 ? 'nœud' : 'nœuds'}, ${model.linkCount} flux, total ${model.total}.`
      return model.largest ? `${head} Flux le plus important : ${model.largest.source} vers ${model.largest.target}, ${model.largest.value}.` : head
    },
  },
  'scrollbar': { thumb: 'Barre de défilement' },
  'select': { ...tagged, clearTrigger: 'Effacer', content: 'Options', empty: 'Aucune donnée', loading: 'Chargement', loadError: 'Impossible de charger les options', retry: 'Réessayer' },
  'side-nav': { root: 'Barre latérale', input: 'Filtrer la navigation', noMatch: 'Aucun résultat' },
  'signature-pad': {
    label: 'Signature',
    clearTrigger: 'Effacer la signature',
    undoTrigger: 'Annuler le dernier trait',
    redoTrigger: 'Rétablir le trait',
    statusEmpty: 'Pas encore de signature',
    statusSigned: 'Signé',
  },
  'sortable': {
    root: 'Liste triable',
    itemDragTrigger: name => `Réorganiser ${name}`,
    itemDragTriggerRoleDescription: 'élément triable',
    picked: (name, position, total) => `Élément saisi : ${name}. Position ${position} sur ${total}. Utilisez les touches fléchées pour déplacer, Espace pour déposer, Échap pour annuler.`,
    moved: (_name, position, total) => `Nouvelle position : ${position} sur ${total}.`,
    dropped: (name, position) => `Dépôt terminé : ${name} en position ${position}.`,
    canceled: (name, position) => `Tri annulé. ${name} revient en position ${position}.`,
    movedToList: (listName, listPosition, listTotal, position, total) =>
      `Déplacement vers ${listName}, liste ${listPosition} sur ${listTotal}. Position ${position} sur ${total}.`,
    droppedInList: (name, listName, listPosition, position) => `Dépôt terminé : ${name} dans ${listName}, liste ${listPosition}, en position ${position}.`,
  },
  'sparkline': {
    // 迷你图的读屏摘要：胜负图报各有几次，其余报范围、参考值与末值走向
    summary: (model) => {
      // 没有数据点：只报无数据
      if (model.count === 0)
        return NO_DATA
      // 胜负图：报胜、负次数，有平局再加上平
      if (model.variant === 'win-loss') {
        const parts = [`${model.wins} ${model.wins < 2 ? 'victoire' : 'victoires'}`, `${model.losses} ${model.losses < 2 ? 'défaite' : 'défaites'}`]
        if (model.ties > 0)
          parts.push(`${model.ties} ${model.ties < 2 ? 'égalité' : 'égalités'}`)
        return `${model.count} ${model.count < 2 ? 'résultat' : 'résultats'} : ${parts.join(', ')}.`
      }
      const reference = model.reference == null ? '' : ` Référence : ${model.reference}.`
      // 只有一个点：没有范围和走向可报
      if (model.count === 1)
        return `1 point : ${model.last}.${reference}`
      const range = model.min === model.max ? `tous égaux à ${model.max}` : `compris entre ${model.min} et ${model.max}`
      const head = `${model.count} points, ${range}.${reference}`
      // 首末相同：说明持平
      if (model.direction === 'flat')
        return `${head} Dernière valeur ${model.last}, identique à la première.`
      // 算不出变化量：只报末值
      if (model.change == null)
        return `${head} Dernière valeur ${model.last}.`
      return `${head} Dernière valeur ${model.last}, en ${model.direction === 'up' ? 'hausse' : 'baisse'} de ${model.change} par rapport à la première.`
    },
  },
  'spinner': { label: 'Chargement' },
  'splitter': { root: 'Panneaux fractionnés', resizeTrigger: index => `Redimensionner le panneau ${index + 1}` },
  'steps': { progressLabel: 'Progression des étapes', progressValueText: percent => `${percent} % terminé` },
  'table': {
    ...drag,
    sort: column => `Trier par ${column}`,
    columnResize: column => `Redimensionner la colonne ${column}`,
    columnDrag: column => `Réorganiser la colonne ${column}`,
    columnDragRoleDescription: 'colonne déplaçable',
    selectAll: 'Sélectionner toutes les lignes',
    toolbar: 'Barre d’outils du tableau',
    columnList: 'Paramètres des colonnes',
    columnVisibility: column => `Afficher la colonne ${column}`,
    filter: column => `Filtrer ${column}`,
    empty: 'Aucune donnée',
    loading: 'Chargement',
  },
  'tabs': { ...drag, overflowTrigger: 'Plus d’onglets', addTrigger: 'Ajouter un onglet' },
  'tag': { close: 'Supprimer' },
  'tag-group': { deleteItem: label => `Supprimer ${label}`, list: 'Étiquettes' },
  'tags-input': { deleteItem: value => `Supprimer ${value}`, editTagInput: value => `Modifier ${value}`, clearTrigger: 'Effacer' },
  'text-field': { clearTrigger: 'Effacer' },
  'time-field': { ...segments, clearTrigger: 'Effacer' },
  'time-picker': { ...tagged, ...segments, presets: 'Raccourcis', clearTrigger: 'Effacer', confirmTrigger: 'Ajouter' },
  'time-range-picker': { ...segments, startTime: 'Heure de début', endTime: 'Heure de fin', presets: 'Raccourcis', clearTrigger: 'Effacer' },
  'timer': {
    time: ({ days, hours, minutes, seconds }) => {
      const words = [
        `${hours} ${hours < 2 ? 'heure' : 'heures'}`,
        `${minutes} ${minutes < 2 ? 'minute' : 'minutes'}`,
        `${seconds} ${seconds < 2 ? 'seconde' : 'secondes'}`,
      ]
      return days > 0 ? [`${days} ${days < 2 ? 'jour' : 'jours'}`, ...words].join(' ') : words.join(' ')
    },
    start: 'Démarrer',
    pause: 'Mettre en pause',
    resume: 'Reprendre',
    reset: 'Réinitialiser',
  },
  'tool-call': {
    inputStreaming: 'Préparation…',
    inputAvailable: 'Exécution…',
    awaitingApproval: 'En attente d’approbation',
    outputAvailable: 'Terminé',
    outputError: 'Échec',
  },
  'toolbar': { overflowTrigger: 'Plus' },
  'tooltip': { keyLabel: (key, platform) => keyText(KEY_LABEL, key, platform) },
  'tour': { close: 'Fermer', progress: (step, count) => `Étape ${step} sur ${count}` },
  'transfer': { toTarget: 'Déplacer vers la liste cible', toSource: 'Déplacer vers la liste source', sourceTitle: 'Liste source', targetTitle: 'Liste cible', selectAll: 'Tout sélectionner', empty: 'Aucune donnée', loading: 'Chargement' },
  'tree': {
    ...drag,
    loading: 'Chargement',
    branchError: 'Impossible de charger les sous-éléments',
    retry: 'Réessayer',
    branchEmpty: 'Aucun sous-élément',
  },
  'tree-select': {
    ...tagged,
    tree: 'Options arborescentes',
    clearTrigger: 'Effacer',
    empty: 'Aucune donnée',
    loading: 'Chargement',
    branchError: 'Impossible de charger les sous-éléments',
    retry: 'Réessayer',
    branchEmpty: 'Aucun sous-élément',
    searchInput: 'Rechercher',
    searchPlaceholder: 'Rechercher une option',
    noMatch: 'Aucun résultat',
  },
  'truncate': { expand: 'Afficher plus', collapse: 'Afficher moins' },
} satisfies XhLocaleTranslations

/** Français。 */
export const frFR: XhLocale = { locale: 'fr-FR', translations }
