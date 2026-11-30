/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 场景段（标记、标签、注释与场景拼装）之间共用的类型。单放一处，各段只引类型、互不回引。

import type { Rect, TextMark } from '@xihan-ui/viz'
import type { ChartLabelBox } from '../shared/chart'
import type { CartesianAnnotation } from './cartesian-chart.types'

/** 场景里一个数据标记的归属：连接层按它写部件属性、可及名与键盘遍历。 */
export interface CartesianMarkInfo {
  readonly seriesId: string
  /** 在系列里的位置（见 CartesianSeriesValues）；系列分组与整条折线为 −1。 */
  readonly position: number
}

/** 注释标记的归属：连接层据此写 data-kind、系列的色槽与淡出。 */
export interface CartesianAnnotationInfo {
  readonly kind: CartesianAnnotation['kind']
  readonly seriesId: string | null
  /** 趋势线的算法：最小二乘直线是推算（虚线），移动平均是数据的平滑（实线）。 */
  readonly method?: 'linear' | 'moving-average'
}

/** 标签写的数，以及把数写成标签文字的写法。 */
export interface CartesianLabelValue {
  readonly value: number
  readonly format: (value: number) => string
}

/** 一根柱在绘图区里的矩形，以及写标签要知道的事：远端朝上（右）还是朝下（左）、是不是堆叠中的一段。 */
export interface BarBox extends Rect {
  /** 远端朝上（竖向）或朝右（横向）。 */
  readonly positive: boolean
  readonly stacked: boolean
  readonly row: number
}

type LabelAnchor = 'start' | 'middle' | 'end'
type LabelBaseline = 'top' | 'middle' | 'bottom'
export type LabelAt = readonly [number, number, LabelAnchor, LabelBaseline]

export interface LabelCandidate {
  readonly mark: TextMark
  readonly box: ChartLabelBox
  readonly priority: number
  readonly placement: 'inside' | 'end'
  readonly label: CartesianLabelValue
}
