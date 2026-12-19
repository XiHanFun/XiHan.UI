/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 热力图的阈值与色阶：分档的下界、数值落在第几档与哪一侧、色阶上的位置与对照条。

import type { LevelScale } from '@xihan-ui/viz'
import type { HeatmapGridOptions, HeatmapScaleMode } from './heatmap.options'
import { scaleQuantize, scaleThreshold } from '@xihan-ui/viz'
import { parseHeatmapDate } from './heatmap.date'

/** 缺省档数：0 档表示当天没有数据，其余四档按最大值均分。 */
export const HEATMAP_LEVELS = 5

/** 发散色阶下一格落在中点的哪一侧；恰在中点上与顺序色阶里都是 null。 */
export type HeatmapPolarity = 'negative' | 'positive'

/** 一格的计数与档位，附带当时的档数与色阶上的位置。 */
export interface HeatmapCellStats {
  count: number
  level: number
  levels: number
  polarity: HeatmapPolarity | null
  percent: number
}

/** 档位标尺。 */
export interface HeatmapScale {
  levels: number
  /** 各档的下界；发散色阶里是离中点的距离。 */
  thresholds: number[]
  /** 区间内的最大计数（不小于 0）。 */
  max: number
  /** 区间内的最小计数（不大于 0）。 */
  min: number
  /** 区间内的计数总和。 */
  total: number
  mode: HeatmapScaleMode
  /** 发散色阶的中点；顺序色阶恒为 0。 */
  midpoint: number
  /** 色阶满档一端对应的量：顺序色阶是最大计数，发散色阶是离中点最远的距离。 */
  extent: number
  /** 按数值确切位置着色。 */
  continuous: boolean
  /** 分界是作者给的：发散色阶按它分档，不再按距离均分。 */
  declared: boolean
}

/** 对照条里的一格：第几档、落在哪一侧、色阶上的位置。 */
export interface HeatmapLegendEntry {
  level: number
  polarity: HeatmapPolarity | null
  percent: number
}

/**
 * 按最大值均分出各档的下界，升序，长度 levels-1：计数 ≥ thresholds[i] 即进第 i+1 档。
 * 有数据的那几档把 (0, 最大值] 等宽分开，分界取整；第一档从 1 起。
 * 逐档至少加 1，数据只有一两个不同取值时低档也不会被挤空。
 */
export function buildHeatmapThresholds(max: number, levels: number): number[] {
  const steps = Math.max(1, Math.floor(levels) - 1)
  const peak = Math.max(1, Math.floor(max))
  const edges = steps > 1 ? scaleQuantize({ domain: [0, peak], levels: steps }).thresholds() : []
  const out: number[] = []
  // 每档的下界至少比上一档大 1，低档不会被挤空
  for (const edge of [0, ...edges]) {
    const previous = out.at(-1) ?? 0
    out.push(Math.max(previous + 1, Math.ceil(edge)))
  }
  return out
}

/** 分界值整理成分档比例尺要的样子：有限、升序、互不相同。 */
export function normalizeHeatmapThresholds(thresholds: readonly number[]): number[] {
  return [...new Set(thresholds.filter(Number.isFinite))].sort((a, b) => a - b)
}

/** 同一组分界只建一次比例尺：一张网格几百格都查同一把尺。 */
const levelScales = new WeakMap<readonly number[], LevelScale>()

/** 按分界值取档位标尺；同一个分界数组只建一次（按数组引用缓存）。 */
function levelScaleOf(thresholds: readonly number[]): LevelScale {
  let scale = levelScales.get(thresholds)
  // 这组分界值还没建过标尺：建好存下
  if (!scale) {
    scale = scaleThreshold({ thresholds: normalizeHeatmapThresholds(thresholds) })
    levelScales.set(thresholds, scale)
  }
  return scale
}

/** 计数落在第几档：没有数据恒是第 0 档，thresholds 每越过一条就进一档。 */
export function heatmapLevelOf(count: number, thresholds: readonly number[]): number {
  // 没有数据（计数不大于 0）恒是第 0 档
  if (!(count > 0))
    return 0
  return levelScaleOf(thresholds).map(count) ?? 0
}

/** 档位在色阶上的位置，0-100；皮肤按它把主色兑进空格底色，档数随便改都不必再写选择器。 */
export function heatmapLevelPercent(level: number, levels: number): number {
  const top = Math.max(1, Math.floor(levels) - 1)
  const clamped = Math.min(Math.max(Math.floor(level), 0), top)
  return Math.round((clamped / top) * 100)
}

/**
 * 由一串数值定出档位标尺：给了 thresholds 就以它为准（档数随之定死），否则按最大值均分。
 * 三种形态共用这一处，只是喂进来的数值来路不同。
 */
