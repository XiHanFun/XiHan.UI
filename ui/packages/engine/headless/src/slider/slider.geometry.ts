/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation } from '@xihan-ui/core'
import { clamp, snapDecimals } from '../shared/number'

/**
 * 值 ↔ 轨道坐标的换算，纯函数：矩形由调用方在事件发生那一刻量好传入，不碰 DOM。
 * 竖直轨道屏幕坐标向下增大而值向上增大，RTL 水平轨道同样反向，统一由 isInverted 判定。
 */

export interface TrackRect {
  x: number
  y: number
  width: number
  height: number
}

export interface AxisOptions {
  orientation?: Orientation
  dir?: Direction
  /** 反向：min 落在轨道末端。 */
  inverted?: boolean
}

/**
 * 屏幕坐标增大 = 值减小？竖直轨道恒是（自上而下），水平轨道只在 RTL 下是；反向时整个对调。
 */
function isInverted(o: AxisOptions): boolean {
  return (o.orientation === 'vertical' || o.dir === 'rtl') !== !!o.inverted
}

/** 值的位置（0-1）换成它在轨道上的显示位置：反向时从末端量起。 */
export function displayPercent(percent: number, inverted?: boolean): number {
  return inverted ? 1 - percent : percent
}

/**
 * 整段平移：整组值一起挪 delta，挪到区间尽头就停，宽度不变。
 * delta 已是 step 的整数倍、原值都在网格上，平移后仍在网格上；只收浮点尾巴。
 */
export function shiftThumbValues(values: readonly number[], delta: number, o: { min: number, max: number, step: number }): number[] {
  // 没有值可挪
  if (values.length === 0)
    return []
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const d = clamp(delta, o.min - lo, o.max - hi)
  return values.map(v => snapDecimals(v + d, o.step, v))
}

/** 值在区间里的位置，0-1。min === max 时退化为 0，不产生 NaN。 */
export function valueToPercent(value: number, min: number, max: number): number {
  // 区间退化成一点：位置记为 0
  if (max === min)
    return 0
  return clamp((value - min) / (max - min), 0, 1)
}

/** 百分比换回值，并对齐到 step 网格。 */
export function percentToValue(percent: number, min: number, max: number, step: number): number {
  const raw = min + clamp(percent, 0, 1) * (max - min)
  return snapToStep(raw, min, max, step)
}

/**
 * 对齐到以 min 为原点的 step 网格。
 * 以 min 而不是 0 为原点：min=5 step=10 时刻度该是 5/15/25，不是 0/10/20。
 */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  // 步长无效：只夹进区间，不做吸附
  if (step <= 0)
    return clamp(value, min, max)
  const steps = Math.round((value - min) / step)
  return clamp(snapDecimals(min + steps * step, step, min), min, max)
}

/** 指针坐标 → 值。矩形由调用方现量，这里只算。 */
export function pointToValue(
  point: { clientX: number, clientY: number },
  rect: TrackRect,
  o: AxisOptions & { min: number, max: number, step: number },
): number {
  const vertical = o.orientation === 'vertical'
  const size = vertical ? rect.height : rect.width
  // 轨道被压成 0 宽/高时不猜，原样返回下界；除以 0 会得到 NaN 并写进 aria-valuenow
  if (size <= 0)
    return o.min
  const offset = vertical ? point.clientY - rect.y : point.clientX - rect.x
  const raw = offset / size
  const percent = isInverted(o) ? 1 - raw : raw
  return percentToValue(percent, o.min, o.max, o.step)
}

/**
 * 多个滑块时，第 index 个能走到的范围：不许越过左右邻居。
 * minStepsBetweenThumbs 给的是"最少隔几格"，换算成值再让位。
 */
