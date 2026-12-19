/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { DateSegments, DateSegmentSet, DateSegmentType } from './date-field.types'
import { fromIsoWeek, PlainDate, PlainDateTime, isoWeeksInYear as weeksInIsoYear } from '@xihan-ui/core/date'
import { padInteger } from '../shared/number'

// 段位当积木用的那一层：段集是一份有序清单，作者要哪几块就写哪几块，
// 不再由一个 granularity 阶梯替他决定。
//
// 值的形态不动——仍是 ISO 日期（时间）串。季度与周不另立一套值形态，
// 而是各自派生出月与日：季度 n 是那一季的头一个月，周 n 是那一周的周首日。
// 这样 min/max 比较、区间两端、表单出口全都原样复用，与面板那边的取舍一致。

/** 季度共四季，每季三个月。 */
export const QUARTERS_IN_YEAR = 4
const MONTHS_IN_QUARTER = 3

/** ISO 8601 一年最多 53 周。 */
export const ISO_WEEKS_MAX = 53

/** 半天十二小时：12 时制的小时段收 1-12。 */
const HOURS_IN_HALF_DAY = 12

/**
 * 一段的语义分类：
 * - date 决定日期落在哪一天；
 * - time 决定时刻；
 * - meta 自己不带独立的量，只改写别的段（上下午改写小时）。
 */
const KIND: Readonly<Record<DateSegmentType, 'date' | 'time' | 'meta'>> = {
  year: 'date',
  quarter: 'date',
  month: 'date',
  week: 'date',
  day: 'date',
  hour: 'time',
  minute: 'time',
  second: 'time',
  dayPeriod: 'meta',
}

/**
 * 段集里各段的规范顺序：从粗到细，上下午跟在时刻后面。
 * 作者乱序写也照这个排——「日 年 月」读起来不是任何一种日期写法。
 */
const CANONICAL: DateSegmentSet = ['year', 'quarter', 'month', 'week', 'day', 'hour', 'minute', 'second', 'dayPeriod']

/**
 * 归一一份段集：去重、按规范序排、剔掉互斥的搭配。
 *
 * 互斥有两处，都是「同一个量被两种写法同时指定」：
 * - 季度与月：季度已经把月定在那一季的头一个月，再来一个月段就有两个答案；
 * - 周与日：周已经把日定在周首日，同理。
 * 两边都写时留细的那个（月胜季度、日胜周）——细的表达力更强，粗的那个本就能由它推出来。
 */
export function normalizeSegmentSet(set: DateSegmentSet): DateSegmentType[] {
  const has = new Set(set)
  // 月与季度、日与周不能并存：同时出现时留细的那个
  if (has.has('month'))
    has.delete('quarter')
  if (has.has('day'))
    has.delete('week')
  return CANONICAL.filter(type => has.has(type))
}

/** 这一段是不是只改写别的段、自己不落值。 */
export function isMetaSegment(type: DateSegmentType): boolean {
  return KIND[type] === 'meta'
}

/** 段集里带时刻段吗——带就说明值要输出到 T 之后。 */
export function hasTimeSegment(set: DateSegmentSet): boolean {
  return set.some(type => KIND[type] === 'time')
}

/** 季度 → 那一季的头一个月（1 / 4 / 7 / 10）。 */
export function quarterToMonth(quarter: number): number {
  return (quarter - 1) * MONTHS_IN_QUARTER + 1
}

/** 月 → 它落在第几季。 */
export function monthToQuarter(month: number): number {
  return Math.floor((month - 1) / MONTHS_IN_QUARTER) + 1
}

/**
 * ISO 周序号 → 那一周的周首日（星期一）。
 *
 * 周序号越过该年的周数时顺延到下一年，不报错：段位里暂存的周号要到收敛时才夹回来。
 */
export function isoWeekStart(year: number, week: number): PlainDate {
  return fromIsoWeek(year, 1).add({ weeks: week - 1 })
}

/** 段集与 locale：新出的几块要靠这两样才算得出区间与文字。 */
export interface BlockOptions {
  set: DateSegmentSet
  locale: string
}

/**
 * 这一段天然能取的区间；不归块管的段给 null，由 date-field 原有的天然区间接手。
 *
 * 周的上界随年变（52 或 53），小时的上界随段集里有没有上下午变（12 时制收 1-12）。
 */
