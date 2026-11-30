/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { InfiniteScrollApi, InfiniteScrollEdge, InfiniteScrollSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { useCallback } from 'react'
import { mergeReactProps } from '../../runtime/merge-props'
import { renderSlot } from '../../runtime/slot-content'
import { machineHostRef } from '../../runtime/use-machine'
import { InfiniteScrollProvider, useInfiniteScrollContext } from './context'
import { useInfiniteScroll } from './use-infinite-scroll'

type InfiniteScrollProps = InfiniteScrollSchema['props']

/** 函数式 children 的载荷：取数所处的阶段，以及正在取数与已关闭两个状态。 */
export type InfiniteScrollRootSlotProps = Pick<InfiniteScrollApi, 'phase' | 'loading' | 'disabled'>

/** 根上自有的取值；取下一页的通知叫 onLoadMore，不占原生 onLoad：根里图片冒泡上来的 load 照常归宿主。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children'>

export interface XhInfiniteScrollRootProps extends RootElementProps {
  /** 提前量（px）：哨兵距可视区还有该距离时即视为进入，默认 0。 */
  distance?: number
  /** 关闭：不再观察，也不再触发。列表已经没有下一页时使用它。 */
  disabled?: boolean
  /** 正在取数：其间不观察、不重复触发。取完由宿主写回 false。 */
  loading?: boolean
  /** 取数的那一头：end 在末尾往后取，start 在开头往前取、取数期间保住视口。 */
  edge?: InfiniteScrollEdge
  /** 裁剪出可视区的滚动容器，默认即整页滚动；distance 的提前量扩展的正是这块区域。 */
  target?: HTMLElement | null
  /** 应取下一页。 */
  onLoadMore?: InfiniteScrollProps['onLoadMore']
  children?: SlotChildren<InfiniteScrollRootSlotProps>
}

/** 根节点是列表的外壳，状态挂在它上面；滚动本身经浏览器原生通路，组件不接管。 */
export function XhInfiniteScrollRoot({
  distance,
  disabled,
  loading,
  edge,
  target,
  onLoadMore,
  children,
  ...rest
}: XhInfiniteScrollRootProps): ReactNode {
  const getTarget = useCallback(() => target ?? null, [target])
  const ctx = useInfiniteScroll({ distance, disabled, loading, edge, onLoadMore } as InfiniteScrollProps, getTarget)
  const api = ctx.api
  return (
    <InfiniteScrollProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {renderSlot(children, { phase: api.phase, loading: api.loading, disabled: api.disabled })}
      </div>
    </InfiniteScrollProvider>
  )
}

XhInfiniteScrollRoot.xhEvents = ['load-more'] as const

export interface XhInfiniteScrollLoadMoreTriggerProps extends ComponentPropsWithRef<'button'> {}
/**
 * 取下一页的按钮：与哨兵是同一条通路的两个入口。
 * 读屏在虚拟光标模式下不产生滚动事件，哨兵路径无法触及，该按钮是它的键盘等价通路。
 * 文案写在 children 中，组件不代填。
 */
export function XhInfiniteScrollLoadMoreTrigger({ children, ...rest }: XhInfiniteScrollLoadMoreTriggerProps): ReactNode {
  const ctx = useInfiniteScrollContext()
  return (
    <button {...mergeReactProps(ctx.api.getLoadMoreTriggerProps(), rest)}>
      {children}
    </button>
  )
}

export interface XhInfiniteScrollSentinelProps extends ComponentPropsWithRef<'div'> {}
/** 放置在列表末尾的哨兵，进入可视区即报告应取下一页。 */
export function XhInfiniteScrollSentinel({ children, ...rest }: XhInfiniteScrollSentinelProps): ReactNode {
  const ctx = useInfiniteScrollContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getSentinelProps(),
        rest,
        { ref: (el: HTMLDivElement | null) => { ctx.sentinelRef.current = el } },
      )}
    >
      {children}
    </div>
  )
}
