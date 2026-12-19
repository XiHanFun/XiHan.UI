/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, IconNode, IconRecord, Tone } from '@xihan-ui/core'
import type { IconFlip, IconProps, IconRotate, IconSize, IconWeight } from '@xihan-ui/headless'
import type { FunctionalComponent, PropType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { connectIcon, iconStructure } from '@xihan-ui/headless'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useIcon } from './use-icon'

/**
 * 把一个图元节点建为 VNode，递归到底。
 * 标签与属性名逐字透传（连字符与大小写都保留），命名空间由 Vue 从父 `<svg>` 向下传递。
 */
function renderNode(node: IconNode): VNode {
  return h(node.tag, node.attrs as Record<string, unknown> | undefined, node.children?.map(renderNode))
}

const NO_PROPS: IconProps = {}

/** glyph 空壳：只带解剖标记，图元由标准结构的内容回调铺进来。 */
const XhIconGlyph: FunctionalComponent = (_, { slots }) =>
  h('g', connectIcon(NO_PROPS, vueNormalize).getGlyphProps(), slots.default?.())

/** 标准结构里各部件对应的组件。 */
const ICON_PARTS = { glyph: XhIconGlyph }

/**
 * 根 `<svg>` 里照 headless 的 iconStructure 铺一层 `<g>` 空壳，图元铺在空壳中。
 * 默认插槽给出内容时改由插槽内容填充根，元素不再生成 glyph 与图元；
 * 判据是插槽产出中有真正会渲染出内容的节点：既不是插槽函数是否存在（宿主可能恒传一个插槽），
 * 也不是产出数组非空（`v-if` 为假时产出中还剩一个注释节点）。
 */
export const XhIcon = defineComponent({
  name: 'XhIcon',
  // 缺省值由 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    icon: { type: Object as PropType<IconRecord> },
    label: { type: String },
    size: { type: String as PropType<IconSize> },
    weight: { type: String as PropType<IconWeight> },
    tone: { type: String as PropType<Tone> },
    frame: { type: String as PropType<ActionVariant> },
    rotate: { type: [Number, String] as PropType<IconRotate | string> },
    flip: { type: String as PropType<IconFlip> },
  },
  // 合并全局缺省并登记 icon；有真正会渲染的插槽内容就用插槽，否则按标准结构铺 glyph 空壳并填入图元
  setup(props, { slots }) {
    const ctx = useIcon(withXhConfig('icon', props) as IconProps)
    return () => {
      const authored = slots.default?.()
      return h(
        'svg',
        ctx.api.value.getRootProps(),
        slotPaints(authored)
          ? authored
          : renderStructure(iconStructure(), ICON_PARTS, () => ctx.api.value.nodes.map(renderNode)),
      )
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhIconProps = PropsOf<typeof XhIcon>
