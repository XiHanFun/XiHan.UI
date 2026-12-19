/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size } from '@xihan-ui/core'
import type { PageHeaderProps } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { connectPageHeader } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { providePageHeader, usePageHeaderContext } from './context'

/** 根节点渲染为 div，默认值由 connect 给出；普通类型省略 default，Boolean 显式保留 undefined */
export const XhPageHeaderRoot = defineComponent({
  name: 'XhPageHeaderRoot',
  props: {
    size: { type: String as PropType<Size> },
    /** 在页头底部绘制一条分隔线；有面的两档不画它，边界由描边承担。 */
    split: Boolean,
    /** 形态：ghost 贴在页面底色上，outline 为带描边的独立面，subtle 淡底；未写落 ghost。 */
    variant: { type: String as PropType<ControlVariant> },
  },
  // setup 按顺序：套上全局配置的默认值，用 connect 算出 api 并注入子部件，最后渲染根 div
  setup(props, { slots }) {
    // withXhConfig 只能在 setup 期调，连接层在渲染期读这份代理
    const configured = withXhConfig('page-header', props)
    const api = computed(() => connectPageHeader(configured as PageHeaderProps, vueNormalize))
    providePageHeader({ api })
    return () => h('div', api.value.getRootProps(), slots.default?.())
  },
})

// 面包屑位：整行排在标题之上，装什么归作者（通常是一条 XhBreadcrumbRoot）
export const XhPageHeaderBreadcrumb = defineComponent({
  name: 'XhPageHeaderBreadcrumb',
  // 面包屑位
  setup(_, { slots }) {
    const ctx = usePageHeaderContext()
    return () => h('div', ctx.api.value.getBreadcrumbProps(), slots.default?.())
  },
})

// 头像 / 图标位：排在返回位与标题之间，图形本身归作者
export const XhPageHeaderMedia = defineComponent({
  name: 'XhPageHeaderMedia',
  // 头像 / 图标位
  setup(_, { slots }) {
    const ctx = usePageHeaderContext()
    return () => h('div', ctx.api.value.getMediaProps(), slots.default?.())
  },
})

/**
 * 返回位：组件只提供身份与位置，按钮本身归作者。
 * as 决定渲染为哪个标签，默认 button；不自动补 type="button"，位于表单中时需自行声明。
 */
export const XhPageHeaderBackTrigger = defineComponent({
  name: 'XhPageHeaderBackTrigger',
  props: {
    as: { type: String, default: 'button' },
  },
  // 返回位：标签由 as 决定，属性来自 connect
  setup(props, { slots }) {
    const ctx = usePageHeaderContext()
    return () => h(
      props.as,
      ctx.api.value.getBackTriggerProps(),
      slots.default?.(),
    )
  },
})

/**
 * 标题默认渲染为 div：它只做视觉主次，组件自身不向文档大纲插入一级标题。
 * as 决定渲染为哪个标签：该块在页面大纲中确实是一级标题时写 as="h1"（或 hN）。
 */
export const XhPageHeaderTitle = defineComponent({
  name: 'XhPageHeaderTitle',
  props: {
    as: { type: String, default: 'div' },
  },
  // 标题：标签由 as 决定，缺省 div
  setup(props, { slots }) {
    const ctx = usePageHeaderContext()
    return () => h(props.as, ctx.api.value.getTitleProps(), slots.default?.())
  },
})

// 标题下方的说明文字
export const XhPageHeaderDescription = defineComponent({
  name: 'XhPageHeaderDescription',
  // 说明位
  setup(_, { slots }) {
    const ctx = usePageHeaderContext()
    return () => h('div', ctx.api.value.getDescriptionProps(), slots.default?.())
  },
})

// 操作槽只排版，按钮由作者放进插槽
export const XhPageHeaderExtra = defineComponent({
  name: 'XhPageHeaderExtra',
  // 操作位
  setup(_, { slots }) {
    const ctx = usePageHeaderContext()
    return () => h('div', ctx.api.value.getExtraProps(), slots.default?.())
  },
})

// 页脚整行另起，装描述、标签页或一组摘要
export const XhPageHeaderFooter = defineComponent({
  name: 'XhPageHeaderFooter',
  // 页脚位
  setup(_, { slots }) {
    const ctx = usePageHeaderContext()
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhPageHeaderBackTriggerProps = PropsOf<typeof XhPageHeaderBackTrigger>
export type XhPageHeaderBreadcrumbProps = PropsOf<typeof XhPageHeaderBreadcrumb>
export type XhPageHeaderDescriptionProps = PropsOf<typeof XhPageHeaderDescription>
export type XhPageHeaderExtraProps = PropsOf<typeof XhPageHeaderExtra>
export type XhPageHeaderFooterProps = PropsOf<typeof XhPageHeaderFooter>
export type XhPageHeaderMediaProps = PropsOf<typeof XhPageHeaderMedia>
export type XhPageHeaderRootProps = PropsOf<typeof XhPageHeaderRoot>
export type XhPageHeaderTitleProps = PropsOf<typeof XhPageHeaderTitle>
