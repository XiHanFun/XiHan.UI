/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 对齐吸附与参考线：把移动中的矩形的左 / 中 / 右（上 / 中 / 下）三条线与目标矩形的同类线比对，
// 在阈值内取最近的一条吸过去，再给出吸附后重合的参考线；没有可吸的目标时可退到网格。
// 带旋转角的矩形（移动的与目标都是）按旋转后的包围盒比对。

import type { Point, Rect } from './geometry'
import { rotatedBounds } from './geometry'

/** 参考线：axis 为 x 时是 x = position 的竖线，从 y = from 画到 y = to；为 y 时是横线。 */
export interface SnapGuide {
  readonly axis: 'x' | 'y'
  readonly position: number
  readonly from: number
  readonly to: number
}

export interface SnapOptions {
  /** 参与比对的目标矩形（通常是没被选中的其它元素）。 */
  readonly targets: readonly Rect[]
  /** 吸附距离，与矩形同一坐标系；屏幕上的固定像素要先除以缩放倍数。 */
  readonly threshold: number
  /** 是否在横向吸附，缺省 true。 */
  readonly x?: boolean
  /** 是否在纵向吸附，缺省 true。 */
  readonly y?: boolean
  /** 网格间距：某一向没有吸到目标时，把矩形（旋转后的包围盒）左上角落到最近的网格线上；缺省不用网格。 */
  readonly grid?: number
  /** 贯穿画布的吸附线（如从标尺拖出的参考线）：x 为竖线的横坐标，y 为横线的纵坐标；与目标矩形的线一同比对。 */
  readonly lines?: SnapLines
}

/** 贯穿画布的吸附线。 */
export interface SnapLines {
  readonly x?: readonly number[]
  readonly y?: readonly number[]
}

export interface SnapResult {
  /** 矩形应再平移的量。 */
  readonly dx: number
  readonly dy: number
  /** 吸附后与目标重合的参考线，同一位置的合并成一条。 */
  readonly guides: readonly SnapGuide[]
}

const EPSILON = 1e-6

/** 一条轴上的三条对齐线：起点、中点、终点。 */
function lines(start: number, length: number): readonly number[] {
  return [start, start + length / 2, start + length]
}

/** 求移动中的矩形该吸附的位移与参考线。 */
export function snapRect(moving: Rect, options: SnapOptions): SnapResult {
  const { threshold, grid } = options
  const rect = rotatedBounds(moving)
  const targets = options.targets.map(rotatedBounds)
  // 参数检查：阈值必须非负有限，网格必须为正有限，固定参考线必须是有限数
  if (!(threshold >= 0) || !Number.isFinite(threshold))
    throw new RangeError(`[designer-kit] snap threshold must be a non-negative finite number, got ${threshold}`)
  if (grid !== undefined && !(grid > 0 && Number.isFinite(grid)))
    throw new RangeError(`[designer-kit] snap grid must be a positive finite number, got ${grid}`)
  const fixed = { x: options.lines?.x ?? [], y: options.lines?.y ?? [] }
  // 逐条检查固定参考线的位置
  for (const position of [...fixed.x, ...fixed.y]) {
    if (!Number.isFinite(position))
      throw new RangeError(`[designer-kit] snap line must be a finite number, got ${position}`)
  }

  // 求某条轴上的吸附位移：自己的三条线与每个目标的三条线、固定参考线两两比较，取阈值内最近的；没吸到线就退回网格，再没有就不动
  const solve = (axis: 'x' | 'y'): number => {
    const own = axis === 'x' ? lines(rect.x, rect.width) : lines(rect.y, rect.height)
    let best: number | undefined
    // 候选：距离不超过阈值，且比当前最优近出 EPSILON 以上才替换，近似相同时保留先发现的
    const consider = (line: number, mine: number): void => {
      const delta = line - mine
      // 在阈值内，且明显比当前最优更近才采纳
      if (Math.abs(delta) <= threshold && (best === undefined || Math.abs(delta) < Math.abs(best) - EPSILON))
        best = delta
    }
    // 与其它矩形的线比较
    for (const target of targets) {
      const theirs = axis === 'x' ? lines(target.x, target.width) : lines(target.y, target.height)
      // 自己的每条线与对方的每条线两两比较
      for (const mine of own) {
        for (const line of theirs)
          consider(line, mine)
      }
    }
    // 与固定参考线比较
    for (const mine of own) {
      // 自己的每条线与每条固定参考线比较
      for (const line of fixed[axis])
        consider(line, mine)
    }
    // 吸到了线：位移就是它
    if (best !== undefined)
      return best
    // 没吸到线但给了网格：把起点对到最近的网格线
    if (grid !== undefined) {
      const start = axis === 'x' ? rect.x : rect.y
      return Math.round(start / grid) * grid - start
    }
    return 0
  }

  // 某条轴被关闭（x 或 y 为 false）时，这条轴不动、也不画参考线
  const dx = options.x === false ? 0 : solve('x')
  const dy = options.y === false ? 0 : solve('y')
  const moved: Rect = { x: rect.x + dx, y: rect.y + dy, width: rect.width, height: rect.height }
  const guides: SnapGuide[] = []
  // 只为没关闭的轴生成参考线
  if (options.x !== false)
    guides.push(...guidesOn('x', moved, targets, fixed.x))
  if (options.y !== false)
    guides.push(...guidesOn('y', moved, targets, fixed.y))
  return { dx, dy, guides }
}

