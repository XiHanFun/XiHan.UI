/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 严格上下文：组件的根提供、部件读取，部件放错了位置当场报错。各组件的 context 模块都建在它上面。

import type { InjectionKey } from 'vue'
import { inject, provide } from 'vue'

export interface StrictContext<T> {
  /** 在当前组件里提供，子孙部件经 use 读到。 */
  readonly provide: (value: T) => void
  /** 读最近的那份；没有就抛错，文案写明部件该放在哪儿。 */
  readonly use: () => T
  /** 读最近的那份；没有给 null。 */
  readonly useOptional: () => T | null
}

/**
 * @param name 注入键的名字。键用 Symbol.for(name)：同一个模块被加载成两份时（链到工作区的库在 dev server 下
 *   重建之后，模块图会新旧混杂）两份对得上同一个键，部件不会因此误报放错了位置
 * @param message 读不到时抛出的文案，写成「[xh] X 部件必须用在 XhXRoot 内」
 */
export function createStrictContext<T>(name: string, message: string): StrictContext<T> {
  const key: InjectionKey<T> = Symbol.for(name)
  return {
    provide: value => provide(key, value),
    // 严格读取：读不到就抛错；useOptional 读不到则返回 null
    use: () => {
      const value = inject(key, null)
      // 没有提供者：部件用在了对应 Root 之外
      if (value == null)
        throw new Error(message)
      return value
    },
    useOptional: () => inject(key, null),
  }
}
