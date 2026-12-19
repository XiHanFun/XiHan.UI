/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图对象数组那一条管线的派生段：隐藏系列之后按键取值，散点、箱线、K 线与瀑布各自的取法，以及堆叠。

import type { DensityPoint, WaterfallStep } from '@xihan-ui/viz'
import type { ChartSpecIssue } from '../shared/chart'
import type { CartesianSeriesSpec, CartesianSpec } from './cartesian-chart.normalize'
import { DIAGNOSTIC_CODES } from '@xihan-ui/core'
import { boxplotStats, isVizError, kde, stack, waterfall } from '@xihan-ui/viz'
import { cartesianKeyId, filled, numberOf, timeValue } from './cartesian-chart.normalize'

/**
 * 一个系列的值与堆叠后的两端，数组按「位置」对齐：柱与折线每个键一个位置（即 keys 的位置），缺失为 null；
 * 散点每个点一个位置，按 x 在键序里的次序、同一 x 上按数据次序排。
 */
export interface CartesianSeriesValues {
  readonly spec: CartesianSeriesSpec
  /** 原始值。 */
  readonly values: readonly (number | null)[]
  /** 这个位置取自哪一行；没有时为 −1。 */
  readonly rows: readonly number[]
  /** 散点：位置 → 它的 x 在 keys 里的位置；柱与折线为 null（位置就是键的位置）。 */
  readonly keyAt: readonly number[] | null
  /** 散点：每个点的身份串，标记键与抖动的种子都取它；柱与折线为 null。 */
  readonly pointIds: readonly string[] | null
  /** 气泡的大小；不是气泡为 null。 */
  readonly sizes: readonly number[] | null
  /** 按值着色的值，缺失为 null；不按值着色为 null。 */
  readonly colors: readonly (number | null)[] | null
  /** 瀑布的每一步（与位置对齐）；不是瀑布为 null。 */
  readonly steps: readonly (WaterfallStep | null)[] | null
  /** 分箱的柱：每一箱区间的止点（日期取时间值）；不分箱为 null。 */
  readonly ends: readonly (number | null)[] | null
  /** K 线：每个键上的开高低收；不是 K 线为 null。 */
  readonly ohlc: readonly (CartesianOhlc | null)[] | null
  /** 箱线：每个键上的五数、离群点与小提琴的密度；不是箱线为 null。 */
  readonly boxes: readonly (CartesianBox | null)[] | null
  /** 区间：每个键上的下端（values 是上端）；不是区间为 null。 */
  readonly lows: readonly (number | null)[] | null
  /** 贴近基线的一端。 */
  readonly low: readonly (number | null)[]
  /** 值所在的一端。 */
  readonly high: readonly (number | null)[]
  /** 这一列朝该方向最外层的段（远离基线的一端做圆角）。 */
  readonly outermost: readonly boolean[]
}

export interface CartesianDerived {
  readonly spec: CartesianSpec
  /** 可见系列，按声明次序。 */
  readonly visible: readonly CartesianSeriesValues[]
  readonly issues: readonly ChartSpecIssue[]
  /** 数据引用（系列 id → 行号）→ 在系列里的位置；隐藏系列与没有值的行不在表里。 */
  readonly keyOfRow: ReadonlyMap<string, ReadonlyMap<number, number>>
}

/**
 * 散点的点：x 落在键序里、y 是数的行各一个点；气泡还要大小是正数。按 x 在键序里的次序排，同一 x 上按数据次序。
 * 身份缺省是「x 的身份串#同一 x 上的出现次序」：往后追加数据、改某个点的 y，已有的点都保持身份。
 */
function scatterPoints(spec: CartesianSpec, s: CartesianSeriesSpec): Omit<CartesianSeriesValues, 'low' | 'high' | 'outermost'> {
  const points: { row: number, at: number, value: number, size: number, color: number | null, id: string }[] = []
  const seen = new Map<number, number>()
  const ids = new Set<string>()
  spec.rows.forEach((row, index) => {
    const key = cartesianKeyId(row[s.x])
    const at = key == null ? undefined : spec.keyIndex.get(key)
    // x 不在键序里（缺失或不合法）：这一行不成点
    if (at === undefined)
      return
    // 出现次序按 x 合法的每一行数：某行的 y 由缺失变成有值时，别的点不换身份
    const occurrence = seen.get(at) ?? 0
    seen.set(at, occurrence + 1)
    const value = numberOf(row[s.y])
    const size = s.size == null ? 1 : numberOf(row[s.size])
    // y 不是数，或气泡大小不是正数：没有可画的点
    if (value == null || size == null || size <= 0)
      return
    const own = s.datumId == null ? null : cartesianKeyId(row[s.datumId])
    let id = own ?? `${key}#${occurrence}`
    // 作者给的身份撞了：后来的那个加上行号，标记键不能重
    if (ids.has(id))
      id = `${id}#${index}`
    ids.add(id)
    points.push({ row: index, at, value, size, color: s.color == null ? null : numberOf(row[s.color]), id })
  })
  points.sort((a, b) => a.at - b.at || a.row - b.row)
  return {
    spec: s,
    values: points.map(p => p.value),
    rows: points.map(p => p.row),
    keyAt: points.map(p => p.at),
    pointIds: points.map(p => p.id),
    sizes: s.size == null ? null : points.map(p => p.size),
    colors: s.color == null ? null : points.map(p => p.color),
    steps: null,
    ends: null,
    ohlc: null,
    boxes: null,
    lows: null,
  }
}

