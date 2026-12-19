/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 通知卡片的退场闸门接线。
//
// 进入 dismissing 之后，卡片的机器等这里交给它的 Presence 把卡片上真实的退场动画播完
// 再转 unmounted，退场多长由皮肤与动效令牌决定。

import type { Service } from '@xihan-ui/core'
import type { ExitGate } from '@xihan-ui/core/presence'
import type { NotificationItemSchema } from '@xihan-ui/headless'
import { createExitGate } from '@xihan-ui/core/presence'

export class NotificationItemExitGate {
  private exit: ExitGate | null = null

  constructor(private readonly service: () => Service<NotificationItemSchema>) {}

  /** data-state 写进 DOM 之后调用：接上当前的卡片节点，并按是否还在台上驱动 Presence。 */
  sync(root: HTMLElement | null, open: boolean): void {
    if (!this.exit) {
      // 收起由机器转 unmounted 后的 hidden 表出，这里不另排更新
      this.exit = createExitGate({ open, onExitComplete: () => {} })
      this.service().refs.set('presence', this.exit.presence)
    }
    this.exit.track(root)
    this.exit.update(open)
  }

  /** 元素离场：结清租约，机器不再持有这份 Presence。重连时 sync 重建。 */
  dispose(): void {
    // 没有退场对象：不用结清
    if (!this.exit)
      return
    this.exit.dispose()
    this.exit = null
    this.service().refs.set('presence', null)
  }
}
