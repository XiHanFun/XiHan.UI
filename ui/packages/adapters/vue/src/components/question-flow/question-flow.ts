/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type {
  QuestionFlowAnswers,
  QuestionFlowApi,
  QuestionFlowNotes,
  QuestionFlowQuestion,
  QuestionFlowSchema,
  QuestionFlowStatus,
  QuestionFlowTranslations,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { provideQuestionFlow, useQuestionFlowContext } from './context'
import { useQuestionFlow } from './use-question-flow'

type Props = QuestionFlowSchema['props']

/** 默认插槽的载荷：进度、当前题，以及各条动作入口。 */
export type QuestionFlowRootSlotProps = Pick<
  QuestionFlowApi,
  'status' | 'submitted' | 'index' | 'count' | 'current' | 'isFirst' | 'isLast' | 'canAdvance'
  | 'allowSkip' | 'counter' | 'announcement' | 'answers' | 'notes'
  | 'goTo' | 'next' | 'prev' | 'skip' | 'submit' | 'toggleOption' | 'setNote'
>

/** 逐项插槽的载荷。 */
export interface QuestionFlowOptionSlotProps {
  questionId: string
  value: string
  selected: boolean
}

export const XhQuestionFlowRoot = defineComponent({
  name: 'XhQuestionFlowRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    questions: { type: Array as PropType<readonly QuestionFlowQuestion[]> },
    index: { type: Number },
    defaultIndex: { type: Number },
    answers: { type: Object as PropType<QuestionFlowAnswers> },
    defaultAnswers: { type: Object as PropType<QuestionFlowAnswers> },
    notes: { type: Object as PropType<QuestionFlowNotes> },
    defaultNotes: { type: Object as PropType<QuestionFlowNotes> },
    status: { type: String as PropType<QuestionFlowStatus> },
    defaultStatus: { type: String as PropType<QuestionFlowStatus> },
    autoAdvance: { type: Boolean, default: undefined },
    autoAdvanceDelay: { type: Number },
    allowSkip: { type: Boolean, default: undefined },
    loop: { type: Boolean, default: undefined },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<QuestionFlowTranslations>> },
  },
  emits: {
    'index-change': (_details: PayloadOf<Props, 'onIndexChange'>) => true,
    'update:index': (_value: number) => true,
    'answers-change': (_details: PayloadOf<Props, 'onAnswersChange'>) => true,
    'update:answers': (_value: QuestionFlowAnswers) => true,
    'notes-change': (_details: PayloadOf<Props, 'onNotesChange'>) => true,
    'update:notes': (_value: QuestionFlowNotes) => true,
    'skip': (_details: PayloadOf<Props, 'onSkip'>) => true,
    'submit': (_details: PayloadOf<Props, 'onSubmit'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: QuestionFlowRootSlotProps) => VNode[]
  }>,
  // 按顺序：建机器并把状态变化转成事件（含 v-model 用的 update:*）→ 经 provide 交给子部件 → 渲染根节点，把进度与动作交给默认插槽
  setup(props, { slots, emit }) {
    const ctx = useQuestionFlow(withXhConfig('question-flow', props) as Props, {
      onIndexChange: (details) => {
        emit('index-change', details)
        emit('update:index', details.index)
      },
      onAnswersChange: (details) => {
        emit('answers-change', details)
        emit('update:answers', details.answers)
      },
      onNotesChange: (details) => {
        emit('notes-change', details)
        emit('update:notes', details.notes)
      },
      onSkip: details => emit('skip', details),
      onSubmit: details => emit('submit', details),
    })
    provideQuestionFlow(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      status: ctx.api.value.status,
      submitted: ctx.api.value.submitted,
      index: ctx.api.value.index,
      count: ctx.api.value.count,
      current: ctx.api.value.current,
      isFirst: ctx.api.value.isFirst,
      isLast: ctx.api.value.isLast,
      canAdvance: ctx.api.value.canAdvance,
      allowSkip: ctx.api.value.allowSkip,
      counter: ctx.api.value.counter,
      announcement: ctx.api.value.announcement,
      answers: ctx.api.value.answers,
      notes: ctx.api.value.notes,
      goTo: ctx.api.value.goTo,
      next: ctx.api.value.next,
      prev: ctx.api.value.prev,
      skip: ctx.api.value.skip,
      submit: ctx.api.value.submit,
      toggleOption: ctx.api.value.toggleOption,
      setNote: ctx.api.value.setNote,
    }))
  },
})

/** 定高并裁切的格子；高度由状态机测量后写入内联样式的私有槽。 */
export const XhQuestionFlowViewport = defineComponent({
  name: 'XhQuestionFlowViewport',
  // 渲染定高并裁切的视口
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h('div', ctx.api.value.getViewportProps(), slots.default?.())
  },
})