/** 箱线一个键上的统计：须线两端、四分位与中位数、须线外的离群点、小提琴的密度轮廓。 */
export interface CartesianBox {
  readonly min: number
  readonly q1: number
  readonly median: number
  readonly q3: number
  readonly max: number
  readonly outliers: readonly number[]
  /** 小提琴的密度：在最小到最大值之间均匀取样；箱线为 null。 */
  readonly density: readonly DensityPoint[] | null
}

/** 小提琴轮廓的取样点数。 */
const VIOLIN_SAMPLES = 32

/**
 * 箱线：原始值按 x 分组求五数（R-7 四分位，须线到 1.5 倍四分距以内最远的点，其外为离群点；不要离群点时须线直达两端），
 * 小提琴另求核密度；算好的五数每个键取第一行，五个数须依次不减，否则报 chart.invalid-range。数值是中位数。
 */
function boxplotValues(spec: CartesianSpec, s: CartesianSeriesSpec, issues: ChartSpecIssue[]): Omit<CartesianSeriesValues, 'low' | 'high' | 'outermost'> {
  const n = spec.keys.length
  const box = s.box!
  const rows = filled(n, -1)
  const groups = Array.from({ length: n }, (): number[] => [])
  const given = filled<CartesianBox | null>(n, null)
  spec.rows.forEach((row, index) => {
    const id = cartesianKeyId(row[s.x])
    const at = id == null ? undefined : spec.keyIndex.get(id)
    // x 不在键序里：这一行不用
    if (at === undefined)
      return
    // 原始值模式：同一个键下的值归成一组，之后统一求统计量
    if (box.raw != null) {
      const v = numberOf(row[box.raw])
      // 不是数的值不进组
      if (v == null)
        return
      // 这个键第一次出现的行记为它的代表行
      if (rows[at] === -1)
        rows[at] = index
      groups[at]!.push(v)
      return
    }
    // 给定五数模式：每个键只取第一行
    if (rows[at] !== -1)
      return
    rows[at] = index
    const f = box.stats!
    const five = [row[f.min], row[f.q1], row[f.median], row[f.q3], row[f.max]].map(numberOf)
    // 五数有缺：这个键没有箱
    if (five.some(v => v == null))
      return
    const [min, q1, median, q3, max] = five as number[]
    // 五数不依次不减：报数据问题，这个键没有箱
    if (!(min! <= q1! && q1! <= median! && median! <= q3! && q3! <= max!)) {
      issues.push({ code: DIAGNOSTIC_CODES.chartInvalidRange, message: '箱线的五数必须依次不减：最小 ≤ 下四分位 ≤ 中位数 ≤ 上四分位 ≤ 最大', detail: { series: s.id, row: index, five } })
      return
    }
    given[at] = { min: min!, q1: q1!, median: median!, q3: q3!, max: max!, outliers: [], density: null }
  })
  const boxes = box.raw == null
    ? given
    : groups.map((values): CartesianBox | null => {
        const stats = boxplotStats(values)
        // 这一组没有可用的值：没有箱
        if (!stats)
          return null
        // 不要离群点：须线直达最小与最大值
        return {
          min: box.outliers ? stats.lowWhisker : stats.min,
          q1: stats.q1,
          median: stats.median,
          q3: stats.q3,
          max: box.outliers ? stats.highWhisker : stats.max,
          outliers: box.outliers ? stats.outliers : [],
          density: box.style === 'violin' ? kde(values, { points: VIOLIN_SAMPLES, extent: [stats.min, stats.max] }) : null,
        }
      })
  return { spec: s, values: boxes.map(b => b?.median ?? null), rows, keyAt: null, pointIds: null, sizes: null, colors: null, steps: null, ends: null, ohlc: null, boxes, lows: null }
}

/** K 线一个键上的开高低收。 */
export interface CartesianOhlc {
  readonly open: number
  readonly high: number
  readonly low: number
  readonly close: number
}

