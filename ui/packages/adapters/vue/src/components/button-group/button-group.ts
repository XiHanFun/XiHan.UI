/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { ButtonGroupProps } from '@xihan-ui/headless'
import type { PropType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { connectButtonGroup } from '@xihan-ui/headless'
import { Comment, computed, defineComponent, Fragment, h, Text } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { provideButtonGroupContext } from './context'

/** 从实际调用推导 api 形状，避免再写一遍 normalize 的类型参数。 */
type VueButtonGroupApi = ReturnType<typeof connectButtonGroup>

/** 把插槽内容摊平：丢掉注释与文本节点，展开 Fragment，留下真正要渲染的各段。 */
function flattenChildren(children: readonly VNode[]): VNode[] {
  const result: VNode[] = []
  // 逐个子节点判断是跳过、展开还是保留
  for (const child of children) {
    // 注释与文本节点不是段：跳过
    if (child.type === Comment || child.type === Text)
      continue
    // Fragment：递归摊平里面的 VNode
    if (child.type === Fragment && Array.isArray(child.children)) {
      result.push(...flattenChildren(child.children.filter(value => typeof value === 'object') as VNode[]))
      continue
    }
    result.push(child)
  }
  return result
}

/** 摊平子节点；split 开启时在相邻两段之间插一条分隔线（装饰性，对读屏隐藏）。 */
function renderChildren(children: readonly VNode[], api: VueButtonGroupApi): VNode[] {
  const nodes = flattenChildren(children)
  // 不分段显示：直接用摊平后的子节点
  if (!api.split)
    return nodes
  // 第一段前面不加；其余每段前插分隔线，线的方向与组的排列方向垂直
  return nodes.flatMap((node, index) => index === 0
    ? [node]
    : [h('span', {
        'key': `separator-${index}`,
        'aria-hidden': true,
        'data-xh-button-group-separator': '',
        'data-orientation': api.orientation === 'horizontal' ? 'vertical' : 'horizontal',
        'data-disabled': api.disabled ? '' : undefined,
      }), node])
}

export const XhButtonGroup = defineComponent({
  name: 'XhButtonGroup',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    orientation: { type: String as PropType<'horizontal' | 'vertical'> },
    variant: { type: String as PropType<ActionVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    disabled: { type: Boolean, default: undefined },
    fullWidth: { type: Boolean, default: undefined },
    split: { type: Boolean, default: undefined },
  },
  // 落在禁用的原生 fieldset 里按禁用渲染；向各段 provide 禁用与形态；渲染 div，子节点摊平后按需插分隔线
  setup(props, { slots }) {
    const fenced = useFieldsetDisabled()
    const configured = withXhConfig('button-group', props) as ButtonGroupProps
    // 落在禁用的原生 fieldset 里时组自己按禁用渲
    const api = computed<VueButtonGroupApi>(() => connectButtonGroup(fenced.value ? { ...configured, disabled: true } : configured, vueNormalize))
    // 组内每一段收到的是真禁用：只打 data-* 的话按钮照样点得动。
    // 原生 fieldset 带来的那份不往下压：段同在那个 fieldset 里，各自认得出来，原生 disabled 交给浏览器
    // 组的 variant / tone / size 走同一条路下发，段自己写了的优先；段因此自带形态矩阵属性
    provideButtonGroupContext(computed(() => ({
      disabled: !!configured.disabled,
      variant: api.value.variant,
      tone: api.value.tone,
      size: api.value.size,
    })))
    // 组内每一段是作者放进插槽的按钮，直接当直接子节点摆
    return () => h(
      'div',
      api.value.getRootProps(),
      renderChildren(slots.default?.() ?? [], api.value),
    )
  },
})

// 各组件接受的 props，与 React 同名
export type XhButtonGroupProps = PropsOf<typeof XhButtonGroup>
