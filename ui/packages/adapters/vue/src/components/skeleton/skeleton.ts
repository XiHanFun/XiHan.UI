/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { SkeletonAnimation, SkeletonProps, SkeletonShape } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { provideSkeleton, useSkeletonContext } from './context'
import { useSkeleton } from './use-skeleton'

/** 骨架容器：加载期间报告 aria-busy，加载结束后整块收起。 */
export const XhSkeletonRoot = defineComponent({
  name: 'XhSkeletonRoot',
  props: {
    loading: { type: Boolean, default: undefined },
    shape: { type: String as PropType<SkeletonShape> },
    animation: { type: String as PropType<SkeletonAnimation> },
  },
  // 建机器并提供上下文，渲染骨架容器
  setup(props, { slots }) {
    const ctx = useSkeleton(props as SkeletonProps)
    provideSkeleton(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.())
  },
})

/** 单根骨架条：纯装饰，不进入无障碍树；形状默认跟随容器，提供 shape 时按自己的形状。 */
export const XhSkeletonItem = defineComponent({
  name: 'XhSkeletonItem',
  props: {
    shape: { type: String as PropType<SkeletonShape> },
  },
  // 条目的形状：自己指定的优先，没指定则由连接层按容器的形状
  setup(props) {
    const ctx = useSkeletonContext()
    return () => h(
      'div',
      ctx.api.value.getItemProps({ shape: props.shape }),
    )
  },
})

// 各组件接受的 props，与 React 同名
export type XhSkeletonItemProps = PropsOf<typeof XhSkeletonItem>
export type XhSkeletonRootProps = PropsOf<typeof XhSkeletonRoot>