/** 纵向排布全部题目的轨道，同时是测量的参照系。 */
export const XhQuestionFlowTrack = defineComponent({
  name: 'XhQuestionFlowTrack',
  // 渲染轨道，并把节点登记给机器去量测
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h(
      'div',
      { ...ctx.api.value.getTrackProps(), ref: ctx.trackRef },
      slots.default?.(),
    )
  },
})

export const XhQuestionFlowQuestion = defineComponent({
  name: 'XhQuestionFlowQuestion',
  props: {
    questionId: { type: String, required: true },
  },
  // 渲染一道题的容器
  setup(props, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h(
      'div',
      ctx.api.value.getQuestionProps({ id: props.questionId }),
      slots.default?.(),
    )
  },
})

export const XhQuestionFlowPrompt = defineComponent({
  name: 'XhQuestionFlowPrompt',
  props: {
    questionId: { type: String, required: true },
  },
  // 渲染题干
  setup(props, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h(
      'p',
      ctx.api.value.getPromptProps({ id: props.questionId }),
      slots.default?.(),
    )
  },
})

/**
 * 题目说明：插槽留空时显示题目自带的 description，缺席时由多选的数量要求代填。
 * 有没有说明看数据，没有时整块收起。
 */
export const XhQuestionFlowDescription = defineComponent({
  name: 'XhQuestionFlowDescription',
  props: {
    questionId: { type: String, required: true },
  },
  // 渲染题目说明；插槽留空时用数据里的说明
  setup(props, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h(
      'p',
      ctx.api.value.getDescriptionProps({ id: props.questionId }),
      slots.default?.() ?? ctx.api.value.descriptionOf(props.questionId),
    )
  },
})

export const XhQuestionFlowGroup = defineComponent({
  name: 'XhQuestionFlowGroup',
  props: {
    questionId: { type: String, required: true },
  },
  // 渲染选项组
  setup(props, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h(
      'div',
      ctx.api.value.getGroupProps({ id: props.questionId }),
      slots.default?.(),
    )
  },
})

export const XhQuestionFlowItem = defineComponent({
  name: 'XhQuestionFlowItem',
  props: {
    questionId: { type: String, required: true },
    optionValue: { type: String, required: true },
    // 缺省交给 connect 回 questions 里查，写死 false 会盖掉数据里的禁用
    optionDisabled: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    default?: (props: QuestionFlowOptionSlotProps) => VNode[]
  }>,
  // 渲染一个选项，并把是否选中交给插槽
  setup(props, { slots }) {
    const ctx = useQuestionFlowContext()
    // 用原生 button，指针激活由平台负责
    return () => h(
      'button',
      ctx.api.value.getItemProps({
        questionId: props.questionId,
        value: props.optionValue,
        disabled: props.optionDisabled,
      }),
      slots.default?.({
        questionId: props.questionId,
        value: props.optionValue,
        selected: ctx.api.value.isOptionSelected(props.questionId, props.optionValue),
      }),
    )
  },
})

export const XhQuestionFlowItemIndicator = defineComponent({
  name: 'XhQuestionFlowItemIndicator',
  props: {
    questionId: { type: String, required: true },
    optionValue: { type: String, required: true },
  },
  // 渲染选项记号
  setup(props, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h(
      'span',
      ctx.api.value.getItemIndicatorProps({
        questionId: props.questionId,
        value: props.optionValue,
      }),
      slots.default?.(),
    )
  },
})

export const XhQuestionFlowItemText = defineComponent({
  name: 'XhQuestionFlowItemText',
  props: {
    questionId: { type: String, required: true },
    optionValue: { type: String, required: true },
  },
  // 渲染选项文字
  setup(props, { slots }) {
    const ctx = useQuestionFlowContext()
    // 排在选项之内，文本自然构成它的可及名
    return () => h(
      'span',
      ctx.api.value.getItemTextProps({
        questionId: props.questionId,
        value: props.optionValue,
      }),
      slots.default?.(),
    )
  },
})

/** 选项下的一行说明：同样排在选项之内，跟着选项名一起念。 */
export const XhQuestionFlowItemDescription = defineComponent({
  name: 'XhQuestionFlowItemDescription',
  props: {
    questionId: { type: String, required: true },
    optionValue: { type: String, required: true },
  },
  // 渲染选项下的说明
  setup(props, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h(
      'span',
      ctx.api.value.getItemDescriptionProps({
        questionId: props.questionId,
        value: props.optionValue,
      }),
      slots.default?.(),
    )
  },
})

export const XhQuestionFlowNote = defineComponent({
  name: 'XhQuestionFlowNote',
  props: {
    questionId: { type: String, required: true },
  },
  // 渲染这一题的备注输入格
  setup(props) {
    const ctx = useQuestionFlowContext()
    // 自闭合的输入格，内容由 value 给，不收插槽
    return () => h('input', ctx.api.value.getNoteProps({ id: props.questionId }))
  },
})