/**
 * K 线：每个键取第一行的开高低收，四个都是数才算一根；数值（提示框、摘要、数据表的主值）是收盘。
 * 最低价高于开盘或收盘、最高价低于开盘或收盘的行报 chart.ohlc-range，整张图按规格不合法处理。
 */
function candlestickValues(spec: CartesianSpec, s: CartesianSeriesSpec, rows: readonly number[], issues: ChartSpecIssue[]): Omit<CartesianSeriesValues, 'low' | 'high' | 'outermost'> {
  const fields = s.ohlc!
  const ohlc = rows.map((r): CartesianOhlc | null => {
    const row = r < 0 ? undefined : spec.rows[r]
    // 没有对应的数据行
    if (!row)
      return null
    const [open, high, low, close] = [row[fields.open], row[fields.high], row[fields.low], row[fields.close]].map(numberOf)
    // 四个价有缺：这一根不画
    if (open == null || high == null || low == null || close == null)
      return null
    // 最低价高于开盘或收盘、或最高价低于开盘或收盘：报数据问题，这一根不画
    if (low > Math.min(open, close) || high < Math.max(open, close)) {
      issues.push({ code: DIAGNOSTIC_CODES.chartOhlcRange, message: 'K 线的最低价不能高于开盘或收盘，最高价不能低于开盘或收盘', detail: { series: s.id, row: r, open, high, low, close } })
      return null
    }
    return { open, high, low, close }
  })
  return { spec: s, values: ohlc.map(o => o?.close ?? null), rows, keyAt: null, pointIds: null, sizes: null, colors: null, steps: null, ends: null, ohlc, boxes: null, lows: null }
}

