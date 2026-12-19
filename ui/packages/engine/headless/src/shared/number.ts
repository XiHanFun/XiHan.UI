/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 数值处理的纯函数：不碰 DOM、不认识状态机。

/** 空串与纯空白视为"没有值"，返回 NaN；不合法的输入同样是 NaN。 */
export function parseValue(raw: string): number {
  const trimmed = raw.trim()
  // 空串或纯空白：没有值，按 NaN
  if (trimmed === '')
    return Number.NaN
  // Number() 而非 parseFloat：'12abc' 该判为非法，parseFloat 会截成 12
  return Number(trimmed)
}

/** 这串文字能不能读成有限数。 */
export function isValidValue(raw: string): boolean {
  return Number.isFinite(parseValue(raw))
}

/**
 * 显示串与数之间的换算。两边都缺省时走 parseValue / String，即原来的行为。
 *
 * 两个方向要互逆：format 出来的串必须能被 parse 读回同一个数，否则加减一步就会漂。
 */
export interface NumberCodec {
  /** 显示串 → 数。读不出数就返回 NaN（等同于"这一格还没有值"）。 */
  parse?: (text: string) => number
  /** 数 → 显示串。只在组件自己改写显示时用（步进、取端点、失焦规范化）。 */
  format?: (value: number) => string
}

/** 按 codec 把显示串读成数；作者的 parse 返回了非数时按 NaN 处理，不让它污染后续计算。 */
export function decodeNumber(raw: string, codec?: NumberCodec): number {
  // 作者没给 parse：走默认解析
  if (!codec?.parse)
    return parseValue(raw)
  const n = codec.parse(raw)
  return typeof n === 'number' ? n : Number.NaN
}

/** 按 codec 把数写成显示串；作者的 format 返回了非串时退回 String(value)。 */
export function encodeNumber(value: number, codec?: NumberCodec): string {
  // 作者没给 format：直接转成字符串
  if (!codec?.format)
    return String(value)
  const s = codec.format(value)
  return typeof s === 'string' ? s : String(value)
}

/**
 * 夹进区间，两端都可不给。区间颠倒（下界高过上界）时看 value 落在哪一侧：低于下界取下界，否则取上界——
 * 多滑块整组归位挤满时靠这一条把后面的滑块停在区间上端，不越出去。
 */
export function clamp(value: number, min?: number, max?: number): number {
  // 先比下界再比上界，两端都不越界就原样返回
  if (min != null && value < min)
    return min
  if (max != null && value > max)
    return max
  return value
}

/**
 * 外来的整数选项归一：缺省或非有限值取 fallback（fallback 原样给出，不再夹），小数截掉，再夹进 [min, max]；
 * 哪一端不给就不限。条数、页长、精度、外边距这类「至少 0 / 至少 1」的选项都走这一条。
 */
export function toInteger(value: number | undefined, o: { fallback: number, min?: number, max?: number }): number {
  // 没给或不是有限数：取 fallback，原样给出不再夹
  if (value == null || !Number.isFinite(value))
    return o.fallback
  return clamp(Math.trunc(value), o.min, o.max)
}

/**
 * 把盒的位置夹进可用范围。区间颠倒（盒比可用空间还大）时一律取下界：起始缘留在范围里，
 * 标题栏、把手这些起始一侧的东西够得着。
 */
export function clampToBounds(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max))
}

/** 夹进 [0, 1]；非有限值按 0。 */
export function clamp01(value: number): number {
  // 非有限值按 0
  if (!Number.isFinite(value))
    return 0
  return Math.min(Math.max(value, 0), 1)
}

/** 四舍五入到小数点后 digits 位，交给样式与读屏的数不带一长串浮点尾巴。 */
export function roundTo(value: number, digits: number): number {
  const scale = 10 ** digits
  return Math.round(value * scale) / scale
}

/** 比例写成 CSS 百分比，缺省保留两位小数：0.12345 → '12.35%'。 */
export function cssPercent(ratio: number, digits = 2): string {
  return `${Math.round(ratio * 10 ** (digits + 2)) / 10 ** digits}%`
}

