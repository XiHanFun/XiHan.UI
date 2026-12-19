/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 守卫布尔组合子。产物带 COMBINATOR 标记，createMachine 的自检据此放行。
import type { GuardExpr, GuardFn, MachineSchema } from './types'

/** 组合子标记键，以 enumerable:false 挂在函数上。 */
export const COMBINATOR = Symbol.for('xihan-ui.guard-combinator')

export interface GuardCombinators<T extends MachineSchema> {
  and: (...exprs: Array<GuardExpr<T>>) => GuardFn<T>
  or: (...exprs: Array<GuardExpr<T>>) => GuardFn<T>
  not: (expr: GuardExpr<T>) => GuardFn<T>
}

/** 给守卫函数挂上组合子标记（运算符与参数），静态自检靠它递归检查 and / or / not 里引用的具名守卫。 */
function mark<T extends MachineSchema>(fn: GuardFn<T>, op: string, args: readonly unknown[]): GuardFn<T> {
  const metadata = Object.freeze({ op, args })
  return Object.defineProperty(fn, COMBINATOR, { value: metadata, enumerable: false })
}

/** 某个 guard 值是否是组合子产物。 */
export function isCombinator(v: unknown): boolean {
  return typeof v === 'function' && Object.hasOwn(v, COMBINATOR)
}

/** 创建 and / or / not 三个守卫组合子；参数可以是具名守卫、内联组合子，求值时都经 params.guard 统一解析。 */
export function createGuards<T extends MachineSchema>(): GuardCombinators<T> {
  return {
    // and：全部参数为真才为真
    and: (...exprs) => {
      const args = Object.freeze([...exprs])
      return mark<T>(params => args.every(e => params.guard(e)), 'and', args)
    },
    // or：任一参数为真即为真
    or: (...exprs) => {
      const args = Object.freeze([...exprs])
      return mark<T>(params => args.some(e => params.guard(e)), 'or', args)
    },
    // not：只接一个参数，取反
    not: (expr) => {
      const arg = expr
      const args = Object.freeze([arg])
      return mark<T>(params => !params.guard(arg), 'not', args)
    },
  }
}
