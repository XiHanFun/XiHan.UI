/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 时间格式：刻度标签按日期落在哪一级边界上决定显示到哪一级（跨年显示年、跨月显示月）；完整格式用于提示框与可及名。

import type { TimeIntervalName } from '../time/interval'
import { invalidArgument } from '../errors'

/** 时间粒度由细到粗；week 的标签与 day 相同。 */
const LEVELS: readonly TimeIntervalName[] = ['millisecond', 'second', 'minute', 'hour', 'day', 'week', 'month', 'year']

const TICK_OPTIONS: Readonly<Record<TimeIntervalName, Intl.DateTimeFormatOptions>> = {
  millisecond: { minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 },
  second: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
  minute: { hour: 'numeric', minute: '2-digit' },
  hour: { hour: 'numeric', minute: '2-digit' },
  day: { month: 'short', day: 'numeric' },
  week: { month: 'short', day: 'numeric' },
  month: { month: 'short' },
  year: { year: 'numeric' },
}

const FULL_OPTIONS: Readonly<Record<TimeIntervalName, Intl.DateTimeFormatOptions>> = {
  millisecond: { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 },
  second: { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' },
  minute: { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
  hour: { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
  day: { year: 'numeric', month: 'short', day: 'numeric' },
  week: { year: 'numeric', month: 'short', day: 'numeric' },
  month: { year: 'numeric', month: 'long' },
  year: { year: 'numeric' },
}

export interface TimeFormat {
  /** 刻度标签：interval 是刻度所在的粒度；日期恰好落在更粗一级的边界上时改用那一级（1 月 1 日显示年份）。 */
  readonly tick: (date: Date, interval: TimeIntervalName) => string
  /** 完整标签：带到 granularity 这一级的全部字段，用于提示框与可及名。 */
  readonly full: (date: Date, granularity: TimeIntervalName) => string
}

interface Fields {
  month: number
  day: number
  hour: number
  minute: number
  second: number
  millisecond: number
}

/** 日期在目标时区里的月、日、时、分、秒、毫秒；判断落在哪一级边界只需要这些。 */
function fieldReader(timeZone: string | undefined): (date: Date) => Fields {
  // UTC 不必经 Intl 拆字段：日期自带 UTC 的读法，逐个刻度都省一次 formatToParts
  if (timeZone === 'UTC' || timeZone === 'Etc/UTC') {
    return date => ({
      month: date.getUTCMonth(),
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      second: date.getUTCSeconds(),
      millisecond: date.getUTCMilliseconds(),
    })
  }
  if (timeZone === undefined) {
    return date => ({
      month: date.getMonth(),
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
      millisecond: date.getMilliseconds(),
    })
  }
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
  return (date) => {
    const out: Record<string, number> = {}
    // 把拆出的各个字段按类型收进对象
    for (const part of parts.formatToParts(date))
      out[part.type] = Number(part.value)
    const time = +date
    return {
      month: (out.month as number) - 1,
      day: out.day as number,
      hour: out.hour as number,
      minute: out.minute as number,
      second: out.second as number,
      millisecond: ((time % 1000) + 1000) % 1000,
    }
  }
}

/** 日期恰好落在的最粗一级边界。 */
function alignedLevel(f: Fields): TimeIntervalName {
  // 从最细的一级往上找：第一个非零的字段说明日期只对齐到这一级；都为零再看日与月
  if (f.millisecond !== 0)
    return 'millisecond'
  // 秒非零：对齐到秒
  if (f.second !== 0)
    return 'second'
  // 分钟非零：对齐到分钟
  if (f.minute !== 0)
    return 'minute'
  // 小时非零：对齐到小时
  if (f.hour !== 0)
    return 'hour'
  // 日不是 1：对齐到日
  if (f.day !== 1)
    return 'day'
  return f.month !== 0 ? 'month' : 'year'
}

/** 建过的时间格式：同一语言与时区共用一份，刻度格式器每次布局都要一份，现建一份要构造好几个 Intl 实例。 */
const built = new Map<string, TimeFormat>()
/** 记住的语言与时区组合的上限：超出时丢掉最早的那份。 */
const BUILT_LIMIT = 16

/** 按语言与时区返回时间格式；timeZone 缺省为运行环境所在时区。 */
export function createTimeFormat(locale: string, timeZone?: string): TimeFormat {
  const key = `${locale}|${timeZone ?? ''}`
  let format = built.get(key)
  // 这个语言与时区的格式还没建过
  if (!format) {
    format = buildTimeFormat(locale, timeZone)
    // 缓存满了：删掉最早建的那个（Map 按插入次序）
    if (built.size >= BUILT_LIMIT)
      built.delete(built.keys().next().value!)
    built.set(key, format)
  }
  return format
}

/** 建一组时间格式：tick 给轴刻度用，full 给提示等完整文字用；Intl 格式按需创建并缓存。 */
function buildTimeFormat(locale: string, timeZone: string | undefined): TimeFormat {
  const formats = new Map<string, Intl.DateTimeFormat>()
  // 取缓存的 Intl.DateTimeFormat，没有就按选项（带上时区）新建
  const formatWith = (options: Intl.DateTimeFormatOptions, key: string): Intl.DateTimeFormat => {
    let format = formats.get(key)
    // 还没建过
    if (!format) {
      // 语言标签或时区不合法时构造会抛错，转成统一错误
      try {
        format = new Intl.DateTimeFormat(locale, timeZone === undefined ? options : { ...options, timeZone })
      }
      catch (error) {
        throw invalidArgument('时间格式参数不合法', { locale, timeZone, reason: (error as Error).message })
      }
      formats.set(key, format)
    }
    return format
  }
  // 构造一次，把非法的语言标签与时区尽早报出来
  formatWith(TICK_OPTIONS.year, 'tick:year')
  const read = fieldReader(timeZone)

  // 校验日期与时间粒度
  const check = (date: Date, level: TimeIntervalName): void => {
    // 无效日期
    if (Number.isNaN(+date))
      throw invalidArgument('date 不是有效日期', { date })
    // 不是已知的时间粒度
    if (!LEVELS.includes(level))
      throw invalidArgument('未知的时间粒度', { level })
  }

  return Object.freeze({
    // 刻度标签：日期恰好落在比刻度间隔更粗的一级边界上时，用那一级的写法（如 1 月 1 日写年份），否则按刻度间隔写
    tick(date: Date, interval: TimeIntervalName): string {
      check(date, interval)
      const aligned = alignedLevel(read(date))
      const level = LEVELS.indexOf(aligned) > LEVELS.indexOf(interval) ? aligned : interval
      return formatWith(TICK_OPTIONS[level], `tick:${level}`).format(date)
    },
    // 完整的时间文字：按指定粒度写到那一级
    full(date: Date, granularity: TimeIntervalName): string {
      check(date, granularity)
      return formatWith(FULL_OPTIONS[granularity], `full:${granularity}`).format(date)
    },
  })
}
