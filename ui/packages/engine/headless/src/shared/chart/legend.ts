/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 图例的行为：工具条里的左右键走位与图例项的按压追踪。各图表 connect 的图例 getter 摊开它们，
// 部件的属性（role、aria-pressed、data-pressed……）仍写在各自的 getter 里。

import type { ItemQuery } from '@xihan-ui/core'
import { createPressTracker, itemValue, navigateItems, navIntentFromKey, queryItems, readDirection } from '@xihan-ui/core'

/**
 * 图例是工具条：整体一个 Tab 位，左右键在项之间走；图例随文字方向镜像，左右跟随视觉次序。
 * 落到另一项时交给 focus 挪过去，原地或走不动时不拦这个键。
 */
export function moveChartLegendFocus(event: KeyboardEvent, items: ItemQuery, anchor: string | null, focus: (id: string) => void): void {
  const container = event.currentTarget as HTMLElement
  const intent = navIntentFromKey(event, { axis: 'horizontal', dir: readDirection(container) })
  // 不是导航键（或带了修饰键）：不处理也不拦截
  if (!intent)
    return
  event.preventDefault()
  const next = itemValue(navigateItems(queryItems(container, items), anchor, intent))
  // 落到另一项才交给 focus；原地或走不动时不动
  if (next != null && next !== anchor)
    focus(next)
}

/** 图例项按下与抬起的事件处理：按住期间把这一项记进机器（data-pressed 由 getter 按它写），抬起、失焦与取消时撤掉。 */
export function chartLegendPressHandlers(isPressed: () => boolean, onChange: (down: boolean) => void): Record<string, unknown> {
  const press = createPressTracker({ isPressed, onChange })
  return {
    onKeyDown: press.onKeyDown,
    onKeyUp: press.onKeyUp,
    onBlur: press.onBlur,
    onPointerDown: press.onPointerDown,
    onPointerUp: press.onPointerUp,
    onPointerCancel: press.onPointerCancel,
  }
}
