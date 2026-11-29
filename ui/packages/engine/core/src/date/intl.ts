/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 按 locale 格式化不带时区的日期值：把字段编码成 UTC 时间点，再以 UTC 格式化，
// 结果只由字段决定，与运行环境所在时区无关。格式化器经 kernel 的缓存按最终参数复用。

import { cachedDateTimeFormat } from '../kernel/intl-cache'

/** 构造格式化器用的参数；时区由库固定为 UTC，不接受传入。 */
export type PlainDateFormatOptions = Omit<Intl.DateTimeFormatOptions, 'timeZone' | 'timeZoneName'>

/** 被格式化的值是哪一类：决定没给任何字段时的缺省字段。 */
export type PlainKind = 'date' | 'time' | 'datetime'

const COMPONENT_KEYS = ['weekday', 'era', 'year', 'month', 'day', 'dayPeriod', 'hour', 'minute', 'second', 'fractionalSecondDigits', 'dateStyle', 'timeStyle'] as const

const DATE_DEFAULTS: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'numeric', day: 'numeric' }
const TIME_DEFAULTS: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: 'numeric', second: 'numeric' }

/** 取（或建）一个以 UTC 格式化的 Intl.DateTimeFormat。 */
export function plainIntlFormat(
  locales: string | readonly string[] | undefined,
  options: PlainDateFormatOptions | undefined,
  kind: PlainKind,
): Intl.DateTimeFormat {
  const given = options ?? {}
  const hasComponent = COMPONENT_KEYS.some(k => given[k] !== undefined)
  const defaults = hasComponent
    ? {}
    : kind === 'date' ? DATE_DEFAULTS : kind === 'time' ? TIME_DEFAULTS : { ...DATE_DEFAULTS, ...TIME_DEFAULTS }
  return cachedDateTimeFormat(locales, { ...defaults, ...given, timeZone: 'UTC' })
}
