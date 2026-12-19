/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 时区：时间点与墙上时间互换。偏移量一律向 Intl 询问，库里不带时区数据库。
// 墙上时间在这里编码成「当它是 UTC 时的毫秒数」，与时间点同单位，差值就是偏移量。

import type { Disambiguation } from './types'
import { civilOf, epochDayOf, MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE, MS_PER_SECOND } from './calendar'

let localTimeZone: string | undefined

/** 运行环境所在的时区（IANA 名）。第一次读取后缓存。 */
export function getLocalTimeZone(): string {
  localTimeZone ??= new Intl.DateTimeFormat().resolvedOptions().timeZone
  return localTimeZone
}

const formatters = new Map<string, Intl.DateTimeFormat>()

/** 取某时区的格式化器（按时区缓存）；格式化器用来读出该时区的墙上时间各部分。 */
function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone)
  // 这个时区还没建过格式化器
  if (!formatter) {
    // 建不出来说明运行环境不认识这个时区名
    try {
      formatter = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
        timeZone,
        hourCycle: 'h23',
        era: 'short',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
      })
    }
    catch {
      throw new RangeError(`[xh] 运行环境不认识时区 ${JSON.stringify(timeZone)}`)
    }
    formatters.set(timeZone, formatter)
  }
  return formatter
}

/** 运行环境是否认得这个时区名。 */
export function isValidTimeZone(timeZone: string): boolean {
  // 能建出格式化器就算认识
  try {
    formatterFor(timeZone)
    return true
  }
  catch {
    return false
  }
}

/** 把别名归一为当前 Intl 实现返回的 IANA 标识；无效名称抛 RangeError。 */
export function canonicalizeTimeZone(timeZone: string): string {
  return formatterFor(timeZone).resolvedOptions().timeZone
}

let availableTimeZones: readonly string[] | undefined

/**
 * 当前运行环境支持的 IANA 时区，按名称排序并显式包含 UTC。
 * Intl.supportedValuesOf 不可用时抛错，调用方应提供自己的时区集合，不静默伪造不完整列表。
 */
export function getAvailableTimeZones(): readonly string[] {
  // 已经算过就直接用缓存
  if (availableTimeZones)
    return availableTimeZones
  // 运行环境没有时区列表接口：不伪造，抛错让调用方自备
  if (typeof Intl.supportedValuesOf !== 'function')
    throw new Error('[xh] 当前运行环境不支持 Intl.supportedValuesOf；请显式提供时区集合')
  const zones = Intl.supportedValuesOf('timeZone').filter(zone => zone !== 'UTC' && zone !== 'Etc/UTC')
  availableTimeZones = Object.freeze(['UTC', ...zones])
  return availableTimeZones
}

/** UTC 偏移量 → ISO 字符串；东正西负，零偏移写成 +00:00。 */
export function formatTimeZoneOffset(offsetMilliseconds: number): string {
  // 偏移量必须是整数毫秒
  if (!Number.isInteger(offsetMilliseconds))
    throw new RangeError(`[xh] UTC 偏移量必须是整数毫秒，收到 ${offsetMilliseconds}`)
  const sign = offsetMilliseconds < 0 ? '-' : '+'
  let rest = Math.abs(offsetMilliseconds)
  const hour = Math.floor(rest / MS_PER_HOUR)
  rest -= hour * MS_PER_HOUR
  const minute = Math.floor(rest / MS_PER_MINUTE)
  rest -= minute * MS_PER_MINUTE
  const second = Math.floor(rest / MS_PER_SECOND)
  const millisecond = rest - second * MS_PER_SECOND
  const pad = (value: number, length = 2): string => String(value).padStart(length, '0')
  const seconds = second || millisecond ? `:${pad(second)}${millisecond ? `.${pad(millisecond, 3)}` : ''}` : ''
  return `${sign}${pad(hour)}:${pad(minute)}${seconds}`
}

/** 是否 UTC 的两种写法。 */
function isUtc(timeZone: string): boolean {
  return timeZone === 'UTC' || timeZone === 'Etc/UTC'
}

