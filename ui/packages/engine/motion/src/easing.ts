/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 缓动曲线：CSS 侧的 cubic-bezier 字符串，与 JS 侧同名的采样函数。
// 与 tokens primitive 的 ease.* 同值的各条，真源是令牌，由门禁逐条比对；没有令牌对应的几条在门禁里登记理由。

/** 命名缓动的 cubic-bezier 字符串，供 JS 动画引用。 */
export const easing = {
  linear: 'linear',
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  emphasized: 'cubic-bezier(0.3, 0, 0, 1)',
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  outStrong: 'cubic-bezier(0.23, 1, 0.32, 1)',
  outFluid: 'cubic-bezier(0.32, 0.72, 0, 1)',
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  outBack: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  sineInOut: 'cubic-bezier(0.37, 0, 0.63, 1)',
} as const

export type EasingName = keyof typeof easing

/** 归一化进度的映射：入参与出参都以 [0,1] 为定义域，出参允许越界（弹簧会过冲）。 */
export type EasingFunction = (t: number) => number

/** 反解 cubic-bezier 参数的数值设置：牛顿迭代次数与可用的最小斜率、收敛精度、二分迭代次数。 */
const NEWTON_ITERATIONS = 8
const NEWTON_MIN_SLOPE = 1e-3
const SUBDIVISION_EPSILON = 1e-7
const SUBDIVISION_ITERATIONS = 12

/** 把一维贝塞尔控制点 (0, a, b, 1) 化成三次多项式系数：x(t) = ((A·t + B)·t + C)·t。 */
function coefficients(a: number, b: number): [number, number, number] {
  const c = 3 * a
  const bb = 3 * (b - a) - c
  return [1 - c - bb, bb, c]
}

/** 按多项式系数求 t 处的值。 */
function sample(t: number, [a, b, c]: [number, number, number]): number {
  return ((a * t + b) * t + c) * t
}

/** 多项式在 t 处的导数。 */
function slope(t: number, [a, b, c]: [number, number, number]): number {
  return (3 * a * t + 2 * b) * t + c
}

/** 非有限数按 0。 */
function finite(value: number): number {
  return Number.isFinite(value) ? value : 0
}

/** 进度钳制到 [0,1]；NaN 按 0，正无穷按 1。 */
function clampProgress(t: number): number {
  // 达到或超过 1 都按 1；不大于 0 与 NaN 都按 0
  if (t >= 1)
    return 1
  return t > 0 ? t : 0
}

const IDENTITY: EasingFunction = clampProgress

/**
 * 构造 cubic-bezier 缓动函数。x 分量钳制到 [0,1]，y 分量不钳制。
 *
 * 给定 x 反解参数 t 用牛顿迭代；导数过小时退回二分，避免在平段上除以近零斜率。
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction {
  const cx1 = Math.min(1, Math.max(0, finite(x1)))
  const cx2 = Math.min(1, Math.max(0, finite(x2)))
  const cy1 = finite(y1)
  const cy2 = finite(y2)

  // 两个控制点都落在对角线上：曲线就是匀速，直接给恒等函数
  if (cx1 === cy1 && cx2 === cy2)
    return IDENTITY

  const xc = coefficients(cx1, cx2)
  const yc = coefficients(cy1, cy2)

  // 已知 x 反解曲线参数 t：先牛顿迭代，斜率太小再改用二分。
  function solve(x: number): number {
    let t = x
    // 牛顿迭代
    for (let i = 0; i < NEWTON_ITERATIONS; i++) {
      const d = slope(t, xc)
      // 斜率几乎为 0（曲线平段）：牛顿法不稳，跳出去改用二分
      if (Math.abs(d) < NEWTON_MIN_SLOPE)
        break
      const error = sample(t, xc) - x
      // 误差已够小：收敛
      if (Math.abs(error) < SUBDIVISION_EPSILON)
        return t
      t -= error / d
    }
    let lo = 0
    let hi = 1
    t = x
    // 二分兜底：x(t) 偏大说明 t 太大，缩上界，否则抬下界
    for (let i = 0; i < SUBDIVISION_ITERATIONS; i++) {
      const error = sample(t, xc) - x
      // 误差已够小：停
      if (Math.abs(error) < SUBDIVISION_EPSILON)
        break
      // 当前 t 对应的 x 比目标大：解在左半
      if (error > 0)
        hi = t
      else lo = t
      t = (lo + hi) / 2
    }
    return t
  }

  return (t) => {
    const progress = clampProgress(t)
    // 两端点不用求解，直接返回，避免浮点误差
    if (progress === 0 || progress === 1)
      return progress
    return sample(solve(progress), yc)
  }
}

/** CSS 的 <number>：可带符号、小数与指数。 */
const NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/
/** CSS 的 <integer>：可带符号，不带小数点与指数。 */
const INTEGER = /^[+-]?\d+$/

/** 把文本按 CSS 数字解析，不是数字返回 `null`。 */
function parseNumber(text: string): number | null {
  return NUMBER.test(text) ? Number(text) : null
}

