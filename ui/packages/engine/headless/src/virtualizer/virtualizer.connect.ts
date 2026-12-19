/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { VirtualizerSnapshot } from './virtualizer.sizing'
import type { CollectionVirtualizer, CollectionVirtualizerFocusOptions, VirtualizerApi, VirtualizerCore, VirtualizerSchema } from './virtualizer.types'
import { dataAttr, focusItem } from '@xihan-ui/core'
import { virtualizerAnatomy } from './virtualizer.anatomy'
import { resolveVirtualizerLanes } from './virtualizer.geometry'
import {
  findVirtualizerItem,
  virtualizerContentStyle,
  virtualizerItemStyle,
} from './virtualizer.sizing'

const parts = virtualizerAnatomy.build()

/**
 * 把窗口裁进当前的条目总数。总数变少时，有的框架会先按新数据渲染一遍、机器随后才重算窗口，
 * 那一遍读到的仍是旧窗口；不裁的话作者按下标取数据会取到 undefined。
 */
function clipToCount(snapshot: VirtualizerSnapshot, count: number): VirtualizerSnapshot {
  // 没有越界的条目：原样交出，引用不变
  if (snapshot.items.every(item => item.index < count))
    return snapshot
  const { startIndex, endIndex } = snapshot
  // 可视区还有一部分落在新列表里，就只收末端；整个落在外面则没有区间
  const visible = startIndex != null && endIndex != null && startIndex < count
  return {
    items: snapshot.items.filter(item => item.index < count),
    totalSize: snapshot.totalSize,
    startIndex: visible ? startIndex : null,
    endIndex: visible ? Math.min(endIndex, count - 1) : null,
  }
}

