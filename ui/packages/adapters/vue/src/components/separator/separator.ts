/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { SeparatorAlign, SeparatorProps, SeparatorVariant } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { connectSeparator, separatorStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { provideSeparator, useSeparatorContext } from './context'

const separatorProps = {
  orientation: { type: String as PropType<'horizontal' | 'vertical'> },
  decorative: Boolean,
  variant: { type: String as PropType<SeparatorVariant> },
  dashed: { type: Boolean, default: undefined },
  align: { type: String as PropType<SeparatorAlign> },
} as const

/**
 * 分隔本身。默认插槽为空时它就是那条线；放入 XhSeparatorLine 与 XhSeparatorContent
 * 之后它改作容器，线由 line 绘制。
 */
export const XhSeparatorRoot = defineComponent({
  name: 'XhSeparatorRoot',
  props: separatorProps,
  // 按 props 算出分隔属性，提供给子部件，渲染根节点
  setup(props, { slots }) {
    const api = computed(() => connectSeparator(props as SeparatorProps, vueNormalize))
    provideSeparator({ api })
    return () => h('div', api.value.getRootProps(), slots.default?.())
  },
})

/** 分节文字两侧的线，纯装饰。 */
export const XhSeparatorLine = defineComponent({
  name: 'XhSeparatorLine',
  // 渲染一条线，属性取自根提供的 api
  setup() {
    const ctx = useSeparatorContext()
    return () => h('div', ctx.api.value.getLineProps())
  },
})

/** 夹在两条线中间的分节文字。 */
export const XhSeparatorContent = defineComponent({
  name: 'XhSeparatorContent',
  // 渲染夹在线中间的分节文字
  setup(_, { slots }) {
    const ctx = useSeparatorContext()
    return () => h('span', ctx.api.value.getContentProps(), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const SEPARATOR_PARTS = {
  line: XhSeparatorLine,
  content: XhSeparatorContent,
}

/**
 * 一步到位的写法：未提供插槽即为一条线；提供插槽后照 headless 的 separatorStructure 排为线、文字、线三段，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。
 *
 * 需要在分节文字中放置自定义结构（例如一个图标加一段文字）时改用
 * XhSeparatorRoot + XhSeparatorLine + XhSeparatorContent。
 */
export const XhSeparator = defineComponent({
  name: 'XhSeparator',
  props: separatorProps,
  // 有插槽内容才按线、文字、线三段铺结构；没有就只渲染根，根自己就是那条线
  setup(props, { slots }) {
    return () => {
      const content = slots.default?.()
      // 注释与空白不算给了文案：假分支与模板缩进都会留下节点，包进三段就是一条断开的线
      const painted = slotPaints(content)
      const nodes = separatorStructure({ slotted: name => name === 'content' && painted })
      return h(XhSeparatorRoot, props, () => renderStructure(nodes, SEPARATOR_PARTS, node => (node.slot ? content : undefined)))
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhSeparatorProps = PropsOf<typeof XhSeparator>
export type XhSeparatorContentProps = PropsOf<typeof XhSeparatorContent>
export type XhSeparatorLineProps = PropsOf<typeof XhSeparatorLine>
export type XhSeparatorRootProps = PropsOf<typeof XhSeparatorRoot>
