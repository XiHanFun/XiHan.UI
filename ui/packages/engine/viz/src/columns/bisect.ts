/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 有序数值列上的二分：拾取、按窗口取可见区间都靠它，一次 O(log n)。

/** 升序列在 [lo, hi) 里第一个不小于 value 的下标；都小于时为 hi。 */
export function bisectLeft(column: ArrayLike<number>, value: number, lo = 0, hi = column.length): number {
  let a = Math.max(0, lo)
  let b = Math.min(column.length, hi)
  // 二分收窄 [a, b)
  while (a < b) {
    const mid = (a + b) >>> 1
    // 中点比目标小：目标在右半，丢掉左半
    if ((column[mid] as number) < value)
      a = mid + 1
    else
      b = mid
  }
  return a
}

/** 升序列在 [lo, hi) 里第一个大于 value 的下标；都不大于时为 hi。 */
export function bisectRight(column: ArrayLike<number>, value: number, lo = 0, hi = column.length): number {
  let a = Math.max(0, lo)
  let b = Math.min(column.length, hi)
  // 二分收窄 [a, b)
  while (a < b) {
    const mid = (a + b) >>> 1
    // 中点不大于目标：目标在右半，丢掉左半
    if ((column[mid] as number) <= value)
      a = mid + 1
    else
      b = mid
  }
  return a
}

/** 升序列在 [lo, hi) 里离 value 最近的下标；距离相同取靠前的；区间为空时为 −1。 */
export function nearestIndex(column: ArrayLike<number>, value: number, lo = 0, hi = column.length): number {
  const a = Math.max(0, lo)
  const b = Math.min(column.length, hi)
  // 区间为空、或目标是 NaN：没有最近项
  if (a >= b || Number.isNaN(value))
    return -1
  const i = bisectLeft(column, value, a, b)
  // 目标不大于区间首项：取首项
  if (i <= a)
    return a
  // 目标比区间末项还大：取末项
  if (i >= b)
    return b - 1
  return value - (column[i - 1] as number) <= (column[i] as number) - value ? i - 1 : i
}

/** [from, to) 是否不减；遇到 NaN 算不是。 */
export function isAscending(column: ArrayLike<number>, from = 0, to = column.length): boolean {
  const a = Math.max(0, from)
  const b = Math.min(column.length, to)
  // 逐项检查
  for (let i = a; i < b; i++) {
    const v = column[i] as number
    // 遇到 NaN，或比前一项小：不是升序
    if (Number.isNaN(v) || (i > a && v < (column[i - 1] as number)))
      return false
  }
  return true
}