export function heatmapScaleOfValues(
  options: Pick<HeatmapGridOptions, 'levels' | 'thresholds' | 'scale' | 'midpoint' | 'continuous'>,
  values: Iterable<number>,
): HeatmapScale {
  let max = 0
  let min = 0
  let total = 0
  const seen: number[] = []
  // 一遍扫出最大值、最小值与总和
  for (const value of values) {
    total += value
    seen.push(value)
    if (value > max)
      max = value
    if (value < min)
      min = value
  }
  // 出现负数即按中点分两侧：负数全落进第 0 档会把相关系数矩阵的一半画成「没有数据」
  const mode: HeatmapScaleMode = options.scale ?? (min < 0 ? 'diverging' : 'sequential')
  const midpoint = mode === 'diverging' && options.midpoint != null && Number.isFinite(options.midpoint) ? options.midpoint : 0
  const extent = mode === 'diverging'
    ? seen.reduce((far, value) => Math.max(far, Math.abs(value - midpoint)), 0)
    : max
  const continuous = !!options.continuous
  const declared = options.thresholds ? normalizeHeatmapThresholds(options.thresholds) : []
  // 作者写了分界值：以它为准，档数随之定死
  if (declared.length > 0)
    return { levels: declared.length + 1, thresholds: declared, max, min, total, mode, midpoint, extent, continuous, declared: true }
  // 档数非数字（属性写成 levels="abc" 就是 NaN）时退回缺省：
  // Math.max(2, NaN) 还是 NaN，一路漏下去会让标尺为空、内联样式写成 NaN%
  const declaredLevels = options.levels
  const requested = declaredLevels != null && Number.isFinite(declaredLevels) ? Math.floor(declaredLevels) : HEATMAP_LEVELS
  const levels = Math.max(2, requested)
  // 发散色阶的量是离中点的距离，常是小数（相关系数在 ±1 之间）：两侧各自把 (0, 最远距离] 等宽分档，不取整
  const thresholds = mode === 'diverging'
    ? Array.from({ length: levels - 1 }, (_, i) => (extent * i) / (levels - 1)).map((edge, i) => (i === 0 ? Number.MIN_VALUE : edge))
    : buildHeatmapThresholds(max, levels)
  return { levels, thresholds, max, min, total, mode, midpoint, extent, continuous, declared: false }
}

/** 0-100，留两位小数；满档一端为 0 时恒为 0。 */
function positionOf(amount: number, extent: number): number {
  // 满档一端或数值不大于 0：位置恒在起点
  if (!(extent > 0) || !(amount > 0))
    return 0
  return Math.round(Math.min(1, amount / extent) * 10000) / 100
}

/**
 * 一个数值落在色阶的哪里：第几档、哪一侧、色阶上的位置。三种形态、格子与对照条共用这一处。
 *
 * 顺序色阶：不大于 0 即第 0 档。发散色阶：按离中点的距离分档，恰在中点上是第 0 档（中点色），
 * 低于中点走负向一侧、高于中点走正向一侧。连续色阶不改档位，只让位置跟着数值走。
 */
export function heatmapPlaceOf(value: number, scale: HeatmapScale): { level: number, polarity: HeatmapPolarity | null, percent: number } {
  // 发散色阶：按离中点的距离分档，高于或低于中点决定走哪一侧
  if (scale.mode === 'diverging') {
    const offset = value - scale.midpoint
    const distance = Math.abs(offset)
    const level = heatmapLevelOf(distance, scale.thresholds)
    const polarity: HeatmapPolarity | null = offset < 0 ? 'negative' : offset > 0 ? 'positive' : null
    return {
      level,
      polarity,
      percent: scale.continuous ? positionOf(distance, scale.extent) : heatmapLevelPercent(level, scale.levels),
    }
  }
  const level = heatmapLevelOf(value, scale.thresholds)
  return {
    level,
    polarity: null,
    percent: scale.continuous ? positionOf(value, scale.extent) : heatmapLevelPercent(level, scale.levels),
  }
}

/**
 * 对照条上的一排：顺序色阶从第 0 档排到满档；发散色阶从负向满档经中点排到正向满档，
 * 两侧对称，中间那一格是中点色。
 */
export function heatmapLegendEntries(scale: HeatmapScale): HeatmapLegendEntry[] {
  const top = Math.max(1, scale.levels - 1)
  const at = (level: number): number => heatmapLevelPercent(level, scale.levels)
  // 发散色阶：负向满档 → 中点 → 正向满档，两侧对称
  if (scale.mode === 'diverging') {
    const out: HeatmapLegendEntry[] = []
    // 负向一侧从满档排到第 1 档
    for (let level = top; level >= 1; level--)
      out.push({ level, polarity: 'negative', percent: at(level) })
    out.push({ level: 0, polarity: null, percent: 0 })
    // 正向一侧从第 1 档排到满档
    for (let level = 1; level <= top; level++)
      out.push({ level, polarity: 'positive', percent: at(level) })
    return out
  }
  return Array.from({ length: top + 1 }, (_, level) => ({ level, polarity: null, percent: at(level) }))
}

/** 档位标尺：只把落在区间内的那些天喂给标尺，区间外的数据不该把标尺顶高。 */
export function heatmapScaleOf(options: HeatmapGridOptions, counts: Map<string, number>): HeatmapScale {
  const startTime = parseHeatmapDate(options.startDate)
  const endTime = parseHeatmapDate(options.endDate)
  const inRange: number[] = []
  // 只取日期合法、且落在区间内的天
  for (const [date, count] of counts) {
    const time = parseHeatmapDate(date)
    if (time == null)
      continue
    if (startTime != null && time < startTime)
      continue
    if (endTime != null && time > endTime)
      continue
    inRange.push(count)
  }
  return heatmapScaleOfValues(options, inRange)
}