/** 把 `50%` 这类百分比解析成 0.5，不是百分比返回 `null`。 */
function parsePercent(text: string): number | null {
  // 没有百分号
  if (!text.endsWith('%'))
    return null
  const value = parseNumber(text.slice(0, -1))
  return value === null ? null : value / 100
}

/** CSS 缓动关键字的控制点，取值与 CSS 规范一致。 */
const CSS_BEZIER_KEYWORDS: ReadonlyMap<string, readonly [number, number, number, number]> = new Map([
  ['ease', [0.25, 0.1, 0.25, 1]],
  ['ease-in', [0.42, 0, 1, 1]],
  ['ease-out', [0, 0, 0.58, 1]],
  ['ease-in-out', [0.42, 0, 0.58, 1]],
])

type StepPosition = 'jump-start' | 'jump-end' | 'jump-none' | 'jump-both'

/** steps() 的位置词；start / end 是 jump-start / jump-end 的别名。 */
const STEP_POSITIONS: ReadonlyMap<string, StepPosition> = new Map([
  ['jump-start', 'jump-start'],
  ['jump-end', 'jump-end'],
  ['jump-none', 'jump-none'],
  ['jump-both', 'jump-both'],
  ['start', 'jump-start'],
  ['end', 'jump-end'],
])

/** 阶跃缓动：count 段，position 决定起点与终点各算不算一跳。 */
function stepsEasing(count: number, position: StepPosition): EasingFunction {
  const jumps = position === 'jump-none' ? count - 1 : position === 'jump-both' ? count + 1 : count
  const leading = position === 'jump-start' || position === 'jump-both' ? 1 : 0
  return (t) => {
    const step = Math.floor(clampProgress(t) * count) + leading
    return Math.min(step, jumps) / jumps
  }
}

/** `cubic-bezier(x1, y1, x2, y2)` 的参数：四个数，两个 x 分量在 [0,1] 内。 */
function parseCubicBezierArgs(args: string[]): EasingFunction | null {
  // 必须正好四个参数
  if (args.length !== 4)
    return null
  const [x1, y1, x2, y2] = args.map(parseNumber)
  // 任一参数不是数字
  if (x1 == null || y1 == null || x2 == null || y2 == null)
    return null
  // 两个 x 分量必须在 0 到 1 之间
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1)
    return null
  return cubicBezier(x1, y1, x2, y2)
}

/** `steps(<integer>[, <step-position>])` 的参数。 */
function parseStepsArgs(args: string[]): EasingFunction | null {
  // 一到两个参数，第一个必须是整数（段数）
  if (args.length < 1 || args.length > 2 || !INTEGER.test(args[0]!))
    return null
  const count = Number(args[0])
  // 没写位置词时取 `jump-end`
  const position = args.length === 2 ? STEP_POSITIONS.get(args[1]!) : 'jump-end'
  // 位置词不认识，或段数太少（`jump-none` 至少 2 段，其余至少 1 段）
  if (position === undefined || count < (position === 'jump-none' ? 2 : 1))
    return null
  return stepsEasing(count, position)
}

interface LinearPoint {
  input: number
  output: number
}

/**
 * `linear(...)` 的参数：至少两个停靠点，每个停靠点一个输出值，前后可带一到两个百分比输入位。
 *
 * 缺了输入位的：首个取 0，末个取 1，中间的在前后已知输入位之间等分；
 * 输入位比前面最大的还小时抬到前面最大的那个，保证单调。
 */
function parseLinearArgs(args: string[]): EasingFunction | null {
  // 至少要两个停靠点
  if (args.length < 2)
    return null
  const draft: Array<{ input: number | null, output: number }> = []
  let largest = Number.NEGATIVE_INFINITY
  // 逐个解析停靠点：写法是「输出值」加零到两个百分比输入位，输出值在最前或最后
  for (const [index, stop] of args.entries()) {
    const parts = stop.split(/\s+/)
    // 一个停靠点最多一个输出值加两个输入位
    if (parts.length > 3)
      return null
    // 输出值写在最前或最后，百分比挨在一起
    const at = NUMBER.test(parts[0]!) ? 0 : parts.length - 1
    const output = parseNumber(parts[at]!)
    const inputs = parts.filter((_, i) => i !== at).map(parsePercent)
    // 输出值或输入位解析失败
    if (output === null || inputs.includes(null))
      return null
    // 写了输入位：每个输入位生成一个点，输入位取不小于前面最大值的那个，保证单调
    if (inputs.length > 0) {
      for (const input of inputs as number[]) {
        largest = Math.max(input, largest)
        draft.push({ input: largest, output })
      }
    }
    // 第一个停靠点没写输入位：取 0
    else if (index === 0) {
      largest = 0
      draft.push({ input: 0, output })
    }
    // 最后一个停靠点没写输入位：取 1（不小于前面最大值）
    else if (index === args.length - 1) {
      largest = Math.max(1, largest)
      draft.push({ input: largest, output })
    }
    // 中间的停靠点没写输入位：先留空，下面按前后已知的输入位等分
    else {
      draft.push({ input: null, output })
    }
  }

  // 把留空的输入位补上：在前一个已定的点与后一个有输入位的点之间等分
  const points: LinearPoint[] = []
  // 逐个停靠点
  for (const [index, point] of draft.entries()) {
    // 已有输入位：原样放入
    if (point.input !== null) {
      points.push({ input: point.input, output: point.output })
      continue
    }
    const before = points[index - 1]!
    const after = draft.findIndex((next, i) => i > index && next.input !== null)
    const span = after - (index - 1)
    points.push({ input: before.input + (draft[after]!.input! - before.input) / span, output: point.output })
  }

  // 求值：找到输入位不大于 x 的最后一个点，在它与下一个点之间线性插值
  return (t) => {
    const x = clampProgress(t)
    let a = 0
    // 取输入位不大于 x 的最后一个点
    for (const [index, point] of points.entries()) {
      if (point.input <= x)
        a = index
    }
    // x 正好落在最后一个点：退一格，用最后一段
    if (a === points.length - 1)
      a -= 1
    const from = points[a]!
    const to = points[a + 1]!
    // 两点输入位相同（垂直跳变）：取后一点的输出，避免除零
    if (from.input === to.input)
      return to.output
    return from.output + (x - from.input) / (to.input - from.input) * (to.output - from.output)
  }
}