export function blockRange(
  type: DateSegmentType,
  segments: DateSegments,
  options: BlockOptions,
): { min: number, max: number } | null {
  // 季度 1-4；周 1 到当年的周数（52 或 53）；上下午 0 或 1
  if (type === 'quarter')
    return { min: 1, max: QUARTERS_IN_YEAR }
  if (type === 'week')
    return { min: 1, max: isoWeeksInYear(segments.year) }
  if (type === 'dayPeriod')
    return { min: 0, max: 1 }
  // 段集里带上下午时，小时段上写的是 12 时制的那个数
  if (type === 'hour' && normalizeSegmentSet(options.set).includes('dayPeriod'))
    return { min: 1, max: HOURS_IN_HALF_DAY }
  return null
}

/** 某一年有 52 周还是 53 周。周数由 ISO 周历决定，不随显示语言改变。 */
export function isoWeeksInYear(year: number | undefined): number {
  // 年还没填时给上界，免得把可选值先限死
  if (year == null)
    return ISO_WEEKS_MAX
  return weeksInIsoYear(year)
}

/**
 * 段集要求的段是否都填齐了。上下午不算——它没有独立的量，缺席就是上午。
 */
export function blocksFilled(segments: DateSegments, set: DateSegmentSet): boolean {
  return normalizeSegmentSet(set).every(type => isMetaSegment(type) || segments[type] != null)
}

/**
 * 段集 + 各段的值 → 落在哪一天。
 *
 * 缺的粗段按「那一段的头」补：没有月就按 1 月，没有日就按 1 号。
 * 于是「只有年」得到 1 月 1 日、「年 + 季度」得到那一季的头一天，与面板那边落的值一致。
 */
export function blocksToDate(segments: DateSegments, set: DateSegmentSet, _locale: string): PlainDate | null {
  const normalized = normalizeSegmentSet(set)
  const year = segments.year
  // 没有年就定不了是哪一天
  if (year == null)
    return null
  // 周单独走一路：它自己就定死了年月日三者
  if (normalized.includes('week')) {
    const week = segments.week
    return week == null ? null : isoWeekStart(year, week)
  }
  const month = normalized.includes('month')
    ? segments.month
    : normalized.includes('quarter') ? (segments.quarter == null ? null : quarterToMonth(segments.quarter)) : 1
  // 月（或季度折算的月）还没填：算不出日期
  if (month == null)
    return null
  const day = normalized.includes('day') ? segments.day : 1
  // 日还没填：算不出日期
  if (day == null)
    return null
  // 越界的日号夹到当月末日（2 月 31 日 → 2 月 28/29 日）
  return PlainDate.from({ year, month, day })
}

/**
 * 12 时制的小时 + 上下午 → 24 时制的小时。12 AM 是 0 点、12 PM 是 12 点，其余下午加 12。
 *
 * 对 24 时制的小时也成立（21 点配下午仍是 21 点），因此重复施加不会漂。
 */
export function applyDayPeriod(hour: number, period: number | undefined): number {
  // 没有上下午段：小时按原样用
  if (period == null)
    return hour
  const base = ((hour % HOURS_IN_HALF_DAY) + HOURS_IN_HALF_DAY) % HOURS_IN_HALF_DAY
  return period >= 1 ? base + HOURS_IN_HALF_DAY : base
}

/** 上一条的逆：24 时制的小时 → 12 时制的那个数与上下午（上午记 0、下午记 1）。 */
export function splitDayPeriod(hour: number): { hour: number, dayPeriod: number } {
  const h = ((Math.trunc(hour) % 24) + 24) % 24
  return {
    // 0 点与 12 点都显示 12
    hour: h % HOURS_IN_HALF_DAY === 0 ? HOURS_IN_HALF_DAY : h % HOURS_IN_HALF_DAY,
    dayPeriod: h < HOURS_IN_HALF_DAY ? 0 : 1,
  }
}

/**
 * 段集 + 各段的值 → ISO 串；缺段则给 null。
 *
 * 输出的精细程度只看段集里最细的那个时刻段：没有时刻段就是纯日期串。
 */
export function blocksToIso(segments: DateSegments, set: DateSegmentSet, locale: string): string | null {
  const normalized = normalizeSegmentSet(set)
  // 还有段没填：给不出完整的值
  if (!blocksFilled(segments, normalized))
    return null
  const date = blocksToDate(segments, normalized, locale)
  // 日期算不出来：给不出值
  if (!date)
    return null
  const day = date.toString()
  // 段集里没有时刻段：只给日期串
  if (!hasTimeSegment(normalized))
    return day
  // 段集里没有上下午时小时就是 24 时制的，段位上留着的那个 dayPeriod 不作数
  const hour = normalized.includes('dayPeriod')
    ? applyDayPeriod(segments.hour ?? 0, segments.dayPeriod)
    : (segments.hour ?? 0)
  const parts = [padInteger(hour)]
  // 有分钟或秒段时都写出分钟，保证串里的时、分、秒连续
  if (normalized.includes('minute') || normalized.includes('second'))
    parts.push(padInteger(segments.minute ?? 0))
  if (normalized.includes('second'))
    parts.push(padInteger(segments.second ?? 0))
  return `${day}T${parts.join(':')}`
}

