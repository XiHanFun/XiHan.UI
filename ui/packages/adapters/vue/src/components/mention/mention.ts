/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Size, Tone } from '@xihan-ui/core'
import type { MentionApi, MentionInputEl, MentionInputHost, MentionItemProps, MentionNode, MentionNodeMeta, MentionSchema, MentionTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { mentionStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onMounted, onUnmounted, onUpdated, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { provideMention, provideMentionItem, useMentionContext, useMentionItemContext } from './context'
import { useMention } from './use-mention'

type MentionProps = MentionSchema['props']

/** 默认插槽的载荷：浮层开合、正文与查询串、高亮候选、正文里仍然完整的提及，以及改写正文与收起浮层的句柄。 */
export type MentionRootSlotProps = Pick<
  MentionApi,
  | 'open'
  | 'value'
  | 'query'
  | 'activePrefix'
  | 'highlightedValue'
  | 'mentions'
  | 'setValue'
  | 'close'
>

export const XhMentionRoot = defineComponent({
  name: 'XhMentionRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    triggerPrefix: { type: [String, Array] as PropType<string | string[]> },
    collection: { type: Array as PropType<MentionNode[]> },
    /** 标题文字。不写默认插槽时铺 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 不写默认插槽时输入框铺成多行的 textarea；写了默认插槽时在 XhMentionInput 上写 as="textarea"。 */
    multiline: Boolean,
    value: { type: String },
    defaultValue: { type: String },
    disabled: { type: Boolean, default: undefined },
    loading: Boolean,
    name: { type: String },
    readOnly: { type: Boolean, default: undefined },
    /** 必填：输入框带原生 required 与 aria-required；放进字段时从字段继承。 */
    required: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    placeholder: { type: String },
    loop: { type: Boolean, default: undefined },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
    dir: { type: String as PropType<Direction> },
    translations: { type: Object as PropType<MentionTranslations> },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
  },
  // *-change 携带 details 对象，update:* 携带裸值
  emits: {
    'value-change': (_details: PayloadOf<MentionProps, 'onValueChange'>) => true,
    'query-change': (_details: PayloadOf<MentionProps, 'onQueryChange'>) => true,
    'item-select': (_details: PayloadOf<MentionProps, 'onItemSelect'>) => true,
    'open-change': (_details: PayloadOf<MentionProps, 'onOpenChange'>) => true,
    'update:value': (_value: PayloadOf<MentionProps, 'onValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    'default'?: (props: MentionRootSlotProps) => VNode[]
    'label'?: () => VNode[]
    /** 铺开 collection 时每条候选的文本插槽。 */
    'item'?: (props: MentionNodeMeta) => VNode[]
    /** 只接管行首那一格，其余槽照旧由数据铺 */
    'item-prefix'?: (props: MentionNodeMeta) => VNode[]
    /** 只接管行尾那一格（计数、徽标、次级图标），其余槽照旧由数据铺 */
    'item-suffix'?: (props: MentionNodeMeta) => VNode[]
    /** 铺开 collection 时空态中的文案；未写时取 translations.empty（缺省走英文语言包）。 */
    'empty'?: () => VNode[]
  }>,
  // 把机器的四个回调转成 Vue 事件，value 变化另补 update:value 供 v-model；再建机器并提供上下文；渲染时有默认插槽交给作者，否则按 collection 铺标准结构
  setup(props, { slots, emit }) {
    const notifyValue: MentionProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyQuery: MentionProps['onQueryChange'] = details => emit('query-change', details)
    const notifyItemSelect: MentionProps['onItemSelect'] = details => emit('item-select', details)
    const notifyOpen: MentionProps['onOpenChange'] = details => emit('open-change', details)

    useFieldsetDisabled()
    const ctx = useMention(withXhConfig('mention', useFormControlProps(props)) as MentionProps, {
      onValueChange: notifyValue,
      onQueryChange: notifyQuery,
      onItemSelect: notifyItemSelect,
      onOpenChange: notifyOpen,
    })
    provideMention(ctx)

    // 首帧结算一次候选条数，之后的增删由条目自己上报
    onMounted(ctx.syncItems)
    onUpdated(ctx.syncItems)

    return () => h(
      'div',
      ctx.api.value.getRootProps(),
      slots.default
        ? slots.default({
            open: ctx.api.value.open,
            value: ctx.api.value.value,
            query: ctx.api.value.query,
            activePrefix: ctx.api.value.activePrefix,
            highlightedValue: ctx.api.value.highlightedValue,
            mentions: ctx.api.value.mentions,
            setValue: ctx.api.value.setValue,
            close: ctx.api.value.close,
          })
        : renderDefaultStructure(ctx.api.value, { label: props.label, multiline: props.multiline }, {
            'label': slots.label,
            'empty': slots.empty,
            'item': slots.item,
            'item-prefix': slots['item-prefix'],
            'item-suffix': slots['item-suffix'],
          }),
    )
  },
})

/** 标题；必须是原生 label，getLabelProps 的 for 恒指向输入框。 */
export const XhMentionLabel = defineComponent({
  name: 'XhMentionLabel',
  // 标题：登记自己已渲染，再渲染成原生 label
  setup(_, { slots }) {
    const ctx = useMentionContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

/** 输入框；正文写在它上面，候选浮层贴着它落位。缺省单行，写 as="textarea" 即多行。 */
export const XhMentionInput = defineComponent({
  name: 'XhMentionInput',
  props: {
    /**
     * 输入框渲染为哪个标签，默认 input。
     * 写 textarea 即多行宿主：正文可以换行，connect 随之撤销 type、role 与 aria-expanded。
     */
    as: { type: String as PropType<MentionInputHost>, default: 'input' },
  },
  // 输入框：把字段的说明、校验与标签接进来，再并上 connect 的输入属性，并记下节点供定位与光标读取
  setup(props) {
    // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
    const fieldWiring = useFieldStateWiring()
    // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
    const fieldLabel = useFieldLabelWiring()
    const ctx = useMentionContext()
    return () => h(props.as, fieldLabel.value({
      ...fieldWiring.value,
      ...ctx.api.value.getInputProps({ as: props.as }),
      ref: (el: unknown) => { ctx.inputRef.value = el as MentionInputEl },
    }))
  },
})

export const XhMentionPositioner = defineComponent({
  name: 'XhMentionPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 定位层：搬到 portal 落点，并给候选列表挂自绘滚动条
  setup(props, { slots, attrs }) {
    const ctx = useMentionContext()
    // 候选列表的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner，条子走浮层 4px 档
    const bars = useOverlayScrollbars({ present: () => ctx.visible.value, scrollable: () => ctx.contentRef.value, props: { size: 'sm' } })
    // 定位层搬到 portal 落点，逃开祖先的层叠上下文
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.inputRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

export const XhMentionContent = defineComponent({
  name: 'XhMentionContent',
  // 候选面板：并上 content 属性，收起跟着退场闸门走
  setup(_, { slots }) {
    const ctx = useMentionContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

/** 没有任何候选时显示的空态；与候选面板同级。 */
export const XhMentionEmpty = defineComponent({
  name: 'XhMentionEmpty',
  // 空态：渲染 empty 属性，与候选面板同级
  setup(_, { slots }) {
    const ctx = useMentionContext()
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.())
  },
})

/** 候选仍在获取时显示的在途占位；与候选面板同级。 */
export const XhMentionLoading = defineComponent({
  name: 'XhMentionLoading',
  // 在途占位：渲染 loading 属性，与候选面板同级
  setup(_, { slots }) {
    const ctx = useMentionContext()
    return () => h('div', ctx.api.value.getLoadingProps(), slots.default?.())
  },
})

export const XhMentionItem = defineComponent({
  name: 'XhMentionItem',
  props: {
    value: { type: String, required: true },
    // 缺省交给 connect 回 collection 里查，写死 false 会盖掉数据里的禁用
    disabled: { type: Boolean, default: undefined },
  },
  // 候选条目：提供条目上下文，进出与改 value 时通知机器重算候选条数，渲染为 option
  setup(props, { slots }) {
    const ctx = useMentionContext()
    const item = computed<MentionItemProps>(() => ({ value: props.value, disabled: props.disabled }))
    provideMentionItem({ item })
    // 候选的进出与改名由条目自己上报，机器据此结算条数并摘掉悬空高亮
    onMounted(ctx.syncItems)
    onUnmounted(ctx.syncItems)
    // 节点就地复用时数量不变但身份换了，需按 value 另行上报
    watch(() => props.value, ctx.syncItems)
    return () => h('div', ctx.api.value.getItemProps(item.value), slots.default?.())
  },
})

export const XhMentionItemText = defineComponent({
  name: 'XhMentionItemText',
  // 条目文字：读屏读它作为这条候选的名字
  setup(_, { slots }) {
    const ctx = useMentionContext()
    const { item } = useMentionItemContext()
    return () => h('span', ctx.api.value.getItemTextProps(item.value), slots.default?.())
  },
})

/** 条目行首的作者内容（图标、色块、头像），对读屏隐藏 */
export const XhMentionItemPrefix = defineComponent({
  name: 'XhMentionItemPrefix',
  // 条目行首：作者内容，对读屏隐藏
  setup(_, { slots }) {
    const ctx = useMentionContext()
    const { item } = useMentionItemContext()
    return () => h('span', ctx.api.value.getItemPrefixProps(item.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标） */
export const XhMentionItemSuffix = defineComponent({
  name: 'XhMentionItemSuffix',
  // 条目行尾：作者内容
  setup(_, { slots }) {
    const ctx = useMentionContext()
    const { item } = useMentionItemContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(item.value), slots.default?.())
  },
})

/** 条目的第 2 行副文本，跨文字槽、走 muted 档 */
export const XhMentionItemDescription = defineComponent({
  name: 'XhMentionItemDescription',
  // 条目副文本：第 2 行，走 muted 档
  setup(_, { slots }) {
    const ctx = useMentionContext()
    const { item } = useMentionItemContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(item.value), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const MENTION_PARTS = {
  'label': XhMentionLabel,
  'input': XhMentionInput,
  'positioner': XhMentionPositioner,
  'content': XhMentionContent,
  'item': XhMentionItem,
  'item-prefix': XhMentionItemPrefix,
  'item-text': XhMentionItemText,
  'item-description': XhMentionItemDescription,
  'item-suffix': XhMentionItemSuffix,
  'empty': XhMentionEmpty,
  'loading': XhMentionLoading,
}

/** 多行形态的输入框：标准结构开了 multiline 时顶替 input 部件。 */
const MentionTextarea = defineComponent({
  name: 'XhMentionTextarea',
  inheritAttrs: false,
  // 把作者的属性透传给 XhMentionInput，并固定成 textarea
  setup(_, { attrs }) {
    return () => h(XhMentionInput, { ...attrs, as: 'textarea' })
  },
})

interface MentionStructureSlots {
  'label'?: () => VNode[]
  'empty'?: () => VNode[]
  'item'?: (node: MentionNodeMeta) => VNode[]
  'item-prefix'?: (node: MentionNodeMeta) => VNode[]
  'item-suffix'?: (node: MentionNodeMeta) => VNode[]
}

/**
 * 未写默认插槽时铺开的整套结构，作者只提供数据：照 headless 的 mentionStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。标题、空态、候选文字与行首行尾由对应插槽接管；开了 multiline 时输入框是 textarea。
 * 过滤仍归调用方：collection 就是当前应显示的候选。
 */
function renderDefaultStructure(api: MentionApi, options: { label?: string, multiline: boolean }, authored: MentionStructureSlots): VNode[] {
  const nodes = mentionStructure(api, { ...options, slotted: name => authored[name as keyof MentionStructureSlots] != null })
  const parts = options.multiline ? { ...MENTION_PARTS, input: MentionTextarea } : MENTION_PARTS
  return renderStructure(nodes, parts, (node) => {
    const meta = node.data as MentionNodeMeta
    // 按槽名取作者给的内容；没写 item 时用候选自己的 label 当文字
    switch (node.slot?.name) {
      case 'label':
        return authored.label?.()
      case 'empty':
        return authored.empty?.()
      case 'item':
        return authored.item?.(meta) ?? meta.label
      case 'item-prefix':
        return authored['item-prefix']?.(meta)
      case 'item-suffix':
        return authored['item-suffix']?.(meta)
      default:
        return undefined
    }
  })
}

// 各组件接受的 props，与 React 同名
export type XhMentionContentProps = PropsOf<typeof XhMentionContent>
export type XhMentionEmptyProps = PropsOf<typeof XhMentionEmpty>
export type XhMentionInputProps = PropsOf<typeof XhMentionInput>
export type XhMentionItemProps = PropsOf<typeof XhMentionItem>
export type XhMentionItemDescriptionProps = PropsOf<typeof XhMentionItemDescription>
export type XhMentionItemPrefixProps = PropsOf<typeof XhMentionItemPrefix>
export type XhMentionItemSuffixProps = PropsOf<typeof XhMentionItemSuffix>
export type XhMentionItemTextProps = PropsOf<typeof XhMentionItemText>
export type XhMentionLabelProps = PropsOf<typeof XhMentionLabel>
export type XhMentionLoadingProps = PropsOf<typeof XhMentionLoading>
export type XhMentionPositionerProps = PropsOf<typeof XhMentionPositioner>
export type XhMentionRootProps = PropsOf<typeof XhMentionRoot>
