/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 可选部件的在场登记：label 这类部件挂上就登记，根按登记数决定要不要把别的部件接到它上面（aria-labelledby 等）。

import { useCallback, useState } from 'react'
import { useIsomorphicLayoutEffect } from './layout-effect'

export interface PartPresence {
  /** 有没有部件登记在场。 */
  readonly present: boolean
  /** 部件登记在场，返回撤销函数。引用稳定，可以放进依赖数组。 */
  readonly register: () => () => void
}

/**
 * 在根的 hook 里调用。用状态而不是 ref：登记数要能把根重渲一次，connect 在渲染期求值。
 */
export function usePartPresence(): PartPresence {
  const [count, setCount] = useState(0)
  const register = useCallback(() => {
    setCount(n => n + 1)
    return () => setCount(n => n - 1)
  }, [])
  return { present: count > 0, register }
}

/**
 * 在部件里调用：挂上就登记，卸载时撤销。
 *
 * 登记放在 layout effect 里，与标题、说明的在场登记同一时机：根在浏览器绘制之前就重渲一次，
 * 客户端第一次画出来就带上名字。服务端直出那一帧没有这一步，名字要等水合之后补上。
 */
export function usePartRegistration(register: () => () => void): void {
  useIsomorphicLayoutEffect(() => register(), [register])
}