/** 时间点在该时区的偏移量（毫秒，东正西负）。 */
function offsetAt(epochMs: number, timeZone: string): number {
  // UTC 偏移恒为 0，不必走格式化器
  if (isUtc(timeZone))
    return 0
  // Intl 只给到秒，毫秒位先截掉再比
  const base = epochMs - (((epochMs % MS_PER_SECOND) + MS_PER_SECOND) % MS_PER_SECOND)
  let year = 0
  let month = 1
  let day = 1
  let hour = 0
  let minute = 0
  let second = 0
  let bc = false
  // 把格式化出来的各部分填进年月日时分秒
  for (const part of formatterFor(timeZone).formatToParts(base)) {
    switch (part.type) {
      case 'year': year = Number(part.value)
        break
      case 'month': month = Number(part.value)
        break
      case 'day': day = Number(part.value)
        break
      case 'hour': hour = Number(part.value)
        break
      case 'minute': minute = Number(part.value)
        break
      case 'second': second = Number(part.value)
        break
      case 'era': bc = part.value === 'BC' || part.value === 'B'
        break
    }
  }
  // 公元前：era 给出的年是「公元前几年」，换成天文纪年（公元前 1 年 = 0 年）
  if (bc)
    year = 1 - year
  const wall = epochDayOf(year, month, day) * MS_PER_DAY + hour * MS_PER_HOUR + minute * MS_PER_MINUTE + second * MS_PER_SECOND
  // 把时区里读到的墙上时间当成 UTC，减去真实时刻，差就是偏移量
  return wall - base
}

/** 时间点所在时区的偏移量（毫秒，东正西负）；时区缺省为运行环境所在时区。 */
export function getTimeZoneOffset(instant: Date | number, timeZone: string = getLocalTimeZone()): number {
  return offsetAt(toEpochMs(instant), timeZone)
}

/** Date 或毫秒数 → 毫秒数；无效的 Date 抛 RangeError。 */
export function toEpochMs(instant: Date | number): number {
  const ms = typeof instant === 'number' ? instant : instant.getTime()
  // 时间点必须是有限数且在 Date 能表示的范围内
  if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15)
    throw new RangeError(`[xh] 时间点超出 Date 的范围：${String(instant)}`)
  return ms
}

/** 时间点 → 墙上时间（编码为毫秒）。 */
export function wallOf(epochMs: number, timeZone: string): number {
  return epochMs + offsetAt(epochMs, timeZone)
}

/**
 * 墙上时间 → 时间点。先按前后一天的两个偏移量各试一次：
 * 两个都对得上是重复的时间，都对不上是跳过的时间，按 disambiguation 取舍。
 */
export function instantOf(wall: number, timeZone: string, disambiguation: Disambiguation = 'compatible'): number {
  // UTC 没有偏移，墙上时间就是时间点
  if (isUtc(timeZone))
    return checkInstant(wall)
  // 取前后各一天的偏移量作候选：墙上时间附近若有跳变，两侧偏移量不同
  const before = offsetAt(wall - MS_PER_DAY, timeZone)
  const after = offsetAt(wall + MS_PER_DAY, timeZone)
  const candidates: number[] = []
  // 两侧偏移量相同（没有跳变）只试一次
  for (const offset of before === after ? [before] : [before, after]) {
    const instant = wall - offset
    // 反推回去偏移量仍然一致，这个候选才成立
    if (offsetAt(instant, timeZone) === offset)
      candidates.push(instant)
  }
  candidates.sort((a, b) => a - b)
  // 恰好一个候选：没有歧义
  if (candidates.length === 1)
    return checkInstant(candidates[0]!)
  // 歧义时间（出现两次或不存在）在严格模式下不接受
  if (disambiguation === 'reject')
    throw new RangeError(`[xh] 墙上时间 ${describeWall(wall)} 在时区 ${timeZone} 里${candidates.length ? '出现两次' : '不存在'}`)
  // 重复的时间：later 取后一个，其余（earlier / compatible）取前一个
  if (candidates.length === 2)
    return checkInstant(disambiguation === 'later' ? candidates[1]! : candidates[0]!)
  // 不存在的时间（春季跳过的那一小时）：earlier 往前推，其余（later / compatible）往后推
  // 跳过的时间：沿用跳变前的偏移量落在跳变之后，沿用跳变后的偏移量落在之前
  return checkInstant(disambiguation === 'earlier' ? wall - after : wall - before)
}

/** 校验时间点没超出 Date 的范围，返回原值。 */
function checkInstant(ms: number): number {
  // 超出范围
  if (Math.abs(ms) > 8.64e15)
    throw new RangeError('[xh] 时间点超出 Date 的范围')
  return ms
}

/** 墙上时间写成 YYYY-MM-DDTHH:mm，供报错信息用。 */
function describeWall(wall: number): string {
  const epochDay = Math.floor(wall / MS_PER_DAY)
  const [year, month, day] = civilOf(epochDay)
  const ms = wall - epochDay * MS_PER_DAY
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${year}-${pad(month)}-${pad(day)}T${pad(Math.floor(ms / MS_PER_HOUR))}:${pad(Math.floor(ms / MS_PER_MINUTE) % 60)}`
}
