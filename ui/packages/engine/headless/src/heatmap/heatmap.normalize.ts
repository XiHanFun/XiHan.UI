/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/** 作者声明的数字身份：缺省、空串或非有限值都视为未声明。 */
export function normalizeHeatmapNumber(value: number | string | null | undefined): number | undefined {
  // 没写或是空串：视为未声明
  if (value == null || value === '')
    return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

/** 作者声明的字符串身份：缺省与空串视为未声明，其余值稳定转成字符串。 */
export function normalizeHeatmapString(value: number | string | null | undefined): string | undefined {
  // 没写或是空串：视为未声明
  if (value == null || value === '')
    return undefined
  return String(value)
}