/** 吸附之后在一条轴上与谁对齐就画谁的参考线：同一位置合并成一条，延伸范围覆盖所有相关矩形。 */
function guidesOn(axis: 'x' | 'y', moved: Rect, targets: readonly Rect[], fixedLines: readonly number[]): SnapGuide[] {
  const own = axis === 'x' ? lines(moved.x, moved.width) : lines(moved.y, moved.height)
  const span = (rect: Rect): [number, number] => (axis === 'x' ? [rect.y, rect.y + rect.height] : [rect.x, rect.x + rect.width])
  const found = new Map<number, { position: number, from: number, to: number }>()
  // 按位置合并（四舍五入到 EPSILON 精度），范围取并集
  const add = (position: number, from: number, to: number): void => {
    const key = Math.round(position / EPSILON)
    const current = found.get(key)
    found.set(key, {
      position,
      from: Math.min(from, current?.from ?? Infinity),
      to: Math.max(to, current?.to ?? -Infinity),
    })
  }
  const [a0, a1] = span(moved)
  // 与每个目标矩形比较
  for (const target of targets) {
    const theirs = axis === 'x' ? lines(target.x, target.width) : lines(target.y, target.height)
    // 移动矩形自己的每条线
    for (const mine of own) {
      // 目标的三条线里没有一条与这条线重合：不画
      if (!theirs.some(line => Math.abs(line - mine) <= EPSILON))
        continue
      const [b0, b1] = span(target)
      add(mine, Math.min(a0, b0), Math.max(a1, b1))
    }
  }
  // 固定参考线：重合就画，范围只取移动矩形自己的跨度
  for (const mine of own) {
    if (fixedLines.some(line => Math.abs(line - mine) <= EPSILON))
      add(mine, a0, a1)
  }
  return [...found.values()]
    .sort((a, b) => a.position - b.position)
    .map(guide => ({ axis, ...guide }))
}

/** 把数值落到最近的网格线上。 */
export function snapToGrid(value: number, grid: number): number {
  // 网格必须是正的有限数
  if (!(grid > 0 && Number.isFinite(grid)))
    throw new RangeError(`[designer-kit] snap grid must be a positive finite number, got ${grid}`)
  return Math.round(value / grid) * grid
}

/** 把点落到最近的网格交点上。 */
export function snapPointToGrid(point: Point, grid: number): Point {
  return { x: snapToGrid(point.x, grid), y: snapToGrid(point.y, grid) }
}
