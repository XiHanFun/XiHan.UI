/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 聚合函数：SUM、AVG、COUNT、MIN、MAX。
import type { ExprValue } from '../value'
import type { FunctionEntry, Runtime } from './entry'
import { ExprDate } from '../date'
import { add, divide, ExprNumber, numberFromInteger, ZERO } from '../decimal'
import { Fault } from '../issues'
import { builtin } from './entry'
import { forEachLeaf, typeMismatch } from './helpers'

/** 对全部实参（列表展开、空值跳过）求和，返回总和与参与的个数；遇到非数字或溢出时返回故障。 */
function sum(args: readonly ExprValue[], runtime: Runtime): { total: ExprNumber, count: number } | Fault {
  let total = ZERO
  let count = 0
  const failed = forEachLeaf(args, runtime, (value, index) => {
    // 只接受数字
    if (!(value instanceof ExprNumber))
      return typeMismatch(index, value)
    const next = add(total, value)
    // 累加溢出：上抛
    if (next instanceof Fault)
      return next
    total = next
    count += 1
    return undefined
  })
  return failed ?? { total, count }
}

/** 求最小 / 最大：`direction` 为 -1 取最小、1 取最大，数字、日期、字符串各自比较，不能混比。 */
/* @__NO_SIDE_EFFECTS__ */
function extreme(name: string, direction: 1 | -1): FunctionEntry {
  return builtin(name, ['value'], 1, null, (args, runtime) => {
    let best: ExprNumber | ExprDate | string | null = null
    const failed = forEachLeaf(args, runtime, (value, index) => {
      // 第一个非空值：必须是可比较的类型，直接作为当前最值
      if (best === null) {
        if (!(value instanceof ExprNumber) && !(value instanceof ExprDate) && typeof value !== 'string')
          return typeMismatch(index, value)
        best = value
        return undefined
      }
      let order: number
      // 后续值只能与当前最值同类型比较，类型不同报类型不符
      if (best instanceof ExprNumber && value instanceof ExprNumber)
        order = value.compare(best)
      else if (best instanceof ExprDate && value instanceof ExprDate)
        order = value.compare(best)
      else if (typeof best === 'string' && typeof value === 'string')
        order = value < best ? -1 : value > best ? 1 : 0
      else
        return typeMismatch(index, value)
      // 比较结果与方向一致（求最小时更小、求最大时更大）才替换
      if (order === direction)
        best = value
      return undefined
    })
    return failed ?? best
  })
}

/** 聚合函数：实参里的列表递归展开，`null` 跳过。 */
export const AGGREGATE_FUNCTIONS: readonly FunctionEntry[] = [
  builtin('SUM', ['value'], 1, null, (args, runtime) => {
    const result = sum(args, runtime)
    return result instanceof Fault ? result : result.total
  }),
  builtin('AVG', ['value'], 1, null, (args, runtime) => {
    const result = sum(args, runtime)
    // 求和失败：上抛
    if (result instanceof Fault)
      return result
    return result.count === 0 ? null : divide(result.total, numberFromInteger(result.count))
  }),
  builtin('COUNT', ['value'], 1, null, (args, runtime) => {
    let count = 0
    const failed = forEachLeaf(args, runtime, () => {
      count += 1
      return undefined
    })
    return failed ?? numberFromInteger(count)
  }),
  extreme('MIN', -1),
  extreme('MAX', 1),
]
