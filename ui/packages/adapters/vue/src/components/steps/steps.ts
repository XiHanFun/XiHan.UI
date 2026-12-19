/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { StepNode, StepsApi, StepsSchema, StepStatus, StepsTranslations, StepsVariant } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { stepsStructure } from '@xihan-ui/headless'
import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { renderStructure } from '../../runtime/structure'
import { provideSteps, provideStepsItem, useStepsContext, useStepsItemContext } from './context'
import { useSteps } from './use-steps'

type StepsProps = StepsSchema['props']

/** 默认插槽的载荷：当前步序、总步数、是否完成，以及跳步与前进后退的方法。 */
export type StepsRootSlotProps = Pick<
  StepsApi,
  'value' | 'count' | 'complete' | 'setValue' | 'goToNextStep' | 'goToPrevStep'
>

export const XhStepsRoot = defineComponent({
  name: 'XhStepsRoot',
  // 缺省值由 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    value: { type: Number },
    defaultValue: { type: Number },
    count: { type: Number },
    collection: { type: Array as PropType<StepNode[]> },
    statuses: { type: Object as PropType<Record<number, StepStatus>> },
    tones: { type: Object as PropType<Record<number, Tone>> },
    orientation: { type: String as PropType<Orientation> },
    linear: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    /** 只读展示：不可点、不可聚焦、不置灰，语义换成有序列表，trigger 渲染为 div。 */
    readOnly: { type: Boolean, default: undefined },
    loop: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    translations: { type: Object as PropType<Partial<StepsTranslations>> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    /** 标记形态：number 序号圆点（缺省）/ dot 不盛内容的小圆点。 */
    variant: { type: String as PropType<StepsVariant> },
    /** 当前这一步自己的完成比例（0–100）：当前步的序号圆点外画一圈进度环。 */
    percent: { type: Number },
  },
  // value-change 携带 { value }，update:value 携带裸下标
  emits: {
    'value-change': (_details: PayloadOf<StepsProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<StepsProps, 'onValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: StepsRootSlotProps) => VNode[]
  }>,
  // 依次做：把机器的值变化转成组件事件、跟随 fieldset 禁用、建机器并提供给子部件、渲染根（没写默认插槽时照标准结构铺）
  setup(props, { slots, emit }) {
    const notify: StepsProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    useFieldsetDisabled()
    const ctx = useSteps(withXhConfig('steps', props) as StepsProps, notify)
    provideSteps(ctx)
    // 经插槽暴露状态与前进/后退方法，供步骤条外的按钮使用；没写默认插槽时照标准结构铺
    return () => h('div', ctx.api.value.getRootProps(), slots.default
      ? slots.default({
          value: ctx.api.value.value,
          count: ctx.api.value.count,
          complete: ctx.api.value.complete,
          setValue: ctx.api.value.setValue,
          goToNextStep: ctx.api.value.goToNextStep,
          goToPrevStep: ctx.api.value.goToPrevStep,
        })
      : renderDefaultStructure(ctx.api.value))
  },
})

export const XhStepsList = defineComponent({
  name: 'XhStepsList',
  // 取步骤条上下文，渲染带列表属性的 div
  setup(_, { slots }) {
    const ctx = useStepsContext()
    return () => h('div', ctx.api.value.getListProps(), slots.default?.())
  },
})

export const XhStepsItem = defineComponent({
  name: 'XhStepsItem',
  props: {
    // 步骤下标，兼收字符串以支持模板属性字面量与 WC 侧的 DOM 属性
    value: { type: [Number, String] as PropType<number | string>, required: true },
    disabled: Boolean,
  },
  // 把步骤下标与禁用态提供给内部部件，并渲染带项属性的 div
  setup(props, { slots }) {
    const ctx = useStepsContext()
    provideStepsItem(() => ({ index: Number(props.value), disabled: props.disabled }))
    return () => h(
      'div',
      ctx.api.value.getItemProps({ index: Number(props.value), disabled: props.disabled }),
      slots.default?.(),
    )
  },
})

export const XhStepsTrigger = defineComponent({
  name: 'XhStepsTrigger',
  // 取步骤条与步骤项上下文，渲染触发器；只读展示时是 div，否则是 button
  setup(_, { slots }) {
    const ctx = useStepsContext()
    const item = useStepsItemContext()
    // 本节点持有焦点时，下标变更重报焦点步骤，卸载时上报列表失焦
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => item().index, (next, prev) => {
      // 下标没变：不用重报
      if (next === prev)
        return
      const svc = ctx.service
      // 机器还没启动或已停止：不发事件
      if (svc.getStatus() !== 'Started')
        return
      // 只有本节点正持有焦点才重报：下标变了，焦点所在的步骤也跟着变
      if (itemEl.value && svc.scope.getActiveElement() === itemEl.value)
        svc.send({ type: 'TRIGGER.FOCUS', step: next })
    })
    onBeforeUnmount(() => {
      // 机器已停止：不发事件
      if (ctx.service.getStatus() !== 'Started')
        return
      // 按「本节点当下正持有焦点」判定，不按下标比对
      if (itemEl.value && ctx.service.scope.getActiveElement() === itemEl.value)
        ctx.service.send({ type: 'LIST.BLUR' })
    })
    // 只读展示的 trigger 只排版，不是按钮
    return () => h(
      ctx.api.value.readOnly ? 'div' : 'button',
      { ...ctx.api.value.getTriggerProps(item()), ref: itemEl },
      slots.default?.(),
    )
  },
})

