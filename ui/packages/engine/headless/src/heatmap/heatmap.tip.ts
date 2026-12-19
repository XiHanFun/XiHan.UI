/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 热力图详情条的几何：不引浮层引擎，位置由适配器在事件那一刻量出来回写。

/** 一个矩形，只取定位要用的四个数。 */
export interface HeatmapBox {
  left: number
  top: number
  width: number
  height: number
}

/** 详情条落点，相对承载它的那个盒子的内边距盒，按逻辑方向给。 */
export interface HeatmapTipRect {
  inlineStart: number
  blockStart: number
  inlineSize: number
  blockSize: number
  /**
   * 条从格子的哪一缘长出去，取两侧空间大的那一边。
   * 给 'end' 时条从格子的末缘往回长，不再越过滚动容器的末缘。
   */
  inlineAnchor: 'start' | 'end'
}

/**
 * 由承载盒与目标格的盒子算出详情条该落在哪。
 *
 * 起始缘按逻辑方向算：rtl 下从右缘往左量，样式侧因此只写一条 inset-inline-start 就两向通用。
 * 承载盒会横向滚动，绝对定位的偏移相对未滚动的内容算，两向都要把滚动量加回去
 * （rtl 下 scrollLeft 往内容末尾方向走是负值，符号因此相反）。
 *
 * @param host 承载盒的内边距盒
 * @param cell 目标格的盒子
 * @param scrollInline 承载盒的 scrollLeft
 * @param scrollBlock 承载盒的 scrollTop
 * @param rtl 文字方向是否从右往左
 */
export function resolveHeatmapTip(
  host: HeatmapBox,
  cell: HeatmapBox,
  scrollInline: number,
  scrollBlock: number,
  rtl: boolean,
): HeatmapTipRect {
  // 格子此刻在可视区里的起始缘（还没把滚动量加回去的那一半），条往哪一缘长按它定
  const visibleStart = rtl
    ? (host.left + host.width) - (cell.left + cell.width)
    : cell.left - host.left
  // 条比一格宽得多，伸出滚动容器就会被裁掉，还会把横向滚动条撑长。
  // 条的宽这里量不到（渲染前拿不到、收起时是 display:none），改按两侧的空间判：
  // 从格子末缘往回长有 visibleStart + 格宽 那么多地方，从起始缘往后长有 host.width - visibleStart，
  // 挑大的那一侧，条能摆得下的情形一概摆得下。
  // 条比大的那一侧还宽时（容器很窄配很长的文案）仍会裁掉一截，两侧都摆不下是没有解的
  const before = visibleStart + cell.width
  const after = host.width - visibleStart
  return {
    inlineStart: rtl ? visibleStart - scrollInline : visibleStart + scrollInline,
    blockStart: (cell.top - host.top) + scrollBlock,
    inlineSize: cell.width,
    blockSize: cell.height,
    inlineAnchor: before > after ? 'end' : 'start',
  }
}

/** 两次量测是否一样：不给它，每次量测都是新对象，版本号会一直空转自增。 */
export function sameHeatmapTip(a: HeatmapTipRect | null, b: HeatmapTipRect | null | undefined): boolean {
  // 任一边为空：只有两边都空才算一样
  if (a == null || b == null)
    return a === b
  return a.inlineStart === b.inlineStart && a.blockStart === b.blockStart
    && a.inlineSize === b.inlineSize && a.blockSize === b.blockSize
    && a.inlineAnchor === b.inlineAnchor
}

/**
 * 详情条摆在格子的上边还是下边：格子落在网格的下半时摆上边，否则摆下边。
 * 按行序算而不按像素算，两个适配器与无布局环境给出的结论一致。
 */
export function heatmapTipPlacement(rowIndex: number, rowCount: number): 'block-start' | 'block-end' {
  // 没有行可比：摆下边
  if (rowCount <= 0)
    return 'block-end'
  return rowIndex >= Math.ceil(rowCount / 2) ? 'block-start' : 'block-end'
}
