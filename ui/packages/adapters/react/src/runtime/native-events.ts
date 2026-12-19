/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RefCallback } from 'react'
import { eventNameOf } from '@xihan-ui/core'
import { useCallback, useRef } from 'react'
import { useIsomorphicLayoutEffect } from './layout-effect'
import { useLatest } from './use-latest'

// connect 产出的事件处理器改挂原生监听器。
//
// React 的合成事件委派在根容器上，onXxx 这一档只在冒泡阶段派发。于是**直接派到节点上、
// 又不冒泡的事件**（`new Event('pointerdown')`、`new Event('focus')` 这类）到不了处理器；
// 同一段代码在 Vue 与 Web Components 上照常触发，那两家把处理器直接装在节点上。
//
// 这一层把 connect 交下来的处理器从 React props 里摘出去、原样装到节点上，事件到达路径
// 于是与另外两家一致。作者写在组件上的 onXxx 不动，仍走 React 合成事件。

/** 移除处理器之后剩余的 props，与要装到节点上的 ref。 */
export interface NativeEventBinding {
  /** 事件处理器已被移除的那部分 props。 */
  attrs: Record<string, unknown>
  /** 装到节点上：节点更换时把监听器迁移过去，卸载时移除。 */
  ref: RefCallback<HTMLElement>
}

/**
 * @param props connect 交下来的那一份 props。
 * @param only 只把这几个处理器改装成原生监听器，其余留在 attrs 里继续走 React 合成事件；
 * 不给就整份改装。同一个节点上两档并存时用它：`onFocus` / `onBlur` 挂的是冒泡的
 * focusin / focusout，改装成原生监听器后名字变回不冒泡的 focus / blur，后代得焦就收不到了。
 */
export function useNativeEvents(props: Record<string, unknown>, only?: readonly string[]): NativeEventBinding {
  const attrs: Record<string, unknown> = {}
  const handlers = new Map<string, (event: Event) => void>()
  const wanted = only ? new Set(only) : null
  // 逐个分拣：on* 且是函数（并落在 only 范围内）的转成原生监听器名单，其余原样留在 attrs
  for (const [key, value] of Object.entries(props)) {
    const name = eventNameOf(key)
    if (name !== null && typeof value === 'function' && (!wanted || wanted.has(key)))
      handlers.set(name, value as (event: Event) => void)
    else
      attrs[key] = value
  }

  // 处理器每渲染都是新闭包，监听器只装一次：装的是转发器，触发时现读这一份
  const latest = useLatest(handlers)
  const node = useRef<HTMLElement | null>(null)
  const attached = useRef(new Map<string, () => void>())

  /** 使节点上已装的监听器与当前的处理器名单对齐；重复调用是幂等的。 */
  const sync = useCallback(() => {
    const on = attached.current
    const wanted = node.current ? new Set(latest.current.keys()) : new Set<string>()
    // 摘掉名单里已经没有的监听器
    for (const [type, off] of on) {
      if (!wanted.has(type)) {
        off()
        on.delete(type)
      }
    }
    const host = node.current
    // 还没接上节点：只摘不装
    if (!host)
      return
    for (const type of wanted) {
      // 已装过的类型不重装：装的是转发器，触发时现读最新处理器
      if (on.has(type))
        continue
      const forward = (event: Event): void => latest.current.get(type)?.(event)
      host.addEventListener(type, forward)
      on.set(type, () => host.removeEventListener(type, forward))
    }
  }, [])

  const ref = useCallback<RefCallback<HTMLElement>>((el) => {
    // 同一个节点重复交进来：不动
    if (node.current === el)
      return
    // 节点换了：旧节点上的监听器先摘干净，再装到新节点上
    for (const [type, off] of attached.current) {
      off()
      attached.current.delete(type)
    }
    node.current = el
    sync()
  }, [sync])

  // 不给依赖数组：处理器名单换了也就地补齐
  useIsomorphicLayoutEffect(sync)

  return { attrs, ref }
}