/**
 * ISO 串 → 段集里那几段的值。段集要哪块就派生哪块：
 * 要季度就从月推、要周就从日期推、要上下午就从小时推。
 *
 * 带上下午时小时落的是 12 时制的那个数，与 blocksToIso 收的是同一个口径；
 * 否则界面会一边显示 21 一边显示「下午」。
 */
export function isoToBlocks(iso: string | null | undefined, set: DateSegmentSet, _locale: string): DateSegments {
  // 空值：一段都没有
  if (!iso)
    return {}
  let dt: PlainDateTime
  // 串写坏了：同空值，一段都没有
  try {
    dt = PlainDateTime.from(iso)
  }
  catch {
    return {}
  }
  const date = dt.toPlainDate()
  const normalized = normalizeSegmentSet(set)
  const half = splitDayPeriod(dt.hour)
  const twelve = normalized.includes('dayPeriod')
  const out: Record<string, number> = {}
  // 段集里的每一块各自取值：周模式下年取周所属年，带上下午时小时取 12 时制的数
  for (const type of normalized) {
    switch (type) {
      case 'year':
        out.year = normalized.includes('week') ? date.yearOfWeek : dt.year
        break
      case 'quarter':
        out.quarter = monthToQuarter(dt.month)
        break
      case 'month':
        out.month = dt.month
        break
      case 'week':
        out.week = date.weekOfYear
        break
      case 'day':
        out.day = dt.day
        break
      case 'hour':
        out.hour = twelve ? half.hour : dt.hour
        break
      case 'minute':
        out.minute = dt.minute
        break
      case 'second':
        out.second = dt.second
        break
      case 'dayPeriod':
        out.dayPeriod = half.dayPeriod
        break
    }
  }
  return out as DateSegments
}

/**
 * 只留段集要的那几块。
 *
 * 段集换掉时用：还没凑出完整的值，就没法照值重新派生，只能把新段集不认的那几块摘掉，
 * 剩下的（年这种每套段集都要的）留在段位里继续填。
 */
export function pickBlocks(segments: DateSegments, set: DateSegmentSet): DateSegments {
  const out: Record<string, number> = {}
  // 只留段集认的那几块，没填的不带
  for (const type of normalizeSegmentSet(set)) {
    const value = segments[type]
    if (value != null)
      out[type] = value
  }
  return out as DateSegments
}

/**
 * 参照日换到块空间：季度、周与 12 时制的小时都从年月日时推出来。
 *
 * 空段上按上下键落到「今天的对应位」，而参照日只有年月日时分秒。段集里没有新块时原样返回，
 * granularity 那条老路因此一步不差。
 */
export function blocksReference(reference: DateSegments, set: DateSegmentSet, _locale: string): DateSegments {
  const normalized = normalizeSegmentSet(set)
  const { year, month, day, hour } = reference
  const out: Record<string, number | undefined> = { ...reference }
  let touched = false
  // 要季度：由月推出
  if (normalized.includes('quarter') && month != null) {
    out.quarter = monthToQuarter(month)
    touched = true
  }
  // 要周：由年月日推出周所属年与周序号
  if (normalized.includes('week') && year != null && month != null && day != null) {
    const date = PlainDate.from({ year, month, day })
    out.year = date.yearOfWeek
    out.week = date.weekOfYear
    touched = true
  }
  // 要上下午：把 24 时制的小时拆成 12 时制小时与上下午
  if (normalized.includes('dayPeriod') && hour != null) {
    const half = splitDayPeriod(hour)
    out.hour = half.hour
    out.dayPeriod = half.dayPeriod
    touched = true
  }
  return touched ? (out as DateSegments) : reference
}

/**
 * 派生块收敛到当年真实存在的范围：周序号夹进 1..该年周数。
 *
 * 只在拼 ISO 串时夹不够——段位里留着 53 会让界面显示第 53 周而值落在下一年的第 1 周。
 * 年月日的收敛不在这里，交给 constrainSegments。
 */
export function constrainBlocks(segments: DateSegments, set: DateSegmentSet, _locale: string): DateSegments {
  const { year, week } = segments
  // 不是周模式或年、周还没填全：无需收敛
  if (week == null || year == null || !normalizeSegmentSet(set).includes('week'))
    return segments
  const max = isoWeeksInYear(year)
  return week <= max ? segments : { ...segments, week: max }
}