export const XhStepsIndicator = defineComponent({
  name: 'XhStepsIndicator',
  // 取步骤条与步骤项上下文，渲染带指示器属性的 span
  setup(_, { slots }) {
    const ctx = useStepsContext()
    const item = useStepsItemContext()
    return () => h('span', ctx.api.value.getIndicatorProps(item()), slots.default?.())
  },
})

export const XhStepsTitle = defineComponent({
  name: 'XhStepsTitle',
  // 取步骤条与步骤项上下文，渲染带标题属性的 span
  setup(_, { slots }) {
    const ctx = useStepsContext()
    const item = useStepsItemContext()
    return () => h('span', ctx.api.value.getTitleProps(item()), slots.default?.())
  },
})

export const XhStepsDescription = defineComponent({
  name: 'XhStepsDescription',
  // 取步骤条与步骤项上下文，渲染带描述属性的 span
  setup(_, { slots }) {
    const ctx = useStepsContext()
    const item = useStepsItemContext()
    return () => h('span', ctx.api.value.getDescriptionProps(item()), slots.default?.())
  },
})

// 连接线写在 item 之内，身份从 item 上下文取
export const XhStepsSeparator = defineComponent({
  name: 'XhStepsSeparator',
  // 取步骤条与步骤项上下文，渲染带连接线属性的 div
  setup(_, { slots }) {
    const ctx = useStepsContext()
    const item = useStepsItemContext()
    return () => h('div', ctx.api.value.getSeparatorProps(item()), slots.default?.())
  },
})

/** 面板挂在 list 之外，自带 value 与 trigger 配对；value 等于 count 的面板即完成页 */
export const XhStepsContent = defineComponent({
  name: 'XhStepsContent',
  props: {
    value: { type: [Number, String] as PropType<number | string>, required: true },
  },
  // 挂载期间向根登记在场，再渲染 connect 给的面板属性
  setup(props, { slots }) {
    const ctx = useStepsContext()
    // 挂载期间登记在场：触发器的 aria-controls 只在有面板时才写
    onMounted(() => {
      ctx.contents.value++
    })
    onBeforeUnmount(() => {
      ctx.contents.value--
    })
    return () => h(
      'div',
      ctx.api.value.getContentProps({ index: Number(props.value) }),
      slots.default?.(),
    )
  },
})

/** 标准结构里各部件对应的组件。 */
const STEPS_PARTS = {
  list: XhStepsList,
  item: XhStepsItem,
  trigger: XhStepsTrigger,
  indicator: XhStepsIndicator,
  title: XhStepsTitle,
  description: XhStepsDescription,
  separator: XhStepsSeparator,
}

/**
 * 未写默认插槽时照 stepsStructure 铺开的整条步骤条，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 面板不在其中，要面板时手写结构。
 */
function renderDefaultStructure(api: StepsApi): VNode[] {
  return renderStructure(stepsStructure(api), STEPS_PARTS)
}

// 各组件接受的 props，与 React 同名
export type XhStepsContentProps = PropsOf<typeof XhStepsContent>
export type XhStepsDescriptionProps = PropsOf<typeof XhStepsDescription>
export type XhStepsIndicatorProps = PropsOf<typeof XhStepsIndicator>
export type XhStepsItemProps = PropsOf<typeof XhStepsItem>
export type XhStepsListProps = PropsOf<typeof XhStepsList>
export type XhStepsRootProps = PropsOf<typeof XhStepsRoot>
export type XhStepsSeparatorProps = PropsOf<typeof XhStepsSeparator>
export type XhStepsTitleProps = PropsOf<typeof XhStepsTitle>
export type XhStepsTriggerProps = PropsOf<typeof XhStepsTrigger>
