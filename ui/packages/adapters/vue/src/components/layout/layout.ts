/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { LayoutBreakpoint, LayoutSchema, LayoutSiderPlacement, LayoutSiderPresentation } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { provideLayout, useLayoutContext } from './context'
import { useLayout } from './use-layout'

type LayoutProps = LayoutSchema['props']

/** 各段一律渲染为 div：地标（banner / navigation / main / contentinfo）由作者自行标注。 */
export const XhLayoutRoot = defineComponent({
  name: 'XhLayoutRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    siderCollapsed: { type: Boolean, default: undefined },
    defaultSiderCollapsed: Boolean,
    siderWidth: { type: String },
    siderCollapsedWidth: { type: String },
    siderPlacement: { type: String as PropType<LayoutSiderPlacement> },
    siderBreakpoint: { type: String as PropType<LayoutBreakpoint> },
    siderPresentation: { type: String as PropType<LayoutSiderPresentation> },
    headerFixed: Boolean,
    siderFixed: Boolean,
    split: Boolean,
  },
  // sider-collapsed-change 携带 { collapsed }，update:siderCollapsed 携带裸布尔
  emits: {
    'sider-collapsed-change': (_details: PayloadOf<LayoutProps, 'onSiderCollapsedChange'>) => true,
    'update:siderCollapsed': (_siderCollapsed: PayloadOf<LayoutProps, 'onSiderCollapsedChange'>['collapsed']) => true,
    'sider-breakpoint-change': (_details: PayloadOf<LayoutProps, 'onSiderBreakpointChange'>) => true,
  },
  // 依次：把折叠与断点变化转成组件事件、建状态机并连接、向子段提供上下文、渲染根 div
  setup(props, { slots, emit }) {
    const notify: LayoutProps['onSiderCollapsedChange'] = (details) => {
      emit('sider-collapsed-change', details)
      emit('update:siderCollapsed', details.collapsed)
    }
    const notifyBreakpoint: LayoutProps['onSiderBreakpointChange'] = details => emit('sider-breakpoint-change', details)
    const ctx = useLayout(props as LayoutProps, notify, notifyBreakpoint)
    provideLayout(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.())
  },
})

export const XhLayoutHeader = defineComponent({
  name: 'XhLayoutHeader',
  // 取布局上下文，渲染页头 div
  setup(_, { slots }) {
    const ctx = useLayoutContext()
    return () => h('div', ctx.api.value.getHeaderProps(), slots.default?.())
  },
})

// 覆盖档铺在内容之上的遮罩：点它收起侧栏。写在 XhLayoutSider 之前，两层同一个层号
export const XhLayoutSiderBackdrop = defineComponent({
  name: 'XhLayoutSiderBackdrop',
  // 取布局上下文，渲染遮罩 div
  setup(_, { slots }) {
    const ctx = useLayoutContext()
    return () => h('div', ctx.api.value.getSiderBackdropProps(), slots.default?.())
  },
})

export const XhLayoutSider = defineComponent({
  name: 'XhLayoutSider',
  // 取布局上下文，渲染侧栏 div
  setup(_, { slots }) {
    const ctx = useLayoutContext()
    return () => h('div', ctx.api.value.getSiderProps(), slots.default?.())
  },
})

export const XhLayoutContent = defineComponent({
  name: 'XhLayoutContent',
  // 取布局上下文，渲染内容 div
  setup(_, { slots }) {
    const ctx = useLayoutContext()
    return () => h('div', ctx.api.value.getContentProps(), slots.default?.())
  },
})

export const XhLayoutFooter = defineComponent({
  name: 'XhLayoutFooter',
  // 取布局上下文，渲染页脚 div
  setup(_, { slots }) {
    const ctx = useLayoutContext()
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

// 折叠把手渲染成原生 button：Enter/Space 的激活交给平台
export const XhLayoutSiderTrigger = defineComponent({
  name: 'XhLayoutSiderTrigger',
  // 取布局上下文，渲染折叠把手 button
  setup(_, { slots }) {
    const ctx = useLayoutContext()
    return () => h('button', ctx.api.value.getSiderTriggerProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhLayoutContentProps = PropsOf<typeof XhLayoutContent>
export type XhLayoutFooterProps = PropsOf<typeof XhLayoutFooter>
export type XhLayoutHeaderProps = PropsOf<typeof XhLayoutHeader>
export type XhLayoutRootProps = PropsOf<typeof XhLayoutRoot>
export type XhLayoutSiderProps = PropsOf<typeof XhLayoutSider>
export type XhLayoutSiderBackdropProps = PropsOf<typeof XhLayoutSiderBackdrop>
export type XhLayoutSiderTriggerProps = PropsOf<typeof XhLayoutSiderTrigger>
