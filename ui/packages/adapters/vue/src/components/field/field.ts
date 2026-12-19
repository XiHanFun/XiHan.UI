/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FieldStructureOptions } from '@xihan-ui/headless'
import type { SlotsType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { isRoleMarker } from '@xihan-ui/core'
import { fieldStructure, hasNamingContent } from '@xihan-ui/headless'
import { defineComponent, h, ref } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { withoutScopeClass } from '../../runtime/merge-props'
import { renderStructure } from '../../runtime/structure'
import { useOptionalFormContext, useOptionalFormField } from '../form/context'
import { useFormControlProps } from '../form/use-form-control'
import { provideField, useFieldContext } from './context'
import { useField, useFieldPartPresence } from './use-field'

export const XhFieldRoot = defineComponent({
  name: 'XhFieldRoot',
  // 三个布尔缺省 undefined：在 XhFormFieldGroup 里没写就从表单上下文自取，写了以写的为准
  props: {
    /** 标题文字。不写默认插槽时铺 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 说明文字。不写默认插槽时铺说明部件；需要放置其他内容时改用 description 插槽。 */
    description: { type: String },
    /** 错误文案。不写默认插槽时给了（空串也算）就铺错误文案部件，空串时在表单里自取该项的错误。 */
    errorText: { type: String },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    // 控件节点的 id，不占用根节点自己的 DOM id
    controlId: { type: String },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[]
    label?: () => VNode[]
    control?: () => VNode[]
    description?: () => VNode[]
    errorText?: () => VNode[]
  }>,
  // 依次：接上字段集禁用并建字段上下文、提供给子部件，最后渲染（写了默认插槽用作者的，否则按属性与具名插槽铺缺省结构）
  setup(props, { slots }) {
    // 字段集压下来的作用域禁用也落到字段上：标题与说明随组内控件一起变淡
    const ctx = useField(withXhConfig('field', useFormControlProps(props)), useFieldsetDisabled())
    provideField(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default
      ? slots.default()
      : renderDefaultStructure(
          { label: props.label, description: props.description, errorText: props.errorText },
          { 'label': slots.label, 'control': slots.control, 'description': slots.description, 'error-text': slots.errorText },
        ))
  },
})

export const XhFieldLabel = defineComponent({
  name: 'XhFieldLabel',
  // 登记标题部件在场，渲染原生 label
  setup(_, { slots }) {
    const ctx = useFieldContext()
    useFieldPartPresence(ctx, 'label')
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

/** 默认插槽的载荷：控件节点应挂载的那组属性，作者把它交给自己渲染的控件。 */
export type FieldControlSlotProps = Record<string, unknown>

/**
 * 去掉角色标记，只保留接线属性（id、aria-* 与状态位）。
 *
 * 角色标记含解剖两位、家族标记（data-xh-*）与皮肤挂载类（xh-scope-*）：control 投影了 Field Chrome 的视觉盒标记，
 * 落到薄封装的根上会在封装自己的视觉盒外再画一层壳；挂载类落到别的组件的根上（它自带 data-part="root"），
 * 那个根会被字段根的皮肤选中，排布跟着变。
 */
export function wiringOnly(controlProps: Record<string, unknown>): Record<string, unknown> {
  const rest: Record<string, unknown> = {}
  // 去掉解剖、家族与挂载类这些角色标记，其余属性保留
  for (const [key, value] of Object.entries(controlProps)) {
    if (!isRoleMarker(key))
      rest[key] = value
  }
  return withoutScopeClass(rest)
}

export const XhFieldControl = defineComponent({
  name: 'XhFieldControl',
  props: {
    /**
     * 把接线属性合并到唯一的子节点上，默认开启。
     *
     * 子节点是薄封装（根不是可聚焦元素）时关闭它：属性只经插槽载荷交出，
     * 由封装内部调用 useFieldControl 绑定到真实控件上。
     */
    asChild: { type: Boolean, default: true },
  },
  slots: Object as SlotsType<{
    default?: (props: FieldControlSlotProps) => VNode[]
  }>,
  // 登记控件部件在场；asChild 开着把接线属性合并到唯一子节点上，关着则只经插槽交出
  setup(props, { slots }) {
    const ctx = useFieldContext()
    // control 在场：label 的 for 指向它；不在场时由字段代为聚焦库内控件
    useFieldPartPresence(ctx, 'control')
    return () => {
      const controlProps = ctx.api.value.getControlProps()
      // control props 经 slot props 交给作者，控件节点由作者渲染
      const children = slots.default?.(controlProps) ?? []
      // 手工接线必须显式关闭 asChild，不能根据无效结构猜测作者意图。
      if (!props.asChild)
        return children
      return mergeIntoChild(children, controlProps, 'field/control')
    }
  },
})

export const XhFieldDescription = defineComponent({
  name: 'XhFieldDescription',
  // 登记说明在场（读不出文字的不算），渲染说明段
  setup(_, { slots }) {
    const ctx = useFieldContext()
    const el = ref<HTMLElement | null>(null)
    // 读不出一句话的说明不进描述链
    useFieldPartPresence(ctx, 'description', () => el.value != null && hasNamingContent(el.value))
    return () => h('p', { ...ctx.api.value.getDescriptionProps(), ref: el }, slots.default?.())
  },
})

export const XhFieldErrorText = defineComponent({
  name: 'XhFieldErrorText',
  // 登记错误文案部件在场，渲染错误文案段；没有内容时在表单里自取该项错误
  setup(_, { slots }) {
    const ctx = useFieldContext()
    useFieldPartPresence(ctx, 'errorText')
    const form = useOptionalFormContext()
    const handle = useOptionalFormField()
    // 节点常挂，靠 hidden 显隐；插槽没给内容时在表单里自取该字段的错误文案
    return () => {
      const kids = slots.default?.()
      const auto = (!kids || kids.length === 0) && form && handle
        ? form.api.value.getFieldError(handle.name())
        : undefined
      return h('p', ctx.api.value.getErrorTextProps(), kids?.length ? kids : auto)
    }
  },
})

/** 标准结构里各部件对应的组件；控件是出口，原样放作者给的内容。 */
const FIELD_PARTS = {
  'label': XhFieldLabel,
  'description': XhFieldDescription,
  'error-text': XhFieldErrorText,
}

type FieldSectionSlots = Readonly<Partial<Record<'label' | 'control' | 'description' | 'error-text', () => VNode[]>>>

/**
 * 未写默认插槽时铺开的整套结构：照 headless 的 fieldStructure 渲，与 Web Components 不写部件时元素生成的节点出自同一份。
 * control 插槽的内容原样放在标题之后；标题、说明、错误文案取文字，或由同名插槽接管。
 */
function renderDefaultStructure(text: Pick<FieldStructureOptions, 'label' | 'description' | 'errorText'>, sections: FieldSectionSlots): VNode[] {
  const nodes = fieldStructure({ ...text, slotted: name => sections[name as keyof FieldSectionSlots] != null })
  return renderStructure(
    nodes,
    FIELD_PARTS,
    node => (node.slot ? sections[node.slot.name as keyof FieldSectionSlots]?.() : undefined),
    {},
    () => sections.control?.(),
  )
}

// 各组件接受的 props，与 React 同名
export type XhFieldControlProps = PropsOf<typeof XhFieldControl>
export type XhFieldDescriptionProps = PropsOf<typeof XhFieldDescription>
export type XhFieldErrorTextProps = PropsOf<typeof XhFieldErrorText>
export type XhFieldLabelProps = PropsOf<typeof XhFieldLabel>
export type XhFieldRootProps = PropsOf<typeof XhFieldRoot>
