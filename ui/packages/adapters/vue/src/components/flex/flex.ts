/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FlexProps } from '@xihan-ui/headless'
import type { PropType, Slot, SlotsType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { connectFlex } from '@xihan-ui/headless'
import { Comment, computed, defineComponent, Fragment, h, Text } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { provideFlex, useFlexContext } from './context'

/**
 * 分隔符部件。写 `split` 插槽时组件在每道缝隙中自动铺设一个，
 * 手写它也能得到同一种结构：两条路径产出的 DOM 完全一致。
 */
export const XhFlexSplit = defineComponent({
  name: 'XhFlexSplit',
  // 分隔符：渲染成 span，属性取自 connect
  setup(_, { slots }) {
    const ctx = useFlexContext()
    return () => h('span', ctx.api.value.getSplitProps(), slots.default?.())
  },
})

/**
 * 把默认插槽摊平为一个个子项。
 *
 * `v-for` 产出的是一个片段而不是若干节点，不摊平就整段算一个子项，分隔符只会插在整段的两端；
 * `v-if` 为假留下的注释节点与模板缩进留下的空白文本不渲染任何像素，保留会插出两条相邻的分隔符。
 */
function flexItems(nodes: readonly VNode[]): VNode[] {
  const items: VNode[] = []
  // 摊平：注释节点丢掉，空白文本丢掉，片段展开成里面的子项，其余保留
  for (const node of nodes) {
    // v-if 为假留下的注释节点：不渲染任何像素，丢掉
    if (node.type === Comment)
      continue
    // 文本节点：只有空白的是模板缩进，丢掉
    if (node.type === Text) {
      if (String(node.children ?? '').trim() !== '')
        items.push(node)
      continue
    }
    // v-for 等产出的片段：展开成里面的子项
    if (node.type === Fragment && Array.isArray(node.children)) {
      items.push(...flexItems(node.children as VNode[]))
      continue
    }
    items.push(node)
  }
  return items
}

/**
 * 在每两个子项之间铺设一个分隔符部件。
 * 插槽逐缝隙重新求值：同一份 vnode 挂在两处会被后一处替换。
 */
function interleave(items: readonly VNode[], split: Slot): VNode[] {
  const out: VNode[] = []
  items.forEach((item, index) => {
    // 第一项之前不放分隔符
    if (index > 0)
      out.push(h(XhFlexSplit, { key: `xh-flex-split-${index}` }, () => split()))
    out.push(item)
  })
  return out
}

export const XhFlex = defineComponent({
  name: 'XhFlex',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    // 四条排版轴都兼收断点对象，逐档写各自的取值
    orientation: { type: [String, Object] as PropType<FlexProps['orientation']> },
    align: { type: [String, Object] as PropType<FlexProps['align']> },
    justify: { type: [String, Object] as PropType<FlexProps['justify']> },
    gap: { type: [String, Object] as PropType<FlexProps['gap']> },
    wrap: Boolean,
    inline: Boolean,
  },
  slots: Object as SlotsType<{
    /** 子项，按写入的顺序排列。 */
    default?: () => VNode[]
    /** 分隔符的内容：写了它，组件在每两个子项之间各铺设一个分隔符部件，逐缝隙重新求值一次。 */
    split?: () => VNode[]
  }>,
  // 属性取 connect 的结果；渲染时先摊平默认插槽，写了 split 插槽才在每两项之间插入分隔符
  setup(props, { slots }) {
    const api = computed(() => connectFlex(props as FlexProps, vueNormalize))
    provideFlex({ api })
    return () => {
      const children = slots.default?.() ?? []
      // 没写分隔符插槽时原样交出去，不摊平：摊平会打散 v-for 的片段，白白丢掉它的复用信息
      const content = slots.split ? interleave(flexItems(children), slots.split) : children
      return h('div', api.value.getRootProps(), content)
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhFlexProps = PropsOf<typeof XhFlex>
export type XhFlexSplitProps = PropsOf<typeof XhFlexSplit>
