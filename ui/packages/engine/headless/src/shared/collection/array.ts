/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/** 数组按元素严格逐位比较；受控值每次归一成新数组时避免引用误判。 */
export function sameArray<T>(a: readonly T[], b: readonly T[] | undefined): boolean {
  return b !== undefined && a.length === b.length && a.every((value, index) => value === b[index])
}

/** 有就去掉、没有就加上：加上的那一项排在最后，其余保留原来的先后。 */
export function toggleArrayValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter(one => one !== value) : [...values, value]
}

/** 裸值归一为单元素数组；null 是显式空集合，undefined 保留非受控语义。 */
export function toArray<T>(value: T | readonly T[] | null | undefined): T[] | undefined {
  // undefined：非受控，原样表示没给
  if (value === undefined)
    return undefined
  // null：显式的空集合
  if (value === null)
    return []
  return Array.isArray(value) ? [...value] : [value as T]
}

/** 集合值去重并保留首次出现顺序。 */
export function uniqueArray<T>(values: readonly T[]): T[] {
  return [...new Set(values)]
}

/** 选中集归一：多选去重并保留先后，单选只留第一项。 */
export function normalizeSelectionValues(next: readonly string[], multiple: boolean): string[] {
  return multiple ? uniqueArray(next) : next.slice(0, 1)
}
