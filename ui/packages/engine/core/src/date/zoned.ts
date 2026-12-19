/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 带 IANA 时区的毫秒精度时间点。值模型沿用 Temporal.ZonedDateTime 的核心语义。

import type { PlainDate, PlainTime } from './plain'
import type {
  PlainDateTimeLike,
  TimeToStringOptions,
  ZonedDateTimeFormatOptions,
  ZonedDateTimeFromOptions,
  ZonedDateTimeInstantLike,
  ZonedDateTimeLike,
} from './types'
import { cachedDateTimeFormat } from '../kernel/intl-cache'
import { PlainDateTime, wallMsOf } from './plain'
import { canonicalizeTimeZone, formatTimeZoneOffset, getTimeZoneOffset, instantOf, toEpochMs, wallOf } from './zone'

const OFFSET_PATTERN = /(Z|[+-]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?)$/

/** 偏移量文本（Z 或 ±HH:mm[:ss[.SSS]]）换算成毫秒，东正西负；格式或范围不对抛 RangeError。 */
function parseOffset(value: string): number {
  // Z 就是零偏移
  if (value === 'Z')
    return 0
  const match = /^([+-])(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(value)
  // 不是合法的偏移量写法
  if (!match)
    throw new RangeError(`[xh] 无效的 UTC 偏移量 ${JSON.stringify(value)}`)
  const hour = Number(match[2])
  const minute = Number(match[3])
  const second = Number(match[4] ?? 0)
  const millisecond = Number((match[5] ?? '').padEnd(3, '0'))
  // 分秒超出范围
  if (hour > 23 || minute > 59 || second > 59)
    throw new RangeError(`[xh] 无效的 UTC 偏移量 ${JSON.stringify(value)}`)
  const total = ((hour * 60 + minute) * 60 + second) * 1000 + millisecond
  return match[1] === '-' ? -total : total
}

/** 按时区解释墙上时间：算出对应的时间点，歧义时间按 disambiguation 取舍。 */
function fromWall(plainDateTime: PlainDateTime, timeZone: string, options?: ZonedDateTimeFromOptions): ZonedDateTime {
  const zone = canonicalizeTimeZone(timeZone)
  const epochMilliseconds = instantOf(wallMsOf(plainDateTime), zone, options?.disambiguation)
  return new ZonedDateTime(epochMilliseconds, zone)
}

/** 解析带 [时区] 的字符串；若同时写了偏移量，必须与该时区在那一刻的偏移量吻合。 */
function fromString(value: string, options?: ZonedDateTimeFromOptions): ZonedDateTime {
  // 必须以 [时区] 结尾
  if (!value.endsWith(']'))
    throw new RangeError(`[xh] ZonedDateTime 字符串必须带 [IANA/TimeZone]，收到 ${JSON.stringify(value)}`)
  const bracket = value.lastIndexOf('[')
  // 方括号缺失或前面没有内容
  if (bracket <= 0)
    throw new RangeError(`[xh] ZonedDateTime 字符串必须带 [IANA/TimeZone]，收到 ${JSON.stringify(value)}`)
  const timeZone = value.slice(bracket + 1, -1)
  const zone = canonicalizeTimeZone(timeZone)
  // 把偏移量从本地时间文本里剥出来
  let local = value.slice(0, bracket)
  const offsetMatch = OFFSET_PATTERN.exec(local)
  const offsetText = offsetMatch?.[1]
  // 写了偏移量：本地时间只剩墙上部分
  if (offsetText)
    local = local.slice(0, -offsetText.length)
  const plainDateTime = PlainDateTime.from(local, options)
  // 没写偏移量：按时区解释墙上时间
  if (!offsetText)
    return fromWall(plainDateTime, zone, options)

  // 写了偏移量：以偏移量定出时间点，再核对该时区在那一刻确实是这个偏移量
  const offset = parseOffset(offsetText)
  const epochMilliseconds = wallMsOf(plainDateTime) - offset
  toEpochMs(epochMilliseconds)
  // 墙上时间或偏移量与时区在那一刻的实际情况对不上（如夏令时切换的间隙）
  if (wallOf(epochMilliseconds, zone) !== wallMsOf(plainDateTime) || getTimeZoneOffset(epochMilliseconds, zone) !== offset) {
    throw new RangeError(
      `[xh] ${offsetText} 不是 ${plainDateTime.toString()} 在时区 ${zone} 的有效偏移量`,
    )
  }
  return new ZonedDateTime(epochMilliseconds, zone)
}

export class ZonedDateTime {
  readonly epochMilliseconds: number
  readonly timeZoneId: string
  readonly #plainDateTime: PlainDateTime

  constructor(epochMilliseconds: number, timeZone: string) {
    // 时间点必须是整数毫秒
    if (!Number.isInteger(epochMilliseconds))
      throw new RangeError(`[xh] ZonedDateTime 只接受整数毫秒，收到 ${epochMilliseconds}`)
    this.epochMilliseconds = toEpochMs(epochMilliseconds)
    this.timeZoneId = canonicalizeTimeZone(timeZone)
    this.#plainDateTime = PlainDateTime.fromDate(this.epochMilliseconds, this.timeZoneId)
    Object.freeze(this)
  }

  /** 从字符串、另一个 ZonedDateTime、字段对象或「时间点 + 时区」构造。 */
  static from(
    item: string | ZonedDateTime | ZonedDateTimeLike | ZonedDateTimeInstantLike,
    options?: ZonedDateTimeFromOptions,
  ): ZonedDateTime {
    // 本来就是 ZonedDateTime：不用重建
    if (item instanceof ZonedDateTime)
      return item
    // 字符串必须带 [时区]
    if (typeof item === 'string')
      return fromString(item, options)
    // 既不是字符串也不是对象
    if (item === null || typeof item !== 'object')
      throw new TypeError(`[xh] ZonedDateTime.from 需要字符串或字段对象，收到 ${String(item)}`)
    // 给了 epochMilliseconds：直接按时间点构造，不需要再解释墙上时间
    if ('epochMilliseconds' in item)
      return new ZonedDateTime(item.epochMilliseconds, item.timeZone)
    const plainDateTime = PlainDateTime.from(item, options)
    return fromWall(plainDateTime, item.timeZone, options)
  }

  /** 由 Date 或毫秒数与时区构造。 */
  static fromDate(instant: Date | number, timeZone: string): ZonedDateTime {
    return new ZonedDateTime(toEpochMs(instant), timeZone)
  }

  /** 由墙上时间与时区构造，歧义时间按 disambiguation 取舍。 */
  static fromPlainDateTime(
    plainDateTime: PlainDateTimeLike,
    timeZone: string,
    options?: ZonedDateTimeFromOptions,
  ): ZonedDateTime {
    return fromWall(PlainDateTime.from(plainDateTime, options), timeZone, options)
  }

  /** 按时间点先后比较，返回 -1 / 0 / 1。 */
  static compare(a: ZonedDateTime, b: ZonedDateTime): -1 | 0 | 1 {
    return a.epochMilliseconds < b.epochMilliseconds ? -1 : a.epochMilliseconds > b.epochMilliseconds ? 1 : 0
  }

  /** 年。 */
  get year(): number { return this.#plainDateTime.year }
  /** 月。 */
  get month(): number { return this.#plainDateTime.month }
  /** 日。 */
  get day(): number { return this.#plainDateTime.day }
  /** 时。 */
  get hour(): number { return this.#plainDateTime.hour }
  /** 分。 */
  get minute(): number { return this.#plainDateTime.minute }
  /** 秒。 */
  get second(): number { return this.#plainDateTime.second }
  /** 毫秒。 */
  get millisecond(): number { return this.#plainDateTime.millisecond }
  /** 星期几，1 是周一、7 是周日。 */
  get dayOfWeek(): number { return this.#plainDateTime.dayOfWeek }
  /** 一年中的第几天。 */
  get dayOfYear(): number { return this.#plainDateTime.dayOfYear }
  /** ISO 周序号。 */
  get weekOfYear(): number { return this.#plainDateTime.weekOfYear }
  /** ISO 周年。 */
  get yearOfWeek(): number { return this.#plainDateTime.yearOfWeek }
  /** 当月天数。 */
  get daysInMonth(): number { return this.#plainDateTime.daysInMonth }
  /** 当年天数。 */
  get daysInYear(): number { return this.#plainDateTime.daysInYear }
  /** 是否闰年。 */
  get inLeapYear(): boolean { return this.#plainDateTime.inLeapYear }
  /** 该时间点在本时区的 UTC 偏移，毫秒。 */
  get offsetMilliseconds(): number { return getTimeZoneOffset(this.epochMilliseconds, this.timeZoneId) }
  /** 偏移量的 ISO 字符串。 */
  get offset(): string { return formatTimeZoneOffset(this.offsetMilliseconds) }

  /** 替换部分字段：先改墙上时间，再按时区重新求时间点。 */
  with(fields: Partial<PlainDateTimeLike>, options?: ZonedDateTimeFromOptions): ZonedDateTime {
    return fromWall(this.#plainDateTime.with(fields, options), this.timeZoneId, options)
  }

  /** 换时区但保留同一时间点。 */
  withTimeZone(timeZone: string): ZonedDateTime {
    return new ZonedDateTime(this.epochMilliseconds, timeZone)
  }

  /** 替换墙上日期时间，按当前时区重新求时间点。 */
  withPlainDateTime(plainDateTime: PlainDateTimeLike, options?: ZonedDateTimeFromOptions): ZonedDateTime {
    return ZonedDateTime.fromPlainDateTime(plainDateTime, this.timeZoneId, options)
  }

  /** 时间点与时区都相同才算相等。 */
  equals(other: ZonedDateTime): boolean {
    return this.epochMilliseconds === other.epochMilliseconds && this.timeZoneId === other.timeZoneId
  }

  /** 取墙上日期时间。 */
  toPlainDateTime(): PlainDateTime { return this.#plainDateTime }
  /** 取墙上日期。 */
  toPlainDate(): PlainDate { return this.#plainDateTime.toPlainDate() }
  /** 取墙上时间。 */
  toPlainTime(): PlainTime { return this.#plainDateTime.toPlainTime() }
  /** 转成 Date。 */
  toDate(): Date { return new Date(this.epochMilliseconds) }

  /** 写成 ISO 字符串，带偏移量与 [时区]。 */
  toString(options?: TimeToStringOptions): string {
    return `${this.#plainDateTime.toString(options)}${this.offset}[${this.timeZoneId}]`
  }

  /** JSON 序列化成 ISO 字符串。 */
  toJSON(): string { return this.toString() }

  /** 按 locale 格式化，时区固定为本值的时区。 */
  toLocaleString(locales?: string | readonly string[], options?: ZonedDateTimeFormatOptions): string {
    return cachedDateTimeFormat(locales, { ...options, timeZone: this.timeZoneId }).format(this.epochMilliseconds)
  }

  /** 禁止隐式转成数字，一律抛错。 */
  valueOf(): never {
    throw new TypeError('[xh] ZonedDateTime 不能隐式转成数字；请显式读取 epochMilliseconds')
  }
}
