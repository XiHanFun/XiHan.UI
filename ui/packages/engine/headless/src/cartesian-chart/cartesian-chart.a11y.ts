/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图对象数组那一条管线的无障碍段：摘要与数据表。

import type { TableModel } from '@xihan-ui/viz'
import type { ChartKey } from '../shared/chart'
import type { CartesianDerived, CartesianSeriesValues } from './cartesian-chart.derive'
import type { CartesianFormats } from './cartesian-chart.format'
import type { CartesianSpec } from './cartesian-chart.normalize'
import type { CartesianAnnotation, CartesianAnnotationSummary, CartesianChartTranslations } from './cartesian-chart.types'
import { buildTableModel } from '@xihan-ui/viz'
import { buildChartSummary } from '../shared/chart'
import { cartesianFormats, formatBin } from './cartesian-chart.format'
import { cartesianDatumId } from './cartesian-chart.marks'
import { cartesianKeyId } from './cartesian-chart.normalize'

/**
 * 摘要里的注释：参考线、参考带与平均线写出名字与值（注释本身对读屏隐藏，信息由摘要承担）；
 * 标出的点与趋势线不写：前者的值在数据表里，后者是由数据推出来的。
 */
function annotationSummaryItems(
  derived: CartesianDerived,
  annotations: readonly CartesianAnnotation[],
  formats: CartesianFormats,
  translations: CartesianChartTranslations,
): CartesianAnnotationSummary[] {
  const items: CartesianAnnotationSummary[] = []
  const text = (axis: 'x' | 'y', v: unknown): string => {
    const n = v instanceof Date && axis === 'y' ? v.valueOf() : v
    return axis === 'y' && typeof n === 'number' ? formats.value(n) : formats.key(v as ChartKey)
  }
  // 逐条注释写出摘要项；其他种类（标出的点、趋势线）不进摘要
  for (const a of annotations) {
    if (a.kind === 'line') {
      items.push({ kind: 'line', label: a.label ?? translations.referenceLabel, series: null, value: text(a.axis, a.value) })
    }
    else if (a.kind === 'band') {
      items.push({ kind: 'band', label: a.label ?? translations.referenceLabel, series: null, value: `${text(a.axis, a.from)} – ${text(a.axis, a.to)}` })
    }
    else if (a.kind === 'average') {
      const s = derived.visible.find(v => v.spec.id === a.series)
      const values = s?.values.filter((v): v is number => v != null) ?? []
      // 找不到系列（已隐藏），或系列没有任何有值的点：没有均值可写，跳过
      if (!s || values.length === 0)
        continue
      items.push({ kind: 'average', label: a.label ?? translations.averageLabel, series: s.spec.name, value: formats.value(values.reduce((sum, v) => sum + v, 0) / values.length) })
    }
  }
  return items
}

/** 读屏用的摘要与数据表：先建格式化器，再汇总每个系列的点生成文字摘要，最后按系列形态选宽表、长表或统计表；格式化器一并交回供提示框复用。 */
export function cartesianA11y(
  derived: CartesianDerived,
  locale: string,
  translations: CartesianChartTranslations,
  annotations: readonly CartesianAnnotation[],
): { summary: string, table: TableModel, formats: CartesianFormats } {
  const { spec } = derived
  const base = cartesianFormats(spec, locale)
  // 分箱的键在摘要与数据表里写成「起 – 止」
  const bins = new Map<string, number>()
  // 收集分箱（直方图）每个键对应的区间终点
  for (const s of derived.visible) {
    s.ends?.forEach((end, j) => {
      const id = cartesianKeyId(spec.keys[j])
      // 只记第一次出现的终点，终点缺失的跳过
      if (end != null && id != null && !bins.has(id))
        bins.set(id, end)
    })
  }
  const formats: CartesianFormats = bins.size === 0
    ? base
    : { ...base, key: (key) => {
        const end = bins.get(cartesianKeyId(key) ?? '')
        return end == null ? base.key(key) : formatBin(base, key, end)
      } }
  // 规格不合法（id 重复）时也要给出摘要与数据表：同一个 id 只取第一个系列
  const ids = new Set<string>()
  const unique = derived.visible.filter(s => !ids.has(s.spec.id) && ids.add(s.spec.id))
  const series = unique.map(s => ({
    id: s.spec.id,
    name: s.spec.name,
    points: s.keyAt
      ? s.values.map((value, p) => ({ key: spec.keys[s.keyAt![p]!]!, value }))
      : spec.keys.map((key, j) => ({ key, value: s.values[j] ?? null })),
  }))
  const notes = annotationSummaryItems(derived, annotations, formats, translations)
  const summary = [
    translations.summary(buildChartSummary(series, { formatKey: k => formats.key(k as ChartKey), formatValue: v => formats.value(v) })),
    ...(notes.length > 0 ? [translations.annotationSummary(notes)] : []),
  ].join(' ')
  // 含散点时一个 x 上可以有多个点，按键对齐的宽表放不下：改成每个数据一行的长表；K 线一个键四个价，每个价一列
  const table = unique.some(s => s.keyAt)
    ? pointTable(unique, spec, formats, translations)
    : unique.some(s => s.ohlc || s.boxes || s.lows)
      ? statsTable(unique, spec, formats, translations)
      : buildTableModel({
          keyLabel: translations.keyLabel,
          series,
          formatKey: k => formats.key(k as ChartKey),
          formatValue: v => formats.value(v),
          missingText: translations.missingValue,
        })
  return { summary, table, formats }
}

