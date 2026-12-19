/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 热力图的日期解析与格式化：ISO 日期串与 UTC 时间戳互转、周首日归一与星期名。

/** 一天的毫秒数。日期加减一律以 UTC 计，避开夏令时那两天的 23/25 小时。 */
import { cachedDateTimeFormat } from '@xihan-ui/core'

export const DAY_MS = 86_400_000

/** 只认这一种日期写法，多一个字符都判非法。 */
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** 1970-01-04 是星期日：按它加天数就能拿到任意星期几的参照日。 */
const WEEK_EPOCH_SUNDAY = Date.UTC(1970, 0, 4)

/** 一周恒七天：网格的行数。 */
export const HEATMAP_WEEK_LENGTH = 7

/**
 * 这些纯函数没拿到 locale 时用的兜底，决定月份名与星期名怎么写。
 * 连接层不走这里：它先按宿主语言解析，解析不出才落到同一个值。
 */
export const HEATMAP_LOCALE = 'en-US'

/** 缺省周首日，1 = 星期一（网格的第一行）。 */
export const HEATMAP_FIRST_DAY_OF_WEEK = 1

/** 一行的星期名。 */
export interface HeatmapWeekDayMeta {
  /** 行序 0-6，相对周首日。 */
  weekDay: number
  /** 窄标签，给眼睛看。 */
  label: string
  /** 全称。 */
  long: string
}

/** ISO 串 → UTC 时间戳；写法不对或日期不存在（2 月 31 日）一律给 null。 */
export function parseHeatmapDate(iso: string | null | undefined): number | null {
  // 没写日期
  if (!iso)
    return null
  const matched = ISO_DATE.exec(iso)
  // 写法不是 YYYY-MM-DD
  if (!matched)
    return null
  const year = Number(matched[1])
  const month = Number(matched[2])
  const day = Number(matched[3])
  const time = Date.UTC(year, month - 1, day)
  const back = new Date(time)
  // Date.UTC 会把 2 月 31 日顺延到 3 月 3 日，回读一遍才认得出这种不存在的日期
  if (back.getUTCFullYear() !== year || back.getUTCMonth() + 1 !== month || back.getUTCDate() !== day)
    return null
  return time
}

/** UTC 时间戳 → ISO 串。 */
export function formatHeatmapDate(time: number): string {
  const date = new Date(time)
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** 日期加减天数；入参非法时给 null。 */
export function addHeatmapDays(iso: string, days: number): string | null {
  const time = parseHeatmapDate(iso)
  return time == null ? null : formatHeatmapDate(time + days * DAY_MS)
}

/** 周首日归一到 0-6，非数字退回缺省。 */
export function normalizeFirstDay(input: number | undefined): number {
  // 不是有限数就退回缺省周首日；其余取整并折回 0-6（负数也折回）
  if (input == null || !Number.isFinite(input))
    return HEATMAP_FIRST_DAY_OF_WEEK
  return ((Math.floor(input) % HEATMAP_WEEK_LENGTH) + HEATMAP_WEEK_LENGTH) % HEATMAP_WEEK_LENGTH
}

/** 某个时间戳落在第几行（相对周首日）。 */
export function weekDayOf(time: number, firstDayOfWeek: number): number {
  const js = new Date(time).getUTCDay()
  return (js - firstDayOfWeek + HEATMAP_WEEK_LENGTH) % HEATMAP_WEEK_LENGTH
}

/**
 * 取一个按 UTC 写日期的格式化器（方向键每按一下都会重跑连接层，格式化器经 core 的缓存复用）；
 * 宿主没有 Intl 或参数不合法时给 null，调用方自行退回数字。
 */
export function dateFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat | null {
  // 宿主没有 Intl 或参数不合法：造不出格式化器，交给调用方退回数字
  try {
    return cachedDateTimeFormat(locale, { ...options, timeZone: 'UTC' })
  }
  catch {
    return null
  }
}

/** 七行的星期名，行序相对周首日。 */
export function buildHeatmapWeekDays(firstDayOfWeek?: number, locale: string = HEATMAP_LOCALE): HeatmapWeekDayMeta[] {
  const first = normalizeFirstDay(firstDayOfWeek)
  const narrow = dateFormatter(locale, { weekday: 'narrow' })
  const long = dateFormatter(locale, { weekday: 'long' })
  const out: HeatmapWeekDayMeta[] = []
  // weekDay 是相对周首日的行序，换算成真实的星期几（0 为周日）再取名字
  for (let weekDay = 0; weekDay < HEATMAP_WEEK_LENGTH; weekDay++) {
    const js = (first + weekDay) % HEATMAP_WEEK_LENGTH
    const date = new Date(WEEK_EPOCH_SUNDAY + js * DAY_MS)
    out.push({
      weekDay,
      label: narrow ? narrow.format(date) : String(js),
      long: long ? long.format(date) : String(js),
    })
  }
  return out
}
