/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size } from '@xihan-ui/core'
import type { InputGroupProps } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { connectInputGroup } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { provideInputGroup, useInputGroupContext } from './context'

export const XhInputGroupRoot = defineComponent({
  name: 'XhInputGroupRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    variant: String as PropType<ControlVariant>,
    size: { type: String as PropType<Size> },
  },
  // 先套组件级缺省，再算连接层 api（随 props 重算），提供上下文，渲染根节点与插槽
  setup(props, { slots }) {
    // withXhConfig 只能在 setup 期调，连接层在渲染期读这份代理
    const configured = withXhConfig('input-group', props)
    const api = computed(() => connectInputGroup(configured as InputGroupProps, vueNormalize))
    provideInputGroup({ api })
    // 组内每一段是作者放进插槽的控件，直接当直接子节点摆
    return () => h('div', api.value.getRootProps(), slots.default?.())
  },
})

export const XhInputGroupItem = defineComponent({
  name: 'XhInputGroupItem',
  // 取上下文，渲染一段前缀或后缀
  setup(_, { slots }) {
    const ctx = useInputGroupContext()
    // 前后缀文本由作者写进插槽
    return () => h('span', ctx.api.value.getItemProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhInputGroupItemProps = PropsOf<typeof XhInputGroupItem>
export type XhInputGroupRootProps = PropsOf<typeof XhInputGroupRoot>
