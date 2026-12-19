/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// Intl 格式化器按「语言 + 选项」复用。

// 构造一个格式化器要好几毫秒，而连接层每次按键、补间每帧、相对时间每次刷新都要格式化。
// 每类一张表，上限 256 份，满了丢最早放进去的那份：语言或选项由数据驱动时表也不会一直长。
// 构造失败（语言标记、时区或选项不合法）照样抛，失败的不进表；要退回别的写法由调用方包一层。

const LIMIT = 256

type Locales = string | readonly string[] | undefined

/** 值为 undefined 的选项与没写同义（Intl 也这样看），键里不出现；其余按键名排序，写法次序不影响命中。 */
function keyOf(locales: Locales, options: object | undefined): string {
  const entries = options === undefined
    ? []
    : Object.entries(options)
        .filter(([, value]) => value !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return JSON.stringify([locales ?? null, entries])
}

/** 查表命中就复用，没有就创建并存入；表满了先淘汰最早放进去的一项。 */
function remember<F>(table: Map<string, F>, key: string, make: () => F): F {
  let hit = table.get(key)
  // 还没缓存：创建
  if (hit === undefined) {
    hit = make()
    // 缓存已满：淘汰最早放入的一项
    if (table.size >= LIMIT)
      table.delete(table.keys().next().value!)
    table.set(key, hit)
  }
  return hit
}

const dateTimeFormats = new Map<string, Intl.DateTimeFormat>()
const numberFormats = new Map<string, Intl.NumberFormat>()
const relativeTimeFormats = new Map<string, Intl.RelativeTimeFormat>()

/** 取（或建）一个 Intl.DateTimeFormat。 */
export function cachedDateTimeFormat(locales?: Locales, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return remember(dateTimeFormats, keyOf(locales, options), () => new Intl.DateTimeFormat(locales as string | string[] | undefined, options))
}

/** 取（或建）一个 Intl.NumberFormat。 */
export function cachedNumberFormat(locales?: Locales, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  return remember(numberFormats, keyOf(locales, options), () => new Intl.NumberFormat(locales as string | string[] | undefined, options))
}

/** 取（或建）一个 Intl.RelativeTimeFormat。 */
export function cachedRelativeTimeFormat(locales?: Locales, options?: Intl.RelativeTimeFormatOptions): Intl.RelativeTimeFormat {
  return remember(relativeTimeFormats, keyOf(locales, options), () => new Intl.RelativeTimeFormat(locales as string | string[] | undefined, options))
}