export function thumbBounds(
  values: readonly number[],
  index: number,
  o: { min: number, max: number, step: number, minStepsBetweenThumbs?: number },
): { min: number, max: number } {
  const gap = (o.minStepsBetweenThumbs ?? 0) * o.step
  const lower = index > 0 ? values[index - 1]! + gap : o.min
  const upper = index < values.length - 1 ? values[index + 1]! - gap : o.max
  // 邻居挤在一起时上下界可能反过来；此时这个滑块只剩一个落点，别返回一个空区间
  return upper < lower ? { min: lower, max: lower } : { min: lower, max: upper }
}

/** 刻度值收口：夹进区间、升序去重。 */
export function normalizeMarkValues(marks: ReadonlyArray<{ value: number }>, min: number, max: number): number[] {
  return [...new Set(marks.map(mark => mark.value).filter(v => v >= min && v <= max))].sort((a, b) => a - b)
}

/** 吸到最近刻度；刻度表为空原样返回，并列取先遇到的那档。 */
export function snapToMarkValues(value: number, markValues: readonly number[]): number {
  let best = value
  let bestDist = Number.POSITIVE_INFINITY
  // 找离 value 最近的刻度
  for (const v of markValues) {
    const dist = Math.abs(v - value)
    // 更近才换；并列取先遇到的
    if (dist < bestDist) {
      bestDist = dist
      best = v
    }
  }
  return markValues.length > 0 ? best : value
}

/** 沿方向取下一档刻度；已在尽头原地不动。 */
export function stepMarkValue(current: number, direction: 1 | -1, markValues: readonly number[]): number {
  // 没有刻度：原地不动
  if (markValues.length === 0)
    return current
  // 向 max 走：取第一个比当前值大的刻度
  if (direction === 1) {
    // 刻度表按升序，从前往后找
    for (const v of markValues) {
      // 找到：就是下一档
      if (v > current)
        return v
    }
    return current
  }
  // 向 min 走：从后往前取第一个比当前值小的刻度
  for (let i = markValues.length - 1; i >= 0; i--) {
    // 找到：就是上一档
    if (markValues[i]! < current)
      return markValues[i]!
  }
  return current
}

/** 把第 index 个滑块挪到 next，夹在邻居之间；返回新的整组值（原数组不动）。 */
export function setThumbValue(
  values: readonly number[],
  index: number,
  next: number,
  o: { min: number, max: number, step: number, minStepsBetweenThumbs?: number, markValues?: readonly number[] },
): number[] {
  const bounds = thumbBounds(values, index, o)
  // 先吸 step 网格，再吸刻度（只认刻度落点的形态），最后让位给邻居
  const stepped = snapToStep(next, o.min, o.max, o.step)
  const marked = o.markValues?.length ? snapToMarkValues(stepped, o.markValues) : stepped
  const snapped = clamp(marked, bounds.min, bounds.max)
  const out = [...values]
  out[index] = snapped
  return out
}

/** 指针落点离哪个滑块最近；并列时取靠后的那个，好让用户能把重叠的两个拉开。 */
export function closestThumb(values: readonly number[], target: number): number {
  let best = 0
  let bestDist = Number.POSITIVE_INFINITY
  // 找离目标最近的拇指，并列时靠后的胜出
  for (let i = 0; i < values.length; i++) {
    const dist = Math.abs(values[i]! - target)
    // 距离不大于已知最近的就换：并列时让后一个拇指赢
    if (dist <= bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

/** 已选区间在轨道上的起止百分比。单滑块时从 origin（默认 min）画到当前值。 */
export function rangeExtent(
  values: readonly number[],
  o: { min: number, max: number },
): { start: number, end: number } {
  // 没有值：区间为空
  if (values.length === 0)
    return { start: 0, end: 0 }
  // 单拇指：从起点画到当前值
  if (values.length === 1)
    return { start: 0, end: valueToPercent(values[0]!, o.min, o.max) }
  const sorted = [...values].sort((a, b) => a - b)
  return {
    start: valueToPercent(sorted[0]!, o.min, o.max),
    end: valueToPercent(sorted[sorted.length - 1]!, o.min, o.max),
  }
}