/** 把虚拟化机器的状态投影成 root、viewport、content、item 的属性，并提供滚动、量尺寸与聚焦条目的命令式方法。 */
export function connectVirtualizer<T extends PropTypes>(
  service: Service<VirtualizerSchema>,
  normalize: NormalizeProps<T>,
): VirtualizerApi<T> {
  const { state, prop, context, refs, send, scope } = service

  const snapshot = clipToCount(context.get('snapshot'), prop('count') ?? 0)
  const orientation = prop('orientation') ?? 'vertical'
  const horizontal = orientation === 'horizontal'
  const lanes = resolveVirtualizerLanes(prop('lanes'))
  const scrolling = state.get() === 'scrolling'
  const scrollContainer = prop('scrollContainer') ?? 'viewport'
  // window 与 ancestor 形态下视口不是滚动容器
  const viewportScrolls = scrollContainer === 'viewport'
  const anchor = prop('anchor') ?? 'start'

  /**
   * 计算内核现取，渲染期一次都不问它：connect 在 Vue 的 render 期求值，此刻内核还没建起来。
   * 下面三个命令式方法都是用户动作发生的那一刻才调，那时内核一定在。
   */
  const kernel = (): VirtualizerCore | null => refs.get('getVirtualizer')()

  // 按下标把焦点交给已登记的条目外壳：外壳自己匹配就用它，否则找里面匹配的节点，再退到部件属主；找不到返回 false
  const focusRegisteredItem = (index: number, options: CollectionVirtualizerFocusOptions): boolean => {
    const wrapper = refs.get('itemElements').get(index)
    // 这一条还没渲出来（没登记外壳）
    if (!wrapper)
      return false
    const target = wrapper.matches(options.selector)
      ? wrapper
      : wrapper.querySelector<HTMLElement>(options.selector)
        ?? wrapper.querySelector<HTMLElement>('[data-xh-part-owner]')
    // 外壳里没有可聚焦的目标
    if (!target)
      return false
    refs.set('pendingFocus', null)
    focusItem(target)
    return true
  }

  const scrollToIndex: VirtualizerApi<T>['scrollToIndex'] = (index, options) => {
    kernel()?.scrollToIndex(index, options?.align ?? 'start')
  }

  let collectionVirtualizer = refs.get('collectionVirtualizer')
  // 集合虚拟化桥只建一次并存进 refs，之后每次 connect 复用同一个对象，身份保持稳定
  if (!collectionVirtualizer) {
    collectionVirtualizer = {
      // 条目总数现取，不缓存
      get count() {
        return service.prop('count') ?? 0
      },
      scrollToIndex,
      // 滚到目标条目再聚焦：条目还没渲出来时先记下，等它登记时补上聚焦
      focusIndex: (index: number, options: CollectionVirtualizerFocusOptions): void => {
        kernel()?.scrollToIndex(index, options.align ?? 'auto')
        // 外壳还没登记：记成待聚焦
        if (!focusRegisteredItem(index, options))
          refs.set('pendingFocus', { index, selector: options.selector })
      },
      getRenderedItemRoots: (): readonly HTMLElement[] => [...(refs.get('getContentEl')()?.children ?? [])]
        .map(element => element.firstElementChild)
        .filter((element): element is HTMLElement => element instanceof scope.getWin().HTMLElement),
      // 滚动容器形态现取
      get scrollContainer() {
        return service.prop('scrollContainer') ?? 'viewport'
      },
      getViewportElement: () => refs.get('getViewportEl')(),
      getContentElement: () => refs.get('getContentEl')(),
    } satisfies CollectionVirtualizer
    refs.set('collectionVirtualizer', collectionVirtualizer)
  }

  return {
    virtualItems: snapshot.items,
    totalSize: snapshot.totalSize,
    startIndex: snapshot.startIndex,
    endIndex: snapshot.endIndex,
    orientation,
    lanes,
    scrolling,
    collectionVirtualizer,

    scrollToIndex,

    /**
     * 节点没了就什么都不做：条目被卸载时适配器会拿 null 回调一次。
     * 收起来的条目一律不量：带 hidden 的节点量出来恒是 0，喂回内核会把那一条压成 0。
     * 判据取节点自报的 data-index，与内核反查下标用的是同一个属性。
     */
    measureElement: (element) => {
      // 节点已卸载：不量
      if (!element)
        return
      const index = Number(element.getAttribute('data-index'))
      // 这一条不在当前窗口里（已收起）：不量
      if (!findVirtualizerItem(snapshot.items, index))
        return
      kernel()?.measureElement(element)
    },

    // 量视口那件事落在机器里，这里只递一个意图。
    // 先确认内核在：它由效应在挂载后填入，同时是机器已经跑起来了吗的判据，挂载前送事件会抛
    measure: () => {
      // 内核还没建起来：不送事件
      if (kernel())
        send({ type: 'MEASURE' })
    },

    // 登记或注销某一条的外壳节点，供按下标聚焦时查找
    registerItemElement: (index, element) => {
      const elements = refs.get('itemElements')
      // 节点没了：注销这一条
      if (!element) {
        elements.delete(index)
        return
      }
      elements.set(index, element)
      const pending = refs.get('pendingFocus')
      // 正等着聚焦的就是这一条：它刚挂上，补上聚焦
      if (pending?.index === index)
        focusRegisteredItem(index, { selector: pending.selector, align: 'auto' })
    },

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-orientation': orientation,
      'data-scrolling': dataAttr(scrolling),
      'data-scroll-container': viewportScrolls ? undefined : scrollContainer,
    }),

    // 滚动一概不接管：这层是原生的 overflow 容器，滚轮与各滚动键全部走浏览器原生通路。
    // tabindex=0 让长列表在没有可聚焦元素时也能被键盘落入。
    // window 与 ancestor 形态下这层不滚动，滚动键归真正滚的那一层，不再占 Tab 位
    getViewportProps: () => normalize.element({
      ...parts.viewport.attrs,
      'tabindex': viewportScrolls ? (prop('viewportTabIndex') ?? 0) : undefined,
      'data-orientation': orientation,
      'data-scroll-container': viewportScrolls ? undefined : scrollContainer,
      // 缺省的 start 不写：贴底形态才要皮肤把不足一屏的内容推到底部
      'data-anchor': anchor === 'end' ? 'end' : undefined,
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'data-orientation': orientation,
      'style': virtualizerContentStyle(snapshot.totalSize, horizontal),
    }),

    /**
     * 条目只是定位外壳，不带任何角色语义：role 与 aria-setsize / aria-posinset 归住在里面的那个组件。
     * 虚拟滚动下 DOM 里只剩窗口里那几条，作者给条目内容配集合角色时务必自己补
     * aria-setsize 与 aria-posinset，这两个数取 api 上的 count 与 index。
     */
    getItemProps: (props) => {
      const item = findVirtualizerItem(snapshot.items, props.index)
      return normalize.element({
        ...parts.item.attrs,
        // 内核按这个属性反查节点是第几条，measureElement 的回喂路径靠它
        'data-index': props.index,
        'data-orientation': orientation,
        'data-lane': item ? item.lane : undefined,
        'data-fixed': dataAttr(item?.sticky),
        // 不在窗口里就只收起来，不卸载作者节点
        'hidden': item ? undefined : true,
        'style': virtualizerItemStyle(item, { horizontal, lanes }),
      })
    },
  }
}
