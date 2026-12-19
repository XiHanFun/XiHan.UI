/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes } from '@xihan-ui/core'
import type { DescriptionsApi, DescriptionsItemProps, DescriptionsNodeMeta, DescriptionsProps } from './descriptions.types'
import { descriptionsAnatomy } from './descriptions.anatomy'

const parts = descriptionsAnatomy.build()

// Descriptions 无状态机：一组只读的「标签 + 取值」，属性全部由 props 算出。
// 各部件都不写 role：标签与取值的配对关系靠作者写的标签表达（dl 里的 dt / dd 天然成对），
// 组件只给身份与排版。
export function connectDescriptions<T extends PropTypes>(
  props: DescriptionsProps,
  normalize: NormalizeProps<T>,
): DescriptionsApi<T> {
  // 四个轴只落在根上，每格从这里继承私有槽，子部件不重复标注
  const rootAttrs = {
    ...parts.root.attrs,
    // 列数如实落成字符串，两个适配器写到 DOM 上的值一致
    'data-columns': props.columns == null ? undefined : String(props.columns),
    'data-placement': props.placement,
    'data-size': props.size,
    // 形态不写就落 ghost：皮肤基础规则即该档，缺省外观不变
    'data-variant': props.variant ?? 'ghost',
  }

  // 跨列数钳进 1 到当前列数之间；列数没给即整份只有一列，跨列无从谈起
  const columns = props.columns ?? 1
  // 算一格实际跨几列：没写返回 undefined，写了就钳进 1 到列数之间
  const spanOf = (item?: DescriptionsItemProps): number | undefined => {
    // 没写 span：不发任何声明，由皮肤按默认的一列排
    if (item?.span == null)
      return undefined
    return Math.min(Math.max(Math.trunc(item.span), 1), columns)
  }

  // 条目身份没写就取下标：展示型条目没有焦点与状态，按位置复用节点不出错
  const collection: DescriptionsNodeMeta[] = (props.collection ?? []).map((node, index) => ({
    value: node.value ?? String(index),
    index,
    label: node.label,
    content: node.content == null ? '' : String(node.content),
    span: node.span,
  }))

  return {
    collection,

    getRootProps: () => normalize.element(rootAttrs),

    // 头部与根是兄弟，继承不到根上的尺寸档：自己再落一次
    getHeaderProps: () => normalize.element({
      ...parts.header.attrs,
      'data-size': props.size,
    }),
    getTitleProps: () => normalize.element(parts.title.attrs),
    getExtraProps: () => normalize.element(parts.extra.attrs),

    // 跨列数落成一个私有槽交给皮肤，不直接写 grid-column：
    // 内联的 grid-column 盖过皮肤里所有规则，窄档「一行只摆一组」就对带 span 的格失效，
    // 那一格反而比不带 span 的窄。写成槽之后由皮肤逐档决定这个数认不认
    getItemProps: (item) => {
      const span = spanOf(item)
      return normalize.element({
        ...parts.item.attrs,
        // 没写 span 就一条声明都不发：皮肤在这个部件上已经声明了默认的一列，
        // 发一条空串等于让每个格子都平白多一个 style 属性
        ...(span == null ? {} : { style: { '--xh-_descriptions-item-span': String(span) } }),
      })
    },

    getLabelProps: () => normalize.element(parts.label.attrs),
    getValueProps: () => normalize.element(parts.value.attrs),
  }
}
