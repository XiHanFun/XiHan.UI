/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 最新值 ref：每次渲染把这一帧的值写进去，事件处理器与效应里现读，不必把它放进依赖数组重建回调。

import { useRef } from 'react'

/** 返回一个总装着最近一次渲染给的值的 ref；只读，写它请另建 ref。 */
export function useLatest<T>(value: T): { readonly current: T } {
  const ref = useRef(value)
  ref.current = value
  return ref
}
