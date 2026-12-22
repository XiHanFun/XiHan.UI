/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 一个角色节点同时接两份 connect 产出：自己组件的那份（带解剖），再合进另一个部件的接线。
//
// 与 Vue / React 的 asChild 同一套合并，三端落到节点上的属性因此逐字一样：
// - 部件那份的解剖标记（data-scope、data-part、data-variant、data-xh-*）与挂载类让位给节点自己的解剖；
//   class 两份拼起来，部件那份去掉挂载类（xh-scope-*）；
// - 其余普通值部件说了算（id 与 aria 接线是部件的身份），部件给 undefined 的只表示这一条不给，留着节点自己的；
// - 同名处理器节点自己的先跑，它 preventDefault 了，部件的就不跑。

import { chainCancelable, isEventHandlerKey, normalizeEventKey, withoutRoleMarkers, withoutUndefined } from '@xihan-ui/core'

type Handler = (event: Event) => void

/**
 * @param part 合进来的部件接线（例如菜单触发器的属性）
 * @param own 节点自己组件的那份属性
 * @returns 一份属性，交给 spreader 一次铺上
 */
export function mergeAsChildProps(part: Record<string, unknown>, own: Record<string, unknown>): Record<string, unknown> {
  const merged: Record<string, unknown> = {}
  const handlers = new Map<string, { own?: Handler, part?: Handler }>()
  // 把一个处理器记进它的事件名下，作者一边或部件一边；非函数值不记
  const collect = (key: string, value: unknown, side: 'own' | 'part'): void => {
    // onKeyDown 与 onKeydown 落到同一个事件上，合并前归成一种写法
    const name = normalizeEventKey(key)
    const slot = handlers.get(name) ?? {}
    if (typeof value === 'function')
      slot[side] = value as Handler
    handlers.set(name, slot)
  }
  // 作者自己的属性：处理器分拣出来，其余直接并入
  for (const [key, value] of Object.entries(own)) {
    if (isEventHandlerKey(key))
      collect(key, value, 'own')
    else
      merged[key] = value
  }
  // 部件的属性：class 追加在作者之后，处理器分拣出来，其余以部件为准
  for (const [key, value] of Object.entries(withoutUndefined(withoutRoleMarkers(part, 'class')))) {
    if (key === 'class') {
      merged.class = typeof merged.class === 'string' && merged.class ? `${merged.class} ${value as string}` : value
      continue
    }
    if (isEventHandlerKey(key))
      collect(key, value, 'part')
    else
      merged[key] = value
  }
  // 同名处理器两边都有时串成链，作者先于部件；只有一边就直接用
  for (const [name, { own: first, part: second }] of handlers) {
    merged[name] = first && second ? chainCancelable(first, second) : first ?? second
  }
  return merged
}
