/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RuntimeConfig } from '@xihan-ui/core'
import type { ExitGate, PresenceHandle } from '@xihan-ui/core/presence'
import type { RefObject } from 'react'
import { createExitGate } from '@xihan-ui/core/presence'
import { useRef, useState } from 'react'
import { useIsomorphicLayoutEffect } from './layout-effect'
import { useLatest } from './use-latest'

// 退场闸门：把「几时真的收起内容」从展开态挪到 presence 上。
//
// 连接层给 content 打的 `hidden` 是跟着展开态走的——收起那一帧节点就不生成盒子了，
// 退场动画一帧都播不出来。这里把它改成跟着 presence 走：展开时可见、退场动画播完之前
// 也可见，播完才真收。作者节点始终留在原地，被拉长的是「可见的时间」而不是「存在的时间」。
//
// 浮层族那几个走 use-overlay：它们还要连消隐层、遮罩与定位一起管。折叠族只需要这一件事。

/**
 * 退场播完却不卸载的浮层（unmountOnExit 为 false）收起定位层用的属性。
 * 皮肤给定位层声明过 display，UA 的 [hidden]{display:none} 压不住，只能写内联。
 */
export const OVERLAY_STOWED_PROPS = { style: { display: 'none' } } as const

export interface OverlayExitOptions {
  /**
   * 运行时配置，只用来区分有没有 DOM：服务端没有退场可言，传 null 即退化为可见与否跟随展开态。
   */
  config: RuntimeConfig | null
  /** 当前逻辑上是否展开。 */
  isOpen: () => boolean
  /** content 节点，退场动画从它上面探测。 */
  contentRef: RefObject<HTMLElement | null>
  /** Presence 建立后交给需要共用退出生命周期的 Headless 状态机；卸载时回传 null。 */
  onPresence?: (presence: PresenceHandle | null) => void
}

/**
 * 返回当前是否应当可见。作者把它写为 content 的内联 display：
 * `style: visible ? undefined : { display: 'none' }`。
 */
export function useOverlayExit(options: OverlayExitOptions): boolean {
  const { config } = options
  // 首帧的展开态冻在这里：presence 只按它建一次，之后的变化都走 update。
  // 每帧现算会让展开一次就重建一次 presence，退场租约跟着断掉
  const [initialOpen] = useState(options.isOpen)
  const [visible, setVisible] = useState(initialOpen)

  // 取值器随渲染换，接线只建一次：拿 ref 转一道，别让它成为重建的理由
  const latest = useLatest(options)

  // 闸门归提交生命周期所有；StrictMode 的清理与重建必须得到新的租约容器。
  const gateRef = useRef<ExitGate | null>(null)
  useIsomorphicLayoutEffect(() => {
    // 没有运行时配置（服务端或无 DOM）：不建闸门，可见与否直接跟展开态
    if (!config)
      return
    // 建闸门：以当前展开态起步；退场动画播完时把可见置为 false
    const gate = createExitGate({ open: latest.current.isOpen(), onExitComplete: () => setVisible(false) })
    gateRef.current = gate
    const onPresence = latest.current.onPresence
    onPresence?.(gate.presence)
    setVisible(gate.visible)
    return () => {
      gate.dispose()
      onPresence?.(null)
      if (gateRef.current === gate)
        gateRef.current = null
    }
  }, [config])

  // data-state 落到 DOM 之后再驱动进出场：早于提交驱动，退场探测读到的还是上一帧的
  // animationName，量不到这次的动画
  useIsomorphicLayoutEffect(() => {
    const open = latest.current.isOpen()
    const gate = gateRef.current
    // 没有闸门：可见与否直接跟展开态
    if (!gate) {
      setVisible(open)
      return
    }
    // 要展开：先让 presence 回到在场
    if (open)
      gate.presence.update(true)
    gate.track(latest.current.contentRef.current)
    gate.update(open)
    setVisible(gate.visible)
  })

  return visible
}
