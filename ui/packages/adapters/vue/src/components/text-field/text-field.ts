/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { TextFieldApi, TextFieldInputHost, TextFieldSchema, TextFieldType } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { autoSizeTextarea, textFieldStructure } from '@xihan-ui/headless'
import { defineComponent, h, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderStructure } from '../../runtime/structure'
import { withHandlers } from '../../runtime/with-handlers'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { provideTextField, useTextFieldContext } from './context'
import { useTextField } from './use-text-field'

type TextFieldProps = TextFieldSchema['props']

/** 默认插槽的载荷：当前值、值状态标志与写值方法。 */
export type TextFieldRootSlotProps = Pick<
  TextFieldApi,
  'value' | 'empty' | 'atLimit' | 'count' | 'canClear' | 'setValue' | 'clear'
>

/** 字数部件默认插槽的载荷：当前字数、上限与已达上限的标志。 */
export type TextFieldCountSlotProps = Pick<TextFieldApi, 'count' | 'maxLength' | 'atLimit'>

export const XhTextFieldRoot = defineComponent({
  name: 'XhTextFieldRoot',
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    /** 标题文字。不写默认插槽时铺 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 不写默认插槽时输入框铺 textarea（多行，接入 autoSize 自动高度）；手写部件时由 XhTextFieldInput 的 as 决定。 */
    multiline: Boolean,
    // 缺席值 undefined 表示非受控
    value: { type: String },
    defaultValue: { type: String },
    type: { type: String as PropType<TextFieldType> },
    placeholder: { type: String },
    // undefined 才表示「本实例没说」，Form/Field 才能安全地下传状态；false 是显式顶掉继承。
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    name: { type: String },
    maxLength: { type: Number },
    /** 掩码：9 收数字、a 收字母、* 收字母或数字，其余字符是自动补上的分隔符。 */
    mask: { type: String },
    clearable: Boolean,
    showCount: Boolean,
    /** 在途：输入框报告 aria-busy，盒里露出一枚加载环；输入照常可用。 */
    loading: Boolean,
    autoSize: { type: [Boolean, Object] as PropType<TextFieldProps['autoSize']>, default: undefined },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<TextFieldProps['translations']> },
  },
  // value-change 携带 { value }，update:value 携带裸串
  emits: {
    'clear': () => true,
    'value-change': (_details: PayloadOf<TextFieldProps, 'onValueChange'>) => true,
    /** 单行输入框里按下回车，带当前值；输入法组合期间的回车不算。 */
    'value-commit': (_details: PayloadOf<TextFieldProps, 'onValueCommit'>) => true,
    'update:value': (_value: PayloadOf<TextFieldProps, 'onValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TextFieldRootSlotProps) => VNode[]
    label?: () => VNode[]
  }>,
  // 先把 value-change 同步成 update:value，再并入表单控件与全局配置建出机器；渲染时有默认插槽交给作者，否则按标准结构铺
  setup(props, { slots, emit }) {
    const notify: TextFieldProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    useFieldsetDisabled()
    const ctx = useTextField(withHandlers(withXhConfig('text-field', useFormControlProps(props)), { onClear: () => emit('clear'), onValueCommit: (details: PayloadOf<TextFieldProps, 'onValueCommit'>) => emit('value-commit', details) }) as TextFieldProps, notify)
    provideTextField(ctx)
    return () => {
      const api = ctx.api.value
      return h('div', api.getRootProps(), slots.default
        ? slots.default({
            value: api.value,
            empty: api.empty,
            atLimit: api.atLimit,
            count: api.count,
            canClear: api.canClear,
            setValue: api.setValue,
            clear: api.clear,
          })
        : renderDefaultStructure(api, { label: props.label, multiline: props.multiline }, slots.label))
    }
  },
})

