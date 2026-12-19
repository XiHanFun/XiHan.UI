/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 严格上下文：组件的根提供、部件读取，部件放错了位置当场报错。各组件的 context 模块都建在它上面。

import type { Context } from 'react'
import { createContext, useContext } from 'react'

export interface StrictContext<T> {
  /** 上下文对象本身，根组件拿它当 Provider 用。 */
  readonly context: Context<T | undefined>
  /** 读最近的那份；没有就抛错，文案写明部件该放在哪儿。 */
  readonly use: () => T
  /** 读最近的那份；没有给 undefined。 */
  readonly useOptional: () => T | undefined
}

/** @param message 读不到时抛出的文案，与 Vue 同一句：「[xh] X 部件必须用在 XhXRoot 内」 */
export function createStrictContext<T>(message: string): StrictContext<T> {
  const context = createContext<T | undefined>(undefined)
  return {
    context,
    // 严格读取：读不到就抛错；useOptional 读不到则返回 undefined
    use: () => {
      const value = useContext(context)
      // 上下文缺失：部件用在了对应 Root 之外
      if (value == null)
        throw new Error(message)
      return value
    },
    useOptional: () => useContext(context),
  }
}