/** 像素写成 CSS 长度，缺省保留两位小数。 */
export function cssPx(value: number, digits = 2): string {
  return `${roundTo(value, digits)}px`
}

/** 整数左侧补零到 width 位，缺省两位：7 → '07'。 */
export function padInteger(value: number, width = 2): string {
  return String(value).padStart(width, '0')
}

/** 有限数原样返回；没给、NaN 与正负无穷取 fallback。 */
export function finiteOr<F>(value: number | null | undefined, fallback: F): number | F {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/** 有限的正数原样返回；没给、0、负数、NaN 与正负无穷取 fallback（时长、间隔、尺寸这类只认正数的量）。 */
export function positiveOr<F>(value: number | null | undefined, fallback: F): number | F {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
}

/**
 * 把外来的下标收成数组里真实存在的位置。
 * 小数取整、非有限值按 0，越界夹到两端；长度为 0 时给 0。
 * 不收的话 `out[index] = x` 会把数组撑长并在中间凿出空洞。
 */
export function clampIndex(index: number, length: number): number {
  // 空数组：下标只能落在 0
  if (length <= 0)
    return 0
  const whole = Number.isFinite(index) ? Math.trunc(index) : 0
  return Math.min(Math.max(whole, 0), length - 1)
}

/** 把任意来路的页码夹进 [1, totalPages]；下界恒为 1，总页数为 0 时上界也取 1。 */
export function clampPage(page: number | undefined, totalPages: number): number {
  const max = Math.max(1, Math.trunc(totalPages))
  // 没给页码或不是有限数：回第 1 页
  if (page == null || !Number.isFinite(page))
    return 1
  return Math.min(Math.max(Math.trunc(page), 1), max)
}

/** 步进后消掉浮点尾巴：按步长与基准里最长的小数位数回舍。 */
export function snapDecimals(value: number, ...refs: number[]): number {
  const digits = Math.max(...refs.map(decimalsOf), 0)
  // 没有小数位：不用回舍
  if (digits === 0)
    return value
  return Number(value.toFixed(Math.min(digits, 20)))
}

/** 一个数的小数位数；科学计数法（1e-7）要把指数位算进去。 */
function decimalsOf(n: number): number {
  // 非有限数：按 0 位
  if (!Number.isFinite(n))
    return 0
  // 科学计数法（1e-7）在字符串里没有小数点，取指数位
  const s = String(n)
  const exp = s.match(/e-(\d+)$/i)
  // 科学计数法：指数位加上尾数里的小数位
  if (exp)
    return Number(exp[1]) + (s.split('e')[0]?.split('.')[1]?.length ?? 0)
  return s.split('.')[1]?.length ?? 0
}

export interface StepOptions extends NumberCodec {
  min?: number
  max?: number
  step: number
}

/** 从当前串走一步；空串或非法串时从 min（没有 min 则从 0）起步。 */
export function stepValue(raw: string, direction: 1 | -1, o: StepOptions): number {
  const current = decodeNumber(raw, o)
  const base = Number.isFinite(current) ? current : (o.min ?? 0)
  // 起步那一下不叠步长，空框按 ArrowUp 停在 min 本身
  const next = Number.isFinite(current) ? base + direction * o.step : base
  return clamp(snapDecimals(next, o.step, base), o.min, o.max)
}

/**
 * 展示用的规范化：把 12.50 收成 12.5、把越界值拉回区间；空串与非法串原样留给作者。
 * 给了 codec 时这一步同时是"补格式"的时机——用户手打的 1234 在此变回 1,234。
 */
export function normalizeValue(raw: string, o: { min?: number, max?: number } & NumberCodec): string {
  const n = decodeNumber(raw, o)
  // 空串或非法串：原样留给作者
  if (!Number.isFinite(n))
    return raw
  return encodeNumber(clamp(n, o.min, o.max), o)
}
