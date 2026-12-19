/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FieldsetProps, FieldsetTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { fieldsetStructure, hasNamingContent } from '@xihan-ui/headless'
import { computed, defineComponent, h, ref } from 'vue'
import { provideXhConfig, useXhConfig, withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { renderStructure } from '../../runtime/structure'
import { provideFieldset, provideFieldsetOuterDisabled, useFieldsetContext, useFieldsetOuterDisabled } from './context'
import { useFieldset, useFieldsetPartPresence } from './use-fieldset'

export const XhFieldsetRoot = defineComponent({
  name: 'XhFieldsetRoot',
  // 三个布尔缺省 undefined：缺省值的事实源在 connect，写死 false 会挡住将来从上下文取值
  props: {
    /** 组标题文字。不写默认插槽时铺 legend 部件；需要放置其他内容时改用 legend 插槽。 */
    legend: { type: String },
    disabled: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<Partial<FieldsetTranslations>> },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[]
    legend?: () => VNode[]
    description?: () => VNode[]
    fieldGroup?: () => VNode[]
    errorText?: () => VNode[]
    actions?: () => VNode[]
  }>,
  // 依次：取外层与字段集的禁用、建上下文并提供给子部件，把整组禁用压进子树，最后渲染原生 fieldset（写了默认插槽用作者的，否则铺缺省结构）
  setup(props, { slots }) {
    const outer = useXhConfig()
    const fenced = useFieldsetDisabled()
    const configured = withXhConfig('fieldset', props) as FieldsetProps
    const ctx = useFieldset(configured, fenced)
    provideFieldset(ctx)
    // 整组禁用经作用域配置压进子树：组内组件库的控件各自拿到 disabled，行为与禁用面一起到位。
    // 原生 fieldset[disabled] 只管得住原生表单控件，滑块、取色区这类非原生交互节点与各家族的禁用面它够不着。
    // 外面那个原生 fieldset 带来的禁用不往下压：组内的组件同在它里面，各自认得出来
    provideXhConfig(() => ({ disabled: configured.disabled || undefined }))
    provideFieldsetOuterDisabled(computed(() => outer.value.disabled === true))
    // 必须是原生 <fieldset>：整组禁用连坐组内控件是浏览器给的，换成 div 就只剩一层灰样式
    return () => h('fieldset', ctx.api.value.getRootProps(), slots.default
      ? slots.default()
      : renderDefaultStructure(props.legend, {
          'legend': slots.legend,
          'description': slots.description,
          'field-group': slots.fieldGroup,
          'error-text': slots.errorText,
          'actions': slots.actions,
        }))
  },
})

export const XhFieldsetLegend = defineComponent({
  name: 'XhFieldsetLegend',
  // 登记 legend 的上下文，里面的控件恢复成外层的禁用，渲染原生 legend
  setup(_, { slots }) {
    const ctx = useFieldsetContext()
    // legend 里的控件不吃本组的禁用（原生语义：首个 legend 内的控件不受所在 fieldset 禁用），恢复成外层的
    const outer = useFieldsetOuterDisabled()
    provideXhConfig(() => ({ disabled: outer?.value ?? false }))
    // 原生 <legend> 只有作为 <fieldset> 的首个子节点时才充当这一组的名字
    return () => h('legend', ctx.api.value.getLegendProps(), slots.default?.())
  },
})

export const XhFieldsetDescription = defineComponent({
  name: 'XhFieldsetDescription',
  // 登记说明在场（读不出文字的不算），渲染说明段
  setup(_, { slots }) {
    const ctx = useFieldsetContext()
    const el = ref<HTMLElement | null>(null)
    // 读不出一句话的说明不进描述链
    useFieldsetPartPresence(ctx, 'description', () => el.value != null && hasNamingContent(el.value))
    return () => h('p', { ...ctx.api.value.getDescriptionProps(), ref: el }, slots.default?.())
  },
})

/** 把并排的几个字段圈为一段；纯排版。 */
export const XhFieldsetFieldGroup = defineComponent({
  name: 'XhFieldsetFieldGroup',
  // 渲染字段区容器
  setup(_, { slots }) {
    const ctx = useFieldsetContext()
    return () => h('div', ctx.api.value.getFieldGroupProps(), slots.default?.())
  },
})

/** 组末尾的按钮行；纯排版。 */
export const XhFieldsetActions = defineComponent({
  name: 'XhFieldsetActions',
  // 渲染按钮行
  setup(_, { slots }) {
    const ctx = useFieldsetContext()
    return () => h('div', ctx.api.value.getActionsProps(), slots.default?.())
  },
})

export const XhFieldsetErrorText = defineComponent({
  name: 'XhFieldsetErrorText',
  // 登记错误文案在场，渲染错误文案段
  setup(_, { slots }) {
    const ctx = useFieldsetContext()
    useFieldsetPartPresence(ctx, 'errorText')
    // 节点常挂，靠 hidden 显隐：活区要先在场才播报得出来，卸载重挂读屏读不到
    return () => h('p', ctx.api.value.getErrorTextProps(), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const FIELDSET_PARTS = {
  'legend': XhFieldsetLegend,
  'description': XhFieldsetDescription,
  'field-group': XhFieldsetFieldGroup,
  'error-text': XhFieldsetErrorText,
  'actions': XhFieldsetActions,
}

type FieldsetSectionSlots = Readonly<Partial<Record<'legend' | 'description' | 'field-group' | 'error-text' | 'actions', () => VNode[]>>>

/**
 * 未写默认插槽时铺开的整套结构：照 headless 的 fieldsetStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。组标题恒在，其余给了哪个插槽才铺哪一段。
 */
function renderDefaultStructure(legend: string | undefined, sections: FieldsetSectionSlots): VNode[] {
  const nodes = fieldsetStructure({ legend, slotted: name => sections[name as keyof FieldsetSectionSlots] != null })
  return renderStructure(nodes, FIELDSET_PARTS, node => (node.slot ? sections[node.slot.name as keyof FieldsetSectionSlots]?.() : undefined))
}

// 各组件接受的 props，与 React 同名
export type XhFieldsetActionsProps = PropsOf<typeof XhFieldsetActions>
export type XhFieldsetDescriptionProps = PropsOf<typeof XhFieldsetDescription>
export type XhFieldsetErrorTextProps = PropsOf<typeof XhFieldsetErrorText>
export type XhFieldsetFieldGroupProps = PropsOf<typeof XhFieldsetFieldGroup>
export type XhFieldsetLegendProps = PropsOf<typeof XhFieldsetLegend>
export type XhFieldsetRootProps = PropsOf<typeof XhFieldsetRoot>