export const XhTextFieldLabel = defineComponent({
  name: 'XhTextFieldLabel',
  // 标题部件：渲出来就登记，让输入框的 aria-labelledby 指向它
  setup(_, { slots }) {
    const ctx = useTextFieldContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    // 必须是原生 <label>，connect 把 for 写向 input
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhTextFieldControl = defineComponent({
  name: 'XhTextFieldControl',
  // 视觉盒部件：输入框与清空按钮的容器
  setup(_, { slots }) {
    const ctx = useTextFieldContext()
    // 视觉盒：输入框与清空按钮都放进来，皮肤把描边、底色、聚焦环画在它身上
    return () => h('div', ctx.api.value.getControlProps(), slots.default?.())
  },
})

export const XhTextFieldInput = defineComponent({
  name: 'XhTextFieldInput',
  props: {
    /** 输入框渲染为哪个标签，默认 input；写 textarea 即多行宿主，接入 autoSize 自动高度。 */
    as: { type: String as PropType<TextFieldInputHost>, default: 'input' },
  },
  // 输入框部件：渲染 input 或 textarea，叠上字段接线；多行宿主按 autoSize 量高
  setup(props) {
    // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
    const fieldWiring = useFieldStateWiring()
    // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
    const fieldLabel = useFieldLabelWiring()
    const ctx = useTextFieldContext()
    const el = ref<HTMLTextAreaElement | null>(null)
    // 记下多行宿主节点；宿主换了节点时旧 textarea 归还内联样式
    const setInputRef = (node: unknown): void => {
      const next = props.as === 'textarea' ? node as HTMLTextAreaElement | null : null
      // 宿主换了节点（input 与 textarea 互换）：旧 textarea 归还内联样式
      if (el.value && el.value !== next)
        autoSizeTextarea(el.value, false)
      el.value = next
    }
    // 按当前 autoSize 给多行宿主量一次高
    const syncAutoSize = (): void => {
      // 当前宿主是单行 input：没有 textarea 可量
      if (el.value)
        autoSizeTextarea(el.value, ctx.api.value.autoSize)
    }
    // 模板 ref 赋值时节点尚未接入 Document；挂载及更新提交后再量，程序化写值与配置变化也走这条。
    onMounted(syncAutoSize)
    onUpdated(syncAutoSize)
    onBeforeUnmount(() => {
      // 卸载前归还接管的内联样式，放掉节点引用
      if (el.value)
        autoSizeTextarea(el.value, false)
      el.value = null
    })
    // 自己渲染宿主节点，label 的 for 指向它
    return () => h(props.as, fieldLabel.value({
      ...fieldWiring.value,
      ...ctx.api.value.getInputProps({ as: props.as }),
      ref: setInputRef,
    }))
  },
})

export const XhTextFieldPrefix = defineComponent({
  name: 'XhTextFieldPrefix',
  // 前缀部件：装饰段（货币符、图标等）
  setup(_, { slots }) {
    const ctx = useTextFieldContext()
    return () => h('span', ctx.api.value.getPrefixProps(), slots.default?.())
  },
})

export const XhTextFieldSuffix = defineComponent({
  name: 'XhTextFieldSuffix',
  // 后缀部件：装饰段（单位、图标等）
  setup(_, { slots }) {
    const ctx = useTextFieldContext()
    return () => h('span', ctx.api.value.getSuffixProps(), slots.default?.())
  },
})

/** 在途指示：盒里输入框之后的一枚加载环，未开启 loading 时收起；对读屏隐藏，在途经输入框的 aria-busy 上报。 */
export const XhTextFieldLoading = defineComponent({
  name: 'XhTextFieldLoading',
  // 在途指示部件：没开 loading 时由 connect 收起
  setup(_, { slots }) {
    const ctx = useTextFieldContext()
    return () => h('span', ctx.api.value.getLoadingProps(), slots.default?.())
  },
})

export const XhTextFieldClearTrigger = defineComponent({
  name: 'XhTextFieldClearTrigger',
  // 清空按钮部件：点击清值并通知 clear，焦点回到输入框
  setup(_, { slots }) {
    const ctx = useTextFieldContext()
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

/** 字数：未写内容时渲染 `已用 / 上限`，未设上限时只渲染已用。 */
export const XhTextFieldCount = defineComponent({
  name: 'XhTextFieldCount',
  slots: Object as SlotsType<{
    default?: (props: TextFieldCountSlotProps) => VNode[]
  }>,
  // 字数部件：没写插槽时显示「已用 / 上限」，没设上限只显示已用
  setup(_, { slots }) {
    const ctx = useTextFieldContext()
    return () => {
      const api = ctx.api.value
      const fallback = api.maxLength === undefined ? `${api.count}` : `${api.count} / ${api.maxLength}`
      return h(
        'span',
        api.getCountProps(),
        slots.default?.({ count: api.count, maxLength: api.maxLength, atLimit: api.atLimit }) ?? fallback,
      )
    }
  },
})

/** 标准结构里各部件对应的组件。 */
const TEXT_FIELD_PARTS = {
  'label': XhTextFieldLabel,
  'control': XhTextFieldControl,
  'input': XhTextFieldInput,
  'loading': XhTextFieldLoading,
  'clear-trigger': XhTextFieldClearTrigger,
  'count': XhTextFieldCount,
}

/** 多行时标准结构里的输入框：XhTextFieldInput 以 textarea 渲染。 */
const XhTextFieldTextarea = defineComponent({
  name: 'XhTextFieldTextarea',
  inheritAttrs: false,
  // 把 as 固定成 textarea，其余属性透传给 XhTextFieldInput，供多行标准结构使用
  setup(_, { attrs, slots }) {
    return () => h(XhTextFieldInput, { ...attrs, as: 'textarea' }, slots)
  },
})

/**
 * 未写默认插槽时铺开的整套结构：照 headless 的 textFieldStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。标题由 label 插槽接管。
 */
function renderDefaultStructure(api: TextFieldApi, options: { label?: string, multiline: boolean }, labelSlot?: () => VNode[]): VNode[] {
  const nodes = textFieldStructure(api, { ...options, slotted: name => name === 'label' && labelSlot != null })
  const parts = options.multiline ? { ...TEXT_FIELD_PARTS, input: XhTextFieldTextarea } : TEXT_FIELD_PARTS
  return renderStructure(nodes, parts, node => (node.slot ? labelSlot?.() : undefined))
}

// 各组件接受的 props，与 React 同名
export type XhTextFieldClearTriggerProps = PropsOf<typeof XhTextFieldClearTrigger>
export type XhTextFieldControlProps = PropsOf<typeof XhTextFieldControl>
export type XhTextFieldCountProps = PropsOf<typeof XhTextFieldCount>
export type XhTextFieldInputProps = PropsOf<typeof XhTextFieldInput>
export type XhTextFieldLabelProps = PropsOf<typeof XhTextFieldLabel>
export type XhTextFieldLoadingProps = PropsOf<typeof XhTextFieldLoading>
export type XhTextFieldPrefixProps = PropsOf<typeof XhTextFieldPrefix>
export type XhTextFieldRootProps = PropsOf<typeof XhTextFieldRoot>
export type XhTextFieldSuffixProps = PropsOf<typeof XhTextFieldSuffix>