/**
 * K 线、箱线与区间的数据表：首列是自变量，K 线系列开高低收各一列、箱线系列五数与离群点各一列
 * （多个系列时列名带上系列名），区间写成一格「下 – 上」，其余系列各一列。
 */
function statsTable(
  series: readonly CartesianSeriesValues[],
  spec: CartesianSpec,
  formats: CartesianFormats,
  translations: CartesianChartTranslations,
): TableModel {
  const ohlcFields = ['open', 'high', 'low', 'close'] as const
  const boxFields = ['min', 'q1', 'median', 'q3', 'max', 'outliers'] as const
  const many = series.length > 1
  const columns: TableModel['columns'][number][] = [{ id: 'key', label: translations.keyLabel }]
  const label = (s: CartesianSeriesValues, name: string): string => (many ? `${s.spec.name} ${name}` : name)
  // 逐系列定列：K 线开高低收，箱线五数加离群点，其余一系列一列
  for (const s of series) {
    if (s.ohlc) {
      for (const f of ohlcFields)
        columns.push({ id: `${s.spec.id}:${f}`, label: label(s, translations.ohlcColumns[f]) })
    }
    else if (s.boxes) {
      for (const f of boxFields)
        columns.push({ id: `${s.spec.id}:${f}`, label: label(s, translations.boxColumns[f]) })
    }
    else {
      columns.push({ id: s.spec.id, label: s.spec.name })
    }
  }
  const cell = (v: number | null | undefined): TableModel['rows'][number]['cells'][number] =>
    v == null ? { value: null, text: translations.missingValue } : { value: v, text: formats.value(v) }
  return {
    columns,
    rows: spec.keys.map(key => ({
      key,
      cells: [
        { value: key, text: formats.key(key) },
        ...series.flatMap((s) => {
          const j = spec.keyIndex.get(cartesianKeyId(key)!)!
          // K 线系列：每个键取开高低收四个值
          if (s.ohlc)
            return ohlcFields.map(f => cell(s.ohlc![j]?.[f]))
          const box = s.boxes?.[j]
          if (s.boxes) {
            // 离群点写成一格：逐个列出；没有离群点写空
            const outliers = box?.outliers ?? []
            return [...boxFields.slice(0, 5).map(f => cell(box?.[f as 'min'])), { value: outliers, text: outliers.map(formats.value).join(', ') }]
          }
          // 区间写成一格「下 – 上」
          const low = s.lows?.[j]
          const high = s.values[j]
          // 区间系列：下界与上界写成一格；任一端缺失记为缺失
          if (s.lows)
            return [low == null || high == null ? cell(null) : { value: [low, high], text: `${formats.value(low)} – ${formats.value(high)}` }]
          return [cell(high)]
        }),
      ],
    })),
  }
}

/** 长表：系列、x、y 各一列，有气泡时再加大小一列、按值着色时再加一列；每个有值的数据一行，系列按声明次序、系列内按位置。 */
function pointTable(
  series: readonly CartesianSeriesValues[],
  spec: CartesianSpec,
  formats: CartesianFormats,
  translations: CartesianChartTranslations,
): TableModel {
  const sized = series.some(s => s.sizes)
  const colored = series.some(s => s.colors)
  const cell = (v: number | null | undefined): TableModel['rows'][number]['cells'][number] =>
    v == null ? { value: null, text: translations.missingValue } : { value: v, text: formats.measure(v) }
  const rows: TableModel['rows'][number][] = []
  // 逐系列、系列内逐点出行
  for (const s of series) {
    s.values.forEach((value, p) => {
      // 没有值的点不出行
      if (value == null)
        return
      const key = spec.keys[s.keyAt ? s.keyAt[p]! : p]!
      rows.push({
        key: `${s.spec.id}:${s.pointIds?.[p] ?? cartesianDatumId(key)}`,
        cells: [
          { value: s.spec.name, text: s.spec.name },
          { value: key, text: formats.key(key) },
          { value, text: formats.value(value) },
          ...(sized ? [cell(s.sizes?.[p])] : []),
          ...(colored ? [cell(s.colors?.[p])] : []),
        ],
      })
    })
  }
  return {
    columns: [
      { id: 'series', label: translations.seriesLabel },
      { id: 'key', label: translations.keyLabel },
      { id: 'value', label: translations.valueLabel },
      ...(sized ? [{ id: 'size', label: translations.sizeLabel }] : []),
      ...(colored ? [{ id: 'color', label: translations.colorLabel }] : []),
    ],
    rows,
  }
}