export const XhQuestionFlowFooter = defineComponent({
  name: 'XhQuestionFlowFooter',
  // 渲染底栏
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

export const XhQuestionFlowPrevTrigger = defineComponent({
  name: 'XhQuestionFlowPrevTrigger',
  // 渲染上一题钮
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h('button', ctx.api.value.getPrevTriggerProps(), slots.default?.())
  },
})

export const XhQuestionFlowCounter = defineComponent({
  name: 'XhQuestionFlowCounter',
  // 渲染 N / M 计数
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    // 不给内容时显示 N / M；这一格对读屏隐藏，进度由播报区念
    return () => h(
      'span',
      ctx.api.value.getCounterProps(),
      slots.default?.() ?? ctx.api.value.counter,
    )
  },
})

export const XhQuestionFlowNextTrigger = defineComponent({
  name: 'XhQuestionFlowNextTrigger',
  // 渲染下一题钮
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h('button', ctx.api.value.getNextTriggerProps(), slots.default?.())
  },
})

export const XhQuestionFlowSkipTrigger = defineComponent({
  name: 'XhQuestionFlowSkipTrigger',
  // 渲染跳过钮
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    return () => h('button', ctx.api.value.getSkipTriggerProps(), slots.default?.())
  },
})

export const XhQuestionFlowSubmitTrigger = defineComponent({
  name: 'XhQuestionFlowSubmitTrigger',
  // 渲染继续 / 发送钮
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    // 一颗按钮两个身份：不是末题时继续，末题时发送，原位换 data-mode 与可访问名
    return () => h('button', ctx.api.value.getSubmitTriggerProps(), slots.default?.())
  },
})

export const XhQuestionFlowResult = defineComponent({
  name: 'XhQuestionFlowResult',
  // 渲染交卷后的结果格
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    // 交卷之后才露出；文字由播报区念，这一格对读屏隐藏
    return () => h('div', ctx.api.value.getResultProps(), slots.default?.())
  },
})

export const XhQuestionFlowLiveRegion = defineComponent({
  name: 'XhQuestionFlowLiveRegion',
  // 渲染播报区
  setup(_, { slots }) {
    const ctx = useQuestionFlowContext()
    // 不给内容时念进度，交卷后念结果
    return () => h(
      'div',
      ctx.api.value.getLiveRegionProps(),
      slots.default?.() ?? ctx.api.value.announcement,
    )
  },
})

// 各组件接受的 props，与 React 同名
export type XhQuestionFlowCounterProps = PropsOf<typeof XhQuestionFlowCounter>
export type XhQuestionFlowDescriptionProps = PropsOf<typeof XhQuestionFlowDescription>
export type XhQuestionFlowFooterProps = PropsOf<typeof XhQuestionFlowFooter>
export type XhQuestionFlowGroupProps = PropsOf<typeof XhQuestionFlowGroup>
export type XhQuestionFlowItemProps = PropsOf<typeof XhQuestionFlowItem>
export type XhQuestionFlowItemDescriptionProps = PropsOf<typeof XhQuestionFlowItemDescription>
export type XhQuestionFlowItemIndicatorProps = PropsOf<typeof XhQuestionFlowItemIndicator>
export type XhQuestionFlowItemTextProps = PropsOf<typeof XhQuestionFlowItemText>
export type XhQuestionFlowLiveRegionProps = PropsOf<typeof XhQuestionFlowLiveRegion>
export type XhQuestionFlowNextTriggerProps = PropsOf<typeof XhQuestionFlowNextTrigger>
export type XhQuestionFlowNoteProps = PropsOf<typeof XhQuestionFlowNote>
export type XhQuestionFlowPrevTriggerProps = PropsOf<typeof XhQuestionFlowPrevTrigger>
export type XhQuestionFlowPromptProps = PropsOf<typeof XhQuestionFlowPrompt>
export type XhQuestionFlowQuestionProps = PropsOf<typeof XhQuestionFlowQuestion>
export type XhQuestionFlowResultProps = PropsOf<typeof XhQuestionFlowResult>
export type XhQuestionFlowRootProps = PropsOf<typeof XhQuestionFlowRoot>
export type XhQuestionFlowSkipTriggerProps = PropsOf<typeof XhQuestionFlowSkipTrigger>
export type XhQuestionFlowSubmitTriggerProps = PropsOf<typeof XhQuestionFlowSubmitTrigger>
export type XhQuestionFlowTrackProps = PropsOf<typeof XhQuestionFlowTrack>
export type XhQuestionFlowViewportProps = PropsOf<typeof XhQuestionFlowViewport>
