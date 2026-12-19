/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size } from '@xihan-ui/core'
import type { PropType } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { connectList } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { provideList, useListContext } from './context'

export const XhListRoot = defineComponent({
  name: 'XhListRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    variant: { type: String as PropType<ControlVariant> },
    hoverable: Boolean,
    split: Boolean,
    size: { type: String as PropType<Size> },
    /** 根渲染为哪个标签，默认 ul；换为 div 即不进入读屏的列表语义。 */
    as: { type: String, default: 'ul' },
  },
  // 按 withXhConfig 合并全局配置，经连接层求 api，向子段提供上下文，再渲染根标签
  setup(props, { slots }) {
    // withXhConfig 只能在 setup 期调，连接层在渲染期读这份代理
    const configured = withXhConfig('list', props)
    const api = computed(() => connectList({
      variant: configured.variant,
      hoverable: configured.hoverable,
      split: configured.split,
      size: configured.size,
    }, vueNormalize))
    provideList({ api })
    return () => h(props.as, api.value.getRootProps(), slots.default?.())
  },
})

export const XhListItem = defineComponent({
  name: 'XhListItem',
  props: {
    /** 条目渲染为哪个标签，默认 li；根换为 div 时这里一并更换。 */
    as: { type: String, default: 'li' },
  },
  // 取列表上下文，按 as 渲染条目标签
  setup(props, { slots }) {
    const ctx = useListContext()
    return () => h(props.as, ctx.api.value.getItemProps(), slots.default?.())
  },
})

// 媒体位排在条目最前，内容由作者塞（头像、图标、缩略图都行）
export const XhListItemMedia = defineComponent({
  name: 'XhListItemMedia',
  // 取列表上下文，渲染条目的媒体位
  setup(_, { slots }) {
    const ctx = useListContext()
    return () => h('div', ctx.api.value.getItemMediaProps(), slots.default?.())
  },
})

export const XhListItemContent = defineComponent({
  name: 'XhListItemContent',
  // 取列表上下文，渲染条目的内容区
  setup(_, { slots }) {
    const ctx = useListContext()
    return () => h('div', ctx.api.value.getItemContentProps(), slots.default?.())
  },
})

// 标题渲染为 div 而不是 hN：它只做视觉主次，不往文档大纲里插一级标题
export const XhListItemTitle = defineComponent({
  name: 'XhListItemTitle',
  // 取列表上下文，渲染条目的标题位
  setup(_, { slots }) {
    const ctx = useListContext()
    return () => h('div', ctx.api.value.getItemTitleProps(), slots.default?.())
  },
})

export const XhListItemDescription = defineComponent({
  name: 'XhListItemDescription',
  // 取列表上下文，渲染条目的说明位
  setup(_, { slots }) {
    const ctx = useListContext()
    return () => h('div', ctx.api.value.getItemDescriptionProps(), slots.default?.())
  },
})

// 操作位排在条目末尾，按钮由作者放进插槽
export const XhListItemAction = defineComponent({
  name: 'XhListItemAction',
  // 取列表上下文，渲染条目的操作位
  setup(_, { slots }) {
    const ctx = useListContext()
    return () => h('div', ctx.api.value.getItemActionProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhListItemProps = PropsOf<typeof XhListItem>
export type XhListItemActionProps = PropsOf<typeof XhListItemAction>
export type XhListItemContentProps = PropsOf<typeof XhListItemContent>
export type XhListItemDescriptionProps = PropsOf<typeof XhListItemDescription>
export type XhListItemMediaProps = PropsOf<typeof XhListItemMedia>
export type XhListItemTitleProps = PropsOf<typeof XhListItemTitle>
export type XhListRootProps = PropsOf<typeof XhListRoot>
