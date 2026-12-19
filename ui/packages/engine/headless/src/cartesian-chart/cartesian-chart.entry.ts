/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图的首次出现：入场从哪一帧起跑，逐个出现的标记在入场进程里的位置。

import type { LineMark, Mark, Scene } from '@xihan-ui/viz'
import { createScene } from '@xihan-ui/viz'

/**
 * 首次出现从哪一帧起跑：折线原样在场，由描线关键帧从头描到尾；数据点原样在场，等笔尖到了由样式淡入；
 * 面积在场但全透明，随描线一起淡入；柱不在场，从基线长出；坐标轴与标签不在场，淡入。
 */
export function cartesianEntryScene(target: Scene): Scene {
  const seed = (marks: readonly Mark[]): Mark[] => marks.flatMap((mark): Mark[] => {
    // 分组：递归处理，保留分组结构
    if (mark.kind === 'group')
      return [{ ...mark, children: seed(mark.children) }]
    // 折线与折线上的点：原样在场
    if (mark.kind === 'line' || mark.part === 'dot')
      return [mark]
    // 面积：在场但全透明，随描线一起淡入；其余（柱等）不在场
    if (mark.kind === 'area')
      return [{ ...mark, opacity: 0 }]
    return []
  })
  // 标签原样在场，等柱长到或笔尖扫到由样式淡入
  return createScene({ version: 0, layers: { data: seed(target.layers.data), front: target.layers.front }, bounds: target.bounds })
}

/** 柱的标签在柱长到八成多时出现；合计、线尾标签与注释等全部长完、描完再出现。 */
const BAR_LABEL_AT = 0.85
const TOTAL_LABEL_AT = 0.95
const END_LABEL_AT = 1

/**
 * 首次出现时逐个出现的标记在入场进程里的位置（0–1）：
 * 数据点与折线上的标签按从起点量起的折线长度占全长的比例，笔尖扫到时出现（平滑曲线按折线段近似）；
 * 柱的标签等柱快长完，合计与线尾标签最后出现。
 */
export function cartesianRevealAt(target: Scene): ReadonlyMap<string, number> {
  const at = new Map<string, number>()
  // 系列 id → 折线上每个点（按点的 key）的位置
  const along = new Map<string, Map<string, number>>()
  // 逐个系列分组，找出里面的折线
  for (const group of target.layers.data) {
    // 不是系列分组：跳过
    if (group.kind !== 'group')
      continue
    const line = group.children.find((m): m is LineMark => m.kind === 'line')
    // 这个系列没有折线（柱、散点等）：跳过
    if (!line)
      continue
    const id = group.key.slice('series:'.length)
    const lengths = new Map<string, number>()
    let total = 0
    let last: { x: number, y: number } | null = null
    // 沿折线累计长度，记下每个点从起点量起的长度
    for (const p of line.points) {
      // 断点（该处无定义）：笔断开，之后重新起笔
      if (p.defined === false) {
        last = null
        continue
      }
      // 与上一个点相连才累加线段长度
      if (last)
        total += Math.hypot(p.x - last.x, p.y - last.y)
      lengths.set(p.key, total)
      last = p
    }
    const fractions = new Map([...lengths].map(([key, length]) => [key, total > 0 ? length / total : 0]))
    along.set(id, fractions)
    const prefix = `${id}:m:`
    // 折线上的数据点：笔尖扫到它所占的比例时出现
    for (const mark of group.children) {
      // 只处理本系列的圆点
      if (mark.part === 'dot' && mark.key.startsWith(prefix)) {
        const fraction = fractions.get(mark.key.slice(prefix.length))
        // 找得到对应的折线点才记
        if (fraction != null)
          at.set(mark.key, fraction)
      }
    }
  }
  // 前景层的标签与注释：按种类定出现时机
  for (const mark of target.layers.front) {
    // 合计标签最后出现；线尾标签、引导线与注释随笔尖扫完出现；数据标签跟着自己的折线点，否则跟着柱
    if (mark.part === 'total-label') {
      at.set(mark.key, TOTAL_LABEL_AT)
    }
    else if (mark.part === 'end-label' || mark.part === 'leader-line' || mark.part === 'annotation' || mark.part === 'annotation-label') {
      at.set(mark.key, END_LABEL_AT)
    }
    else if (mark.part === 'data-label') {
      const id = mark.datum?.seriesId
      const fraction = id == null ? undefined : along.get(id)?.get(mark.key.slice(`label:${id}:`.length))
      at.set(mark.key, fraction ?? BAR_LABEL_AT)
    }
  }
  return at
}
