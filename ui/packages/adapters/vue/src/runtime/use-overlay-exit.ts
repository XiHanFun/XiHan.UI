/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RuntimeConfig } from '@xihan-ui/core'
import type { ExitGate, PresenceHandle } from '@xihan-ui/core/presence'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { createExitGate } from '@xihan-ui/core/presence'
import { getCurrentInstance, isRef, onBeforeUnmount, onMounted, ref, toValue, watch } from 'vue'

// 退场闸门：把「几时真的收起浮层」从展开态挪到 presence 上。
//
// 连接层给 content 打的 `hidden` 是跟着 open 走的——收起那一帧节点就不生成盒子了，
// 退场动画一帧都播不出来。这里把它改成跟着 presence 走：展开时可见、退场动画播完之前
// 也可见，播完才真收。作者节点始终留在原地，被拉长的是「可见的时间」而不是「存在的时间」。
//
// 所有带退场的部件共用这一件：dialog / drawer / command / image-viewer 的遮罩经 additionalExitRefs
// 一并计入，轻提示与通知卡片也经它把 Presence 交给机器。

/**
 * 退场播完却不卸载的浮层（unmountOnExit 为 false）收起定位层用的属性。
 * 皮肤给定位层声明过 display，UA 的 [hidden]{display:none} 压不住，只能写内联。
 */
export const OVERLAY_STOWED_PROPS = { style: { display: 'none' } } as const

export interface OverlayExitOptions {
  /**
   * 运行时配置，只用来区分有没有 DOM：服务端没有退场可言，传 null 即退化为可见与否跟随展开态。
   * 客户端必须等真实根节点才能确定 realm 时传 ref/getter；挂载后仍为空会明确失败。
   */
  config: MaybeRefOrGetter<RuntimeConfig | null>
  /** 当前逻辑上是否展开。 */
  isOpen: () => boolean
  /** content 节点，退场动画从它上面探测。 */
  contentRef: Ref<HTMLElement | null>
  /** 与 content 共同决定退出完成的其他真实视觉节点。 */
  additionalExitRefs?: Array<Ref<HTMLElement | null>>
  /** Presence 建立后交给需要共用退出生命周期的 Headless 状态机；卸载时回传 null。 */
  onPresence?: (presence: PresenceHandle | null) => void
  /**
   * 展开后等 core 的浮层按需块到了才露出内容。焦点陷阱、滚动锁与背景失活都在那一块里，
   * 不靠落位藏面板的浮层（对话框、抽屉、图片查看器、命令面板）第一次打开时若按需块还没到，
   * 露出来的那一下焦点与滚动都还没被接管；靠定位的浮层落位前本就藏着，不用开。
   * 只管挂载之后的展开：挂载时就开着的照常露出，与服务端直出的标记对齐。
   */
  awaitOverlayKit?: boolean
}

/**
 * 返回当前是否应当可见。作者把它覆盖到 content 的 `hidden` 上：
 * `{ ...api.getContentProps(), hidden: !visible.value || undefined }`。
 */
export function useOverlayExit(options: OverlayExitOptions): Ref<boolean> {
  const { isOpen, contentRef } = options
  const visible = ref(isOpen())
  let gate: ExitGate | null = null
  const stops: Array<() => void> = []

  // 接线：没有运行时配置时可见只跟展开态走；有配置则建退场闸门，随展开态驱动
  const start = (config: RuntimeConfig | null): void => {
    // 没有配置（服务端或无 DOM）：不建闸门，可见与否直接跟展开态
    if (!config) {
      stops.push(watch(isOpen, (open) => {
        visible.value = open
      }))
      return
    }

    const exit = createExitGate({
      open: isOpen(),
      onExitComplete: () => {
        visible.value = false
      },
      onOverlayKitReady: options.awaitOverlayKit
        ? (next) => {
            visible.value = next
          }
        : undefined,
    })
    const sync = (): void => {
      visible.value = exit.visible
    }
    gate = exit
    options.onPresence?.(exit.presence)
    sync()

    // 挂载之后才展开、且按需块还没到：排在渲染之前先藏着，展开那一帧就不露
    if (options.awaitOverlayKit) {
      stops.push(watch(isOpen, (open) => {
        exit.hold(open)
        sync()
      }))
    }
    // data-state 提交到 DOM 之后再驱动 presence，让退场探测读到正确的 animationName
    stops.push(watch(isOpen, (open) => {
      exit.update(open)
      sync()
    }, { flush: 'post' }))
    // 延迟配置到挂载期才就绪时 content 已经存在，immediate 负责补上首次 attach。
    stops.push(watch([contentRef, ...(options.additionalExitRefs ?? [])], nodes => exit.track(...nodes), { flush: 'post', immediate: true }))
  }

  const initial = toValue(options.config)
  const delayed = isRef(options.config) || typeof options.config === 'function'
  // 配置立即可得，或本来就不是延迟配置：现在就接线
  if (initial || !delayed) {
    start(initial)
  }
  // 延迟配置（ref 或取值函数）还没就绪：等挂载后再接线
  else if (getCurrentInstance()) {
    onMounted(() => {
      const config = toValue(options.config)
      // 挂载后仍没就绪：属于接线错误，直接报错
      if (!config)
        throw new Error('[xh] useOverlayExit 的延迟 RuntimeConfig 在挂载后仍未就绪')
      start(config)
    })
  }
  else {
    throw new Error('[xh] useOverlayExit 的延迟 RuntimeConfig 只能在 Vue setup 生命周期内使用')
  }

  // 卸载：停掉全部 watch，释放闸门，并告知 presence 已撤
  onBeforeUnmount(() => {
    for (const stop of stops.splice(0)) stop()
    gate?.dispose()
    gate = null
    options.onPresence?.(null)
  })

  return visible
}
