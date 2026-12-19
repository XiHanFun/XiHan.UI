/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图的格式：自变量键、数值与其余量写成文字的写法，对象数组与列式数据共用。

import type { ChartKey } from '../shared/chart'
import type { CartesianSpec } from './cartesian-chart.normalize'
import type { CartesianAxisFormat } from './cartesian-chart.types'
import { cachedDateTimeFormat } from '@xihan-ui/core'
import { createNumberFormat } from '@xihan-ui/viz'
import { axisTimeZone } from './cartesian-chart.normalize'

export interface CartesianFormats {
  /** 自变量键写成文字：提示框头部、数据表首列、可及名。 */
  readonly key: (key: ChartKey) => string
  /** 数值写成文字。 */
  readonly value: (value: number) => string
  /** 与坐标轴无关的量（气泡大小、按值着色的值）写成文字：按语言的缺省数字格式。 */
  readonly measure: (value: number) => string
}

/** 是不是日期格式选项：不带数字格式的 style、notation、precision 字样就算日期。 */
export function isDateFormat(format: CartesianAxisFormat | undefined): format is Intl.DateTimeFormatOptions {
  return typeof format === 'object' && format != null && !('style' in format) && !('notation' in format) && !('precision' in format)
}

const DATE_DEFAULT: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' }

/** 分箱的键写成「起 – 止」：止点与起点同类（日期轴上是日期）。 */
export function formatBin(formats: CartesianFormats, key: ChartKey, end: number): string {
  return `${formats.key(key)} – ${formats.key(key instanceof Date ? new Date(end) : end)}`
}

/** 建格式器：key 把自变量写成文字，value 写数值，measure 用缺省数字格式写气泡大小与着色值。 */
export function cartesianFormats(spec: CartesianSpec, locale: string): CartesianFormats {
  const keyFormat = spec.xAxis.format
  const valueFormat = spec.yAxis.format
  const zone = axisTimeZone(spec.xAxis)
  const dateOptions = isDateFormat(keyFormat) ? keyFormat : DATE_DEFAULT
  // 时间轴给了时区：提示框、可及名与数据表里的日期同样按那个时区的墙上时间写
  const dates = cachedDateTimeFormat(locale, zone ? { ...dateOptions, timeZone: zone } : dateOptions)
  const keyNumbers = createNumberFormat(locale, typeof keyFormat === 'object' && !isDateFormat(keyFormat) ? keyFormat : {})
  const values = typeof valueFormat === 'function'
    ? (v: number) => valueFormat(v)
    : createNumberFormat(locale, typeof valueFormat === 'object' && !isDateFormat(valueFormat) ? valueFormat : {})
  return {
    // 键的写法：作者的函数优先，日期按日期格式（有时区按那个时区），数字按数字格式，其余（类目名）原样
    key: (key) => {
      // 作者给了函数就用它
      if (typeof keyFormat === 'function')
        return keyFormat(key)
      // 日期键
      if (key instanceof Date)
        return dates.format(key)
      return typeof key === 'number' ? keyNumbers(key) : key
    },
    value: values,
    measure: createNumberFormat(locale, {}),
  }
}
