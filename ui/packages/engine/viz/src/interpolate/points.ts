/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 按数据键对齐的点序列插值：折线与面积的过渡插值点，再重新生成路径，而不是插值路径字符串。

import type { Interpolator } from './value'
import { VizError } from '../errors'

export interface KeyedPoint {
  readonly key: string
  readonly x: number
  readonly y: number
  /** 纵向面积的基线；缺省时视作与 y 重合。 */
  readonly y0?: number
  /** 横向面积的基线；缺省时视作与 x 重合。 */
  readonly x0?: number
  /** false 表示该键的值缺失，折线在此断开；缺省 true。 */
  readonly defined?: boolean
}

interface Track {
  readonly key: string
  readonly start: KeyedPoint | null
  readonly end: KeyedPoint | null
}

/** 按键建索引；同一序列里键重复时报错，side 标明是起点序列还是终点序列。 */
function indexByKey(points: readonly KeyedPoint[], side: 'from' | 'to'): Map<string, KeyedPoint> {
  const index = new Map<string, KeyedPoint>()
  points.forEach((point, i) => {
    // 键重复
    if (index.has(point.key))
      throw new VizError('XH_VIZ_DUPLICATE_KEY', '点序列里有重复的键', { side, key: point.key, index: i })
    index.set(point.key, point)
  })
  return index
}

/**
 * 两个点序列之间的插值。两边都有的键从旧位置移到新位置；
 * 新增的键从相邻旧点的位置出现，删除的键并入相邻新点后消失（t = 1 时与邻点重合，由调用方移除）。
 * 输出顺序：新序列的顺序，删除的键插在它原来的前驱之后。
 */
export function interpolatePoints(from: readonly KeyedPoint[], to: readonly KeyedPoint[]): Interpolator<KeyedPoint[]> {
  const fromIndex = indexByKey(from, 'from')
  const toIndex = indexByKey(to, 'to')

  const tracks: Track[] = []
  const placed = new Set<string>()
  let i = 0
  let j = 0
  // 把新旧两个序列合并成一串轨迹：次序按新序列，被删的键插在它原来的前驱之后
  while (i < from.length || j < to.length) {
    // 跳过旧序列里已经安置过的键
    while (i < from.length && placed.has((from[i] as KeyedPoint).key))
      i++
    const old = from[i]
    // 旧点在新序列里没有了（被删除）：安排一条只有起点的轨迹，终点由邻点代替
    if (old && !toIndex.has(old.key)) {
      tracks.push({ key: old.key, start: old, end: null })
      placed.add(old.key)
      i++
      continue
    }
    const next = to[j]
    // 轮到新序列的点：旧序列里有的就是移动，没有的就是新增（起点由邻点代替）
    if (next) {
      tracks.push({ key: next.key, start: fromIndex.get(next.key) ?? null, end: next })
      placed.add(next.key)
      j++
      continue
    }
    i++
  }

  /** 离第 k 条轨迹最近、且在 side 这一侧有位置的邻居：先找前驱，没有再找后继。 */
  const neighbour = (k: number, side: 'start' | 'end'): KeyedPoint | null => {
    // 先往前找最近的、这一侧有位置的轨迹
    for (let n = k - 1; n >= 0; n--) {
      const point = (tracks[n] as Track)[side]
      // 找到了
      if (point)
        return point
    }
    // 前面没有，再往后找
    for (let n = k + 1; n < tracks.length; n++) {
      const point = (tracks[n] as Track)[side]
      // 找到了
      if (point)
        return point
    }
    return null
  }

  const resolved = tracks.map((track, k) => {
    const own = (track.end ?? track.start) as KeyedPoint
    const start = track.start ?? neighbour(k, 'start') ?? own
    const end = track.end ?? neighbour(k, 'end') ?? own
    const hasBaseline = start.y0 !== undefined || end.y0 !== undefined
    const hasSideBaseline = start.x0 !== undefined || end.x0 !== undefined
    return {
      key: track.key,
      start,
      end,
      hasBaseline,
      hasSideBaseline,
      defined: track.start && track.end
        ? track.start.defined !== false && track.end.defined !== false
        : own.defined !== false,
    }
  })

  return t => resolved.map(({ key, start, end, hasBaseline, hasSideBaseline, defined }) => {
    const point: { key: string, x: number, y: number, y0?: number, x0?: number, defined: boolean } = {
      key,
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t,
      defined,
    }
    // 有基线（面积的下沿）：起止各自缺省取自己的 y，再插值
    if (hasBaseline) {
      const b0 = start.y0 ?? start.y
      const b1 = end.y0 ?? end.y
      point.y0 = b0 + (b1 - b0) * t
    }
    // 有侧向基线（横向区间的另一端）：同理按 x
    if (hasSideBaseline) {
      const b0 = start.x0 ?? start.x
      const b1 = end.x0 ?? end.x
      point.x0 = b0 + (b1 - b0) * t
    }
    return point
  })
}
