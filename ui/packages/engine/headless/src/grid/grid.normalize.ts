/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/** Grid 逐档声明允许出现的固定键。 */
export const GRID_TIER_NAMES = ['base', 'sm', 'md', 'lg', 'xl'] as const

export type GridTierName = typeof GRID_TIER_NAMES[number]
export type GridTierInput = number | string | Readonly<Partial<Record<GridTierName, number | string | null | undefined>>>
export type NormalizedGridTier = number | Partial<Record<GridTierName, number>>

/** 单值行列数归一；空值表示未声明，非法数字同样让位给 connect 缺省。 */
export function normalizeGridCount(value: number | string | null | undefined): number | undefined {
  // 没声明（空值或空串）：交给 connect 的缺省
  if (value == null || value === '')
    return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

/**
 * 把单值、逐档对象或 JSON 对象声明归一成 connect 可消费的数字结构。
 * 非法 JSON、数组、非有限值与未知键都不进入结果。
 */
export function normalizeGridTier(value: GridTierInput | null | undefined): NormalizedGridTier | undefined {
  // 没声明：同上
  if (value == null || value === '')
    return undefined
  let source: unknown = value
  // 以 { 开头的字符串当作 JSON 对象解析
  if (typeof source === 'string' && source.trimStart().startsWith('{')) {
    // 解析失败：当作没声明
    try {
      source = JSON.parse(source)
    }
    catch {
      return undefined
    }
  }
  // 数组不是合法的声明
  if (Array.isArray(source))
    return undefined
  // 不是对象就是单值：按数字解析
  if (source === null || typeof source !== 'object')
    return normalizeGridCount(source as number | string)

  const out: Partial<Record<GridTierName, number>> = {}
  // 只认已知的档名；值要是数字或数字串、解析成有限数才收
  for (const name of GRID_TIER_NAMES) {
    const raw = (source as Record<string, unknown>)[name]
    if (typeof raw !== 'number' && typeof raw !== 'string')
      continue
    const parsed = normalizeGridCount(raw)
    if (parsed !== undefined)
      out[name] = parsed
  }
  return out
}
