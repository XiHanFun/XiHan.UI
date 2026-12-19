/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/** 可比较的键：数值、字符串、日期（日期按 valueOf 比较）。 */
export type Comparable = number | string | Date

/** 升序比较；两者不可比（含 NaN）时返回 NaN。 */
export function ascending(a: Comparable, b: Comparable): number {
  const x = a instanceof Date ? a.valueOf() : a
  const y = b instanceof Date ? b.valueOf() : b
  // 能直接比出先后就返回 -1 / 1；相等或不可比（含 NaN）落到下面判断
  if (x < y)
    return -1
  // 大于
  if (x > y)
    return 1
  return x === y ? 0 : Number.NaN
}

/** 在按键升序排列的数组里二分查找；`lo` / `hi` 限定查找区间 [lo, hi)。 */
export type Bisect<T, K> = (array: readonly T[], target: K, lo?: number, hi?: number) => number

export interface Bisector<T, K> {
  /** 第一个键不小于 target 的位置（插入 target 后它排在相等者之前）。 */
  readonly left: Bisect<T, K>
  /** 第一个键大于 target 的位置（插入 target 后它排在相等者之后）。 */
  readonly right: Bisect<T, K>
  /** 键离 target 最近的位置；距离相等取前一个。只对数值与日期键有意义。 */
  readonly center: Bisect<T, K>
}

/** 按 key 取键的二分查找器。数组必须已按同一个键升序排列。 */
export function bisector<T, K extends Comparable>(key: (d: T) => K): Bisector<T, K> {
  // 左二分：返回第一个不小于 target 的位置，相同的项都排在它右边
  function left(array: readonly T[], target: K, lo = 0, hi = array.length): number {
    let low = lo
    let high = hi
    // 在 [low, high) 内收窄
    while (low < high) {
      const mid = (low + high) >>> 1
      // 中点的键比目标小：目标在右半，丢掉左半；否则丢掉右半
      if (ascending(key(array[mid] as T), target) < 0)
        low = mid + 1
      else
        high = mid
    }
    return low
  }

  // 右二分：返回第一个大于 target 的位置，相同的项都排在它左边
  function right(array: readonly T[], target: K, lo = 0, hi = array.length): number {
    let low = lo
    let high = hi
    // 在 [low, high) 内收窄
    while (low < high) {
      const mid = (low + high) >>> 1
      // 中点的键不大于目标：目标在右半
      if (ascending(key(array[mid] as T), target) <= 0)
        low = mid + 1
      else
        high = mid
    }
    return low
  }

  // 取最接近目标的项的位置：先用左二分找到插入点，再比它与前一项哪个更近
  function center(array: readonly T[], target: K, lo = 0, hi = array.length): number {
    const i = left(array, target, lo, hi)
    // 目标比起点还靠前：取起点
    if (i <= lo)
      return lo
    // 目标比终点还靠后：取最后一项
    if (i >= hi)
      return hi - 1
    const t = Number(target instanceof Date ? target.valueOf() : target)
    const before = Number(key(array[i - 1] as T).valueOf())
    const after = Number(key(array[i] as T).valueOf())
    return t - before <= after - t ? i - 1 : i
  }

  return Object.freeze({ left, right, center })
}
