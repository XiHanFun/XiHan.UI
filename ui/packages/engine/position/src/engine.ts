/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定位引擎本体：PositionEnginePort 的自研实现。浮层经 deferred.ts 的延迟引擎第一次用到时才加载它。

import type { Anchor, PositionEnginePort, PositionOptions, PositionResult } from '@xihan-ui/core'
import type { PositionBox, PositionEdges } from './compute'
import { computePlacement, intersectEdges, isFullyClipped } from './compute'
import {
  boxToFrame,
  clippingAncestors,
  edgesToFrame,
  frameOf,
  getContainingBlock,
  getWindow,
  isHtmlElement,
  paddingEdgesOf,
  VIEWPORT_FRAME,
  viewportEdges,
  zoomFrame,
  zoomOf,
} from './dom'
import { observePosition } from './observe'

// 零第三方依赖。

/** 与端口默认值一致：底部对齐、8px 间距、开启避让。 */
const DEFAULTS = { placement: 'bottom' as const, offset: 8, flip: true, shift: true, strategy: 'absolute' as const }

/** shift 贴边时留出的余量。 */
const SHIFT_PADDING = 4

/** 锚点此刻的视口矩形。元素锚点与虚拟锚点在这一步之后就没有区别了。 */
function anchorBox(anchor: Anchor): PositionBox {
  const rect = anchor.getBoundingClientRect()
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
}

/** 矩形的四条边。 */
function boxEdges(box: PositionBox): PositionEdges {
  return { top: box.y, right: box.x + box.width, bottom: box.y + box.height, left: box.x }
}

/** size 选项归一：true 即只用默认余量，关掉时不给计算层。 */
function sizeSpec(size: PositionOptions['size']): { padding: number } | undefined {
  // 没开 size：不给计算层
  if (!size)
    return undefined
  return { padding: (size === true ? undefined : size.padding) ?? SHIFT_PADDING }
}

/** 创建定位引擎：`attach` 时挂上跟随更新并立即算一次，把结果交给 `onResult`，返回停止函数。 */
export function createPositionEngine(): PositionEnginePort {
  return {
    // 挂上定位：锚点可能是真实元素，也可能是虚拟点（如光标）
    attach(anchor: Anchor, floating: HTMLElement, options: PositionOptions, onResult: (r: PositionResult) => void) {
      const anchorEl = isHtmlElement(anchor) ? anchor : null
      const win = getWindow(floating)

      // 一次完整计算：量锚点、浮层与可用区域，换算到包含块的坐标系，交给计算层求落点，再把结果回报
      const update = (): void => {
        const view = viewportEdges(win)
        const anchorViewport = anchorBox(anchor)

        // 浮层写回 left/top 用的是包含块的布局坐标，锚点、可用区域、自身尺寸全换算到这套坐标里
        const strategy = options.strategy ?? DEFAULTS.strategy
        const block = getContainingBlock(floating, strategy)
        const frame = zoomFrame(
          block ? frameOf(block, win) : (strategy === 'fixed' ? VIEWPORT_FRAME : frameOf(null, win)),
          zoomOf(floating) / (block ? zoomOf(block) : 1),
        )
        const floatingRect = floating.getBoundingClientRect()

        // fixed 只被劫持了它包含块的那个祖先及其内层裁；没有这样的祖先时只受视口约束。
        // 不截断这条链，浮层会逃出裁剪却仍在躲一条已经不存在的边界，照样莫名翻面或被推回去
        const clipChain = strategy === 'fixed'
          ? (block ? clippingAncestors(floating, block) : [])
          : clippingAncestors(floating)
        const clipped = clipChain
          .reduce((edges, ancestor) => intersectEdges(edges, paddingEdgesOf(ancestor)), view)
        // 给了 boundary 时可用区域再与它此刻的矩形取交集
        const clipViewport = options.boundary ? intersectEdges(clipped, boxEdges(anchorBox(options.boundary))) : clipped

        const placed = computePlacement({
          anchor: boxToFrame(anchorViewport, frame),
          floating: {
            width: floatingRect.width / frame.scaleX,
            height: floatingRect.height / frame.scaleY,
          },
          clip: edgesToFrame(clipViewport, frame),
          placement: options.placement ?? DEFAULTS.placement,
          offset: options.offset ?? DEFAULTS.offset,
          crossOffset: options.crossOffset,
          flip: options.flip ?? DEFAULTS.flip,
          shift: options.shift ?? DEFAULTS.shift,
          padding: SHIFT_PADDING,
          dir: options.dir,
          arrow: options.arrow,
          size: sizeSpec(options.size),
          overlap: options.overlap,
        })

        // hidden 问的是锚点还看得见吗，与浮层落在哪儿无关，因此按锚点自己的裁剪祖先算
        const anchorClip = clippingAncestors(anchorEl)
          .reduce((edges, ancestor) => intersectEdges(edges, paddingEdgesOf(ancestor)), view)

        onResult({ ...placed, hidden: isFullyClipped(anchorViewport, anchorClip) })
      }

      const stop = observePosition(anchorEl, floating, update)
      update()
      return stop
    },
  }
}
