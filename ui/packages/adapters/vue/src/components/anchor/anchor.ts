/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { AnchorApi, AnchorNode, AnchorSchema, AnchorTranslations } from '@xihan-ui/headless'
import type { PropType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { anchorStructure } from '@xihan-ui/headless'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { renderStructure } from '../../runtime/structure'
import { provideAnchor, useAnchorContext } from './context'
import { useAnchor } from './use-anchor'

type AnchorProps = AnchorSchema['props']

/** 根节点渲染为 nav 地标 */
export const XhAnchorRoot = defineComponent({
  name: 'XhAnchorRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    value: { type: String as PropType<string | null> },
    defaultValue: { type: String as PropType<string | null> },
    /** 目录数据：目标区块的 id 或 `{ value, label }`；不写默认插槽时按它铺出标准结构。 */
    collection: { type: Array as PropType<readonly AnchorNode[]> },
    offset: { type: Number },
    bounds: { type: Number },
    smooth: { type: Boolean, default: undefined },
    orientation: { type: String as PropType<Orientation> },
    dir: { type: String as PropType<Direction> },
    translations: { type: Object as PropType<Partial<AnchorTranslations>> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    /** 判定线所依附的滚动容器，默认挂在窗口上；经 refs 交给观察器。 */
    target: { type: Object as PropType<HTMLElement | null> },
  },
  // value-change 携带 { value }，update:value 携带裸值
  emits: {
    'value-change': (_details: PayloadOf<AnchorProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<AnchorProps, 'onValueChange'>['value']) => true,
  },
  // 先把值变化同时发成 value-change 与 update:value；合并全局配置后起机器并提供上下文；
  // 根渲染为 nav，没写默认插槽时按 collection 铺标准结构
  setup(props, { slots, emit }) {
    const notify: AnchorProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    // 传响应式 props 对象本身而非快照，供机器每次读时重新展开
    const ctx = useAnchor(withXhConfig('anchor', props) as AnchorProps, notify, () => props.target ?? null)
    provideAnchor(ctx)
    return () => h('nav', ctx.api.value.getRootProps(), slots.default ? slots.default() : renderDefaultStructure(ctx.api.value))
  },
})

// 用 ul 而非 div：目录是一组并列的去处，读屏会念"列表，共 n 项"；不用 ol，目录没有层级顺序语义。
export const XhAnchorList = defineComponent({
  name: 'XhAnchorList',
  // 目录列表：ref 交给机器，用来量指示条与按列表查找链接
  setup(_, { slots }) {
    const ctx = useAnchorContext()
    return () => h('ul', {
      ...ctx.api.value.getListProps(),
      ref: (el: unknown) => { ctx.listRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhAnchorItem = defineComponent({
  name: 'XhAnchorItem',
  // 目录条目
  setup(_, { slots }) {
    const ctx = useAnchorContext()
    return () => h('li', ctx.api.value.getItemProps(), slots.default?.())
  },
})

/** href 由 value 派生为 `#id`；smooth 关闭时退化为原生片段跳转 */
export const XhAnchorLink = defineComponent({
  name: 'XhAnchorLink',
  props: {
    value: { type: String, required: true },
  },
  // 链接：href 与当前态来自 connect，点击由 connect 决定走平滑滚动还是原生跳转
  setup(props, { slots }) {
    const ctx = useAnchorContext()
    return () => h(
      'a',
      ctx.api.value.getLinkProps({ value: props.value }),
      slots.default?.(),
    )
  },
})

/** 链接中的文字载体：链接内另有图标时，省略号只裁剪这一段 */
export const XhAnchorLinkText = defineComponent({
  name: 'XhAnchorLinkText',
  // 链接内的文字载体
  setup(_, { slots }) {
    const ctx = useAnchorContext()
    return () => h('span', ctx.api.value.getLinkTextProps(), slots.default?.())
  },
})

/** 指示条容器，位置由状态机计算后写入内联样式；渲染为 li 以 list 为定位参照系 */
export const XhAnchorIndicator = defineComponent({
  name: 'XhAnchorIndicator',
  // 指示条：位置由机器量好后写进内联样式
  setup() {
    const ctx = useAnchorContext()
    return () => h('li', ctx.api.value.getIndicatorProps())
  },
})

/** 标准结构里各部件对应的组件。 */
const ANCHOR_PARTS = {
  list: XhAnchorList,
  item: XhAnchorItem,
  link: XhAnchorLink,
  indicator: XhAnchorIndicator,
}

/** 未写默认插槽时照 anchorStructure 铺开的目录，与 Web Components 不写部件时元素生成的节点出自同一份。 */
function renderDefaultStructure(api: AnchorApi): VNode[] {
  return renderStructure(anchorStructure(api), ANCHOR_PARTS)
}

// 各组件接受的 props，与 React 同名
export type XhAnchorIndicatorProps = PropsOf<typeof XhAnchorIndicator>
export type XhAnchorItemProps = PropsOf<typeof XhAnchorItem>
export type XhAnchorLinkProps = PropsOf<typeof XhAnchorLink>
export type XhAnchorLinkTextProps = PropsOf<typeof XhAnchorLinkText>
export type XhAnchorListProps = PropsOf<typeof XhAnchorList>
export type XhAnchorRootProps = PropsOf<typeof XhAnchorRoot>
