/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { ScrollbarApi, ScrollbarSchema } from '@xihan-ui/headless'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectScrollbar, scrollbarMachine } from '@xihan-ui/headless'
import { computed, ref, toValue } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

/** 作者交出滚动容器的两条路径：直接提供节点（或取节点的函数），或者提供它的 id。 */
export type ScrollbarTarget = HTMLElement | (() => HTMLElement | null) | null | undefined

export interface ScrollbarContext {
  service: Service<ScrollbarSchema>
  api: ComputedRef<ScrollbarApi>
  /** 根节点，指针进出它也视为指针仍在滚动条上。 */
  rootRef: Ref<HTMLElement | null>
  /** 轨道节点，长度在拖动/点击时现测。 */
  trackRef: Ref<HTMLElement | null>
}

type ScrollbarProps = ScrollbarSchema['props']

/** 作者提供的 props 连同滚动容器；`scrollable` 不进入状态机，由这里解析为节点交给 refs。 */
export type ScrollbarSource = ScrollbarProps & { scrollable?: ScrollbarTarget }

/** 建上下文：起机器（把四个事件回调并进属性）、登记三处节点取值口（滚动容器、轨道、根）并连出 api。 */
export function useScrollbar(
  source: MaybeRefOrGetter<ScrollbarSource>,
  callbacks: Pick<ScrollbarProps, 'onScrollStart' | 'onScrollEnd' | 'onDragStart' | 'onDragEnd'> = {},
): ScrollbarContext {
  const rootRef = ref<HTMLElement | null>(null)
  const trackRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  // 每次取值现读 props：挂载后改 type / disabled 机器要跟着变
  const service = useMachine(scrollbarMachine, () => {
    const { scrollable: _scrollable, ...rest } = toValue(source)
    return { ...rest, ...callbacks }
  }, scope)

  /**
   * 优先使用作者提供的节点，没有时再按 controls 作为 id 查询。
   * 每次调用现查：作者的容器可能是条件渲染的，缓存会永远指向第一帧的节点（或 null）。
   */
  const resolveScrollable = (): HTMLElement | null => {
    const { scrollable: given, controls: id } = toValue(source)
    // 作者给了取节点的函数：现取
    if (typeof given === 'function')
      return given()
    // 作者直接给了节点
    if (given)
      return given
    // 没给 controls，或在没有 document 的环境：找不到
    if (!id || typeof document === 'undefined')
      return null
    const found = document.getElementById(id)
    return found instanceof HTMLElement ? found : null
  }

  // 传 getter 而非节点，ref 在挂载后才有值；量尺寸与挂监听都在机器的效应里进行
  service.refs.set('getScrollableEl', resolveScrollable)
  service.refs.set('getTrackEl', () => trackRef.value)
  service.refs.set('getRootEl', () => rootRef.value)

  const api = computed(() => connectScrollbar(service, vueNormalize))
  return { service, api, rootRef, trackRef }
}