/** 把规格与隐藏集算成各可见系列的派生值：先按标记种类取值，再处理堆叠，最后补上每个位置的下沿、上沿与「数据行 → 键位置」对照，规格里的数据问题一并记下。 */
export function deriveCartesian(spec: CartesianSpec, hiddenSeries: readonly string[]): CartesianDerived {
  const hidden = new Set(hiddenSeries)
  const issues: ChartSpecIssue[] = []
  const n = spec.keys.length
  const base = spec.series.filter(s => !hidden.has(s.id)).map((s) => {
    // 散点不按键对齐，每行各成一点
    if (s.mark === 'scatter')
      return scatterPoints(spec, s)
    const values = filled<number | null>(n, null)
    const rows = filled(n, -1)
    const ends = s.binEnd == null ? null : filled<number | null>(n, null)
    const lows = s.yLow == null ? null : filled<number | null>(n, null)
    spec.rows.forEach((row, index) => {
      const id = cartesianKeyId(row[s.x])
      const at = id == null ? undefined : spec.keyIndex.get(id)
      // 同一个键出现在多行时取第一行：一个标记对应一行数据
      if (at === undefined || rows[at] !== -1)
        return
      rows[at] = index
      values[at] = numberOf(row[s.y])
      // 区间系列：下端写进 lows
      if (lows) {
        // 区间：下端不能高过上端；缺了一端这个键上没有区间
        const low = numberOf(row[s.yLow!])
        const high = values[at]
        // 区间的下端高过上端：报数据问题（值仍保留）
        if (low != null && high != null && low > high)
          issues.push({ code: DIAGNOSTIC_CODES.chartInvalidRange, message: '区间的下端不能高于上端', detail: { series: s.id, row: index, low, high } })
        // 缺了一端：这个键上没有区间
        if (low == null || high == null)
          values[at] = null
        else
          lows[at] = low
      }
      if (ends) {
        // 分箱的止点必须在起点之后：区间倒过来或缺了止点，这一箱画不出宽度
        const start = timeValue(row[s.x])
        const end = timeValue(row[s.binEnd!])
        // 止点缺失、不是数、或不在起点之后：报数据问题，这一箱没有终点
        if (end == null || start == null || end <= start)
          issues.push({ code: DIAGNOSTIC_CODES.chartInvalidRange, message: '分箱区间的止点必须是数，且在起点之后', detail: { series: s.id, row: index, start: row[s.x], end: row[s.binEnd!] } })
        else
          ends[at] = end
      }
    })
    // K 线与箱线有各自的取值方式
    if (s.ohlc)
      return candlestickValues(spec, s, rows, issues)
    if (s.box)
      return boxplotValues(spec, s, issues)
    // 不是瀑布：按键对齐的取值直接交出
    if (!s.waterfall)
      return { spec: s, values, rows, keyAt: null, pointIds: null, sizes: null, colors: null, steps: null, ends, ohlc: null, boxes: null, lows }
    // 瀑布：小计行的 y 被忽略，数值取算出来的累计值；缺失的一步不画、不改累计
    const total = s.waterfall.total
    const steps = waterfall(values, rows.map(r => total != null && r >= 0 && Boolean(spec.rows[r]![total])))
    return { spec: s, values: steps.map(step => step?.value ?? null), rows, keyAt: null, pointIds: null, sizes: null, colors: null, steps, ends: null, ohlc: null, boxes: null, lows: null }
  })

  const stacked = new Map<string, { low: (number | null)[], high: (number | null)[], outermost: boolean[] }>()
  const groups = new Map<string, typeof base>()
  // 同一标记种类、同一堆叠名的系列归成一组
  for (const entry of base) {
    // 没写堆叠的系列不进组
    if (entry.spec.stack == null)
      continue
    const group = `${entry.spec.mark}:${entry.spec.stack}`
    groups.set(group, [...(groups.get(group) ?? []), entry])
  }
  // 逐组算堆叠：每个系列在每个键上得到下沿与上沿
  for (const members of groups.values()) {
    const offset = members[0]!.spec.stackOffset
    // 堆叠计算可能因规格不合法抛出已知错误
    try {
      const result = stack(Array.from({ length: n }, (_, j) => j), {
        keys: members.map(m => m.spec.id),
        value: (j, key) => members.find(m => m.spec.id === key)?.values[j] ?? null,
        offset,
        // 流图的层按峰值出现的先后由内向外排：早出峰的在中间，整体摆动最小
        order: offset === 'wiggle' ? 'insideOut' : 'none',
      })
      // 记下每个系列的下沿、上沿与是否最外层；没有定义的位置记 null
      for (const s of result) {
        stacked.set(s.key, {
          low: s.segments.map(seg => (seg.defined ? seg.y0 : null)),
          high: s.segments.map(seg => (seg.defined ? seg.y1 : null)),
          outermost: s.segments.map(seg => seg.outermost),
        })
      }
    }
    catch (error) {
      // 不是图表自己报的数据问题：属于缺陷，原样抛出
      if (!isVizError(error))
        throw error
      // 重复的系列 id 在归一那一段已经报过；这里只剩百分比堆叠的负值
      if (error.code === 'XH_VIZ_NEGATIVE_SHARE')
        issues.push({ code: DIAGNOSTIC_CODES.chartNegativeShare, message: error.message, detail: { ...error.detail } })
    }
  }

  const visible = base.map((entry): CartesianSeriesValues => {
    const s = stacked.get(entry.spec.id)
    // 堆叠过的系列：用堆叠结果的下沿与上沿
    if (s)
      return { ...entry, ...s }
    // 散点：下沿与上沿都是它自己的值
    if (entry.keyAt)
      return { ...entry, low: entry.values, high: entry.values, outermost: entry.values.map(() => true) }
    // 区间从下端画到上端
    if (entry.lows)
      return { ...entry, low: entry.lows, high: entry.values, outermost: entry.values.map(() => true) }
    // 箱线的两端是须线与离群点的最远处：定义域要盖住它们
    if (entry.boxes) {
      const reach = (b: CartesianBox | null, side: 'low' | 'high'): number | null => (b == null
        ? null
        : side === 'low' ? Math.min(b.min, ...b.outliers) : Math.max(b.max, ...b.outliers))
      return { ...entry, low: entry.boxes.map(b => reach(b, 'low')), high: entry.boxes.map(b => reach(b, 'high')), outermost: entry.values.map(() => true) }
    }
    // K 线的两端是最低价与最高价：定义域要盖住整根影线
    if (entry.ohlc)
      return { ...entry, low: entry.ohlc.map(o => o?.low ?? null), high: entry.ohlc.map(o => o?.high ?? null), outermost: entry.values.map(() => true) }
    // 瀑布的柱从这一步的起点画到终点：两端都浮在空中，离起点远的一端做圆角
    if (entry.steps)
      return { ...entry, low: entry.steps.map(step => step?.base ?? null), high: entry.steps.map(step => step?.end ?? null), outermost: entry.values.map(() => true) }
    return {
      ...entry,
      low: entry.values.map(v => (v == null ? null : 0)),
      high: entry.values,
      outermost: entry.values.map(() => true),
    }
  })
  const keyOfRow = new Map<string, Map<number, number>>()
  // 记下每个系列「数据行号 → 键位置」，只收有值的位置
  for (const s of visible) {
    const own = new Map<number, number>()
    s.rows.forEach((row, j) => {
      // 有对应键且这一位置有值才记
      if (row >= 0 && s.values[j] != null)
        own.set(row, j)
    })
    keyOfRow.set(s.spec.id, own)
  }
  return { spec, visible, issues, keyOfRow }
}