/** 按 CSS 缓动函数的语法解释一段文本，认不出返回 null。关键字与函数名不分大小写。 */
function parseCssEasing(text: string): EasingFunction | null {
  const value = text.trim().toLowerCase()
  // 关键字 `linear`：匀速
  if (value === 'linear')
    return IDENTITY
  const keyword = CSS_BEZIER_KEYWORDS.get(value)
  // `ease` 等四个 cubic-bezier 关键字
  if (keyword !== undefined)
    return cubicBezier(keyword[0], keyword[1], keyword[2], keyword[3])
  // `step-start`：第一刻就跳到终点
  if (value === 'step-start')
    return stepsEasing(1, 'jump-start')
  // `step-end`：最后一刻才跳到终点
  if (value === 'step-end')
    return stepsEasing(1, 'jump-end')

  const call = /^([a-z-]+)\(([^()]*)\)$/.exec(value)
  // 不是 `名字(参数)` 的函数写法
  if (call === null)
    return null
  const args = call[2]!.split(',').map(arg => arg.trim())
  // 按函数名分派到各自的参数解析
  switch (call[1]) {
    case 'cubic-bezier':
      return parseCubicBezierArgs(args)
    case 'steps':
      return parseStepsArgs(args)
    case 'linear':
      return parseLinearArgs(args)
    default:
      return null
  }
}

const cache = new Map<string, EasingFunction>()

/**
 * 把缓动的几种写法统一成函数：命名缓动、CSS 缓动函数串、或函数本身；缺省为线性。
 *
 * CSS 串按 CSS 缓动函数的语法与取值解释：`linear`、`ease` / `ease-in` / `ease-out` / `ease-in-out`、
 * `step-start` / `step-end`、`cubic-bezier()`、`steps()`、`linear()`，写法不合 CSS 的一律不认。
 * 写法可能来自 DOM 特性、元素的计算样式或配置，认不出时抛 TypeError：
 * 拼错的名字若悄悄按匀速播放，比报错更难察觉。
 */
export function resolveEasing(value: EasingName | EasingFunction | string | undefined): EasingFunction {
  // 本身就是函数：原样用
  if (typeof value === 'function')
    return value
  // 没给：匀速
  if (value === undefined)
    return IDENTITY
  // 既不是函数也不是字符串：用法错误
  if (typeof value !== 'string')
    throw new TypeError(`[resolveEasing] 缓动须是名字、CSS 缓动函数串或函数，拿到的是 ${String(value)}`)

  // 命名缓动先换成它的 CSS 串，其余当作 CSS 串直接解析
  const text = Object.hasOwn(easing, value) ? easing[value as EasingName] : value
  const cached = cache.get(text)
  // 解析过的写法走缓存
  if (cached !== undefined)
    return cached

  const fn = parseCssEasing(text)
  // 认不出的写法抛错，不静默当匀速
  if (fn === null) {
    throw new TypeError(`[resolveEasing] 认不出缓动写法「${text}」。可用：命名缓动 ${Object.keys(easing).join(' / ')}，`
      + `或 CSS 缓动函数 linear / ease / ease-in / ease-out / ease-in-out / step-start / step-end / cubic-bezier() / steps() / linear()`)
  }
  cache.set(text, fn)
  return fn
}

/** 在 [0,1] 上等距采样，产出 CSS `linear()` 缓动串。samples 会被钳制到 [2,100]。 */
export function toLinearEasing(fn: EasingFunction, samples = 24): string {
  const count = Math.min(100, Math.max(2, Math.trunc(Number.isFinite(samples) ? samples : 24)))
  const values: string[] = []
  // 等距取 count 个点，非有限值按 0，输出最多保留四位小数并去掉末尾的 0
  for (let i = 0; i < count; i++) {
    const value = fn(i / (count - 1))
    values.push((Number.isFinite(value) ? value : 0).toFixed(4).replace(/\.?0+$/, ''))
  }
  return `linear(${values.join(', ')})`
}
