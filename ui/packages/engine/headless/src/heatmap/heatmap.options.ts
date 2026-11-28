/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 热力图网格的入参：三种形态共用的选项、两种数据写法与数值写法。

import type { NumberFormatSpec } from '@xihan-ui/viz'
import { createNumberFormat } from '@xihan-ui/viz'
import { HEATMAP_LOCALE } from './heatmap.date'

/** 三种形态：连续周列的日历、按自然月分块的月历、行列由作者给的矩阵。 */
export type HeatmapVariant = 'calendar' | 'month' | 'matrix'

/**
 * 色阶：sequential 从空格底色单向加深到满档；diverging 以中点为界往两侧各自加深，
 * 低于中点走负向那一色、高于中点走正向那一色（相关系数、同比涨跌、盈亏）。
 */
export type HeatmapScaleMode = 'sequential' | 'diverging'

/** 一天的数据。 */
export interface HeatmapDatum {
  /** ISO 日期串 YYYY-MM-DD。 */
  date: string
  /** 当天的计数；非数字按 0 计。负数照原样收下：顺序色阶里与 0 同落第 0 档，发散色阶按中点分两侧着色。 */
  count: number
}

/** 矩阵形态的一格数据，按行列定位而不按日期。 */
export interface HeatmapMatrixDatum {
  /** 行身份，与 rows 里的取值对应。 */
  row: string
  /** 列身份，与 columns 里的取值对应。 */
  column: string
  /** 该格的值；非数字按 0 计。负数照原样收下：顺序色阶里与 0 同落第 0 档，发散色阶按中点分两侧着色。 */
  value: number
}

/** 两种数据形状之一，按有没有 date 分辨。 */
export type HeatmapValue = HeatmapDatum | HeatmapMatrixDatum

/** 作者给的一条轴项：只写身份，或身份与显示文本分开写。 */
export type HeatmapAxisInput = string | { value: string, label?: string }

export interface HeatmapGridOptions {
  /** 形态；缺省 calendar。 */
  variant?: HeatmapVariant
  /** 区间起点（含）。 */
  startDate?: string
  /** 区间终点（含）。 */
  endDate?: string
  /** 数据；同一格出现多次即累加。 */
  value?: readonly HeatmapValue[]
  /** 矩阵的行，顺序即渲染顺序。 */
  rows?: readonly HeatmapAxisInput[]
  /** 矩阵的列，顺序即渲染顺序。 */
  columns?: readonly HeatmapAxisInput[]
  /** 档数，缺省 5；给了 thresholds 则档数由它定。 */
  levels?: number
  /** 各档的下界，升序；给了它 levels 不再起作用。发散色阶里它是离中点的距离，两侧共用。 */
  thresholds?: readonly number[]
  /** 色阶；缺省按数据定：出现负数即 diverging，否则 sequential。 */
  scale?: HeatmapScaleMode
  /** 发散色阶的中点，缺省 0。 */
  midpoint?: number
  /** 连续色阶：不分档，按数值在色阶上的确切位置着色；档位仍照常算，打印与读屏仍按档。缺省 false。 */
  continuous?: boolean
  /** 周首日，0 = 星期日；缺省 1。 */
  firstDayOfWeek?: number
  /** 月份名与星期名的书写 locale。 */
  locale?: string
  /** 数值格式：详情、格子的可及名与发散色阶对照条两端共用；缺省按 locale 的常规数字写法。 */
  format?: NumberFormatSpec | ((value: number) => string)
}

/** 数值的写法：给了函数就用它，否则按 locale 与格式参数建一个。 */
export function heatmapValueFormat(options: Pick<HeatmapGridOptions, 'format' | 'locale'>): (value: number) => string {
  const format = options.format
  return typeof format === 'function' ? format : createNumberFormat(options.locale ?? HEATMAP_LOCALE, format ?? {})
}

/** 是不是按日期写的那一种数据。 */
export function isDateDatum(item: HeatmapValue): item is HeatmapDatum {
  return typeof (item as HeatmapDatum).date === 'string'
}
