/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

type CallableImplementation = (...args: never[]) => unknown

/** 只接受对象自身的数据属性函数；不触发 getter，也不借用原型链实现。 */
export function getOwnCallableImplementation(group: unknown, name: string): CallableImplementation | undefined {
  // 不是对象（或函数）就没有任何实现
  if ((typeof group !== 'object' && typeof group !== 'function') || group === null)
    return undefined
  const descriptor = Object.getOwnPropertyDescriptor(group, name)
  return descriptor && 'value' in descriptor && typeof descriptor.value === 'function'
    ? descriptor.value as CallableImplementation
    : undefined
}
