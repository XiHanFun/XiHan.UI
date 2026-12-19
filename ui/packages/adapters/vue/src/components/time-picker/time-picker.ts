/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Size, Tone } from '@xihan-ui/core'
import type {
  TimeGranularity,
  TimeHourCycle,
  TimePickerApi,
  TimePickerColumn,
  TimePickerColumnUnit,
  TimePickerPreset,
  TimePickerPresetState,
  TimePickerSchema,
  TimeSegmentType,
  TimeStep,
  TimeUnavailablePredicate,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { timePickerStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onUpdated, ref } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { slotIsPlainText, slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { withHandlers } from '../../runtime/with-handlers'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import {
  provideTimePicker,
  provideTimePickerColumn,
  provideTimePickerTag,
  useTimePickerColumnContext,
  useTimePickerContext,
  useTimePickerTagContext,
} from './context'
import { useTimePicker } from './use-time-picker'

type TimePickerProps = TimePickerSchema['props']

/** 默认插槽的载荷：浮层开合与当前值、值状态标志、当前的段与列，以及开合、写值、清空的动作。 */
export type TimePickerRootSlotProps = Pick<
  TimePickerApi,
  | 'open'
  | 'value'
  | 'empty'
  | 'outOfRange'
  | 'segments'
  | 'columns'
  | 'canClear'
  | 'canAdd'
  | 'setOpen'
  | 'setValue'
  | 'clear'
  | 'add'
>

/** 默认插槽的载荷：该列当前的可选值。 */
export interface TimePickerColumnSlotProps {
  options: TimePickerColumn['options']
}

/** 快捷选项列默认插槽的载荷：逐条的投影，作者据此自行铺设条目。 */
export interface TimePickerPresetsSlotProps {
  presets: readonly TimePickerPresetState[]
}

export const XhTimePickerRoot = defineComponent({
  name: 'XhTimePickerRoot',
  // 缺省值由 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    /** 标题文字：不写默认插槽时铺带这段文字的 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 选中的时刻，ISO 时间串数组；单选可写裸串。 */
    value: { type: [String, Array] as PropType<string | string[]> },
    defaultValue: { type: [String, Array] as PropType<string | string[]> },
    /** 选择模式，默认 single；multiple 时列上拼草稿、按「添加」收进值，输入行里排成标签。 */
    multiple: { type: Boolean, default: undefined },
    /** multiple 下最多选几个时刻。 */
    maxSelected: { type: Number },
    /** 多选时输入行最多摆几枚标签，其余折进 +N 那一枚；默认 3。 */
    maxTagCount: { type: Number },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    min: { type: String },
    max: { type: String },
    locale: { type: String },
    hourCycle: { type: Number as PropType<TimeHourCycle> },
    granularity: { type: String as PropType<TimeGranularity> },
    /** 按单位的步进：`{ hour?, minute?, second? }`，各单位缺省 1。 */
    timeStep: { type: Object as PropType<TimeStep> },
    /** 快捷选项；提供后浮层中多出一列，时刻要在自己的 computed 中计算后再传入。 */
    presets: { type: Array as PropType<TimePickerPreset[]> },
    disabled: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<TimePickerProps['translations']> },
    /** 逐格可选性：时列按 24 小时制给值，第三个参数带已选的时与分。 */
    isTimeUnavailable: { type: Function as PropType<TimeUnavailablePredicate> },
    readOnly: { type: Boolean, default: undefined },
    /** 清空能力，缺省开启；写 false 时不铺清空按钮，api.clear() 也不生效。 */
    clearable: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    name: { type: String },
    placeholder: { type: String },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 第一次展开时才挂载 content 里的面板（快捷选项、时间列与底栏），默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的面板，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
    dir: { type: String as PropType<Direction> },
  },
  // *-change 携带 details 对象，update:* 携带裸值
  emits: {
    'clear': () => true,
    'value-change': (_details: PayloadOf<TimePickerProps, 'onValueChange'>) => true,
    'open-change': (_details: PayloadOf<TimePickerProps, 'onOpenChange'>) => true,
    'update:value': (_value: PayloadOf<TimePickerProps, 'onValueChange'>['value']) => true,
    'update:open': (_open: PayloadOf<TimePickerProps, 'onOpenChange'>['open']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TimePickerRootSlotProps) => VNode[]
    /** 不写默认插槽时标题的内容，盖过 label 文字。 */
    label?: () => VNode[]
  }>,
  // 先把 value-change / open-change 同步成 update:*，再并入表单控件与全局配置建出机器；没写默认插槽就按标准结构铺
  setup(props, { slots, emit }) {
    const notifyValue: TimePickerProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyOpen: TimePickerProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    useFieldsetDisabled()
    const ctx = useTimePicker(withHandlers(withXhConfig('time-picker', useFormControlProps(props)), { onClear: () => emit('clear') }) as TimePickerProps, {
      onValueChange: notifyValue,
      onOpenChange: notifyOpen,
    })
    provideTimePicker(ctx)

    // 没写默认插槽时照 timePickerStructure 铺整套结构
    return () => h('div', ctx.api.value.getRootProps(), !slots.default
      ? renderDefaultStructure(ctx.api.value, props.label, slots.label)
      : slots.default({
          open: ctx.api.value.open,
          value: ctx.api.value.value,
          empty: ctx.api.value.empty,
          outOfRange: ctx.api.value.outOfRange,
          segments: ctx.api.value.segments,
          columns: ctx.api.value.columns,
          canClear: ctx.api.value.canClear,
          canAdd: ctx.api.value.canAdd,
          setOpen: ctx.api.value.setOpen,
          setValue: ctx.api.value.setValue,
          clear: ctx.api.value.clear,
          add: ctx.api.value.add,
        }))
  },
})

export const XhTimePickerLabel = defineComponent({
  name: 'XhTimePickerLabel',
  // 标题部件：渲出来就登记，让各段的 aria-labelledby 指向它
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    // 仍用原生 label 保持表单语义，点标题聚焦第一段由连接层的 click 接管
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhTimePickerControl = defineComponent({
  name: 'XhTimePickerControl',
  // 输入行部件：登记 controlRef，浮层以它为定位锚点
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    return () => h('div', {
      ...ctx.api.value.getControlProps(),
      ref: (el: unknown) => { ctx.controlRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

/** 标签文字所在的块（tag 的 label）。 */
export const XhTimePickerTagLabel = defineComponent({
  name: 'XhTimePickerTagLabel',
  // 标签文字部件
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    return () => h('span', ctx.api.value.getTagLabelProps(), slots.default?.())
  },
})

/** 标签内容：只有文字时替它包一层 label；作者自己写了节点则原样放行。库自身填入的文字（+N）恒包 label。 */
function tagChildren(content: VNode[] | string | undefined): VNode[] | string | undefined {
  // 纯字符串必定包一层 label；节点只有文字时同样补，作者写了节点则原样放行
  if (typeof content === 'string')
    return [h(XhTimePickerTagLabel, null, () => content)]
  return slotIsPlainText(content) ? [h(XhTimePickerTagLabel, null, () => content)] : content
}

/** 标签中的删除按钮：即所在标签那份 tag 的 close-trigger，可及名使用 translations.deleteItem；点按摘掉所在标签的选中值，焦点不动。 */
export const XhTimePickerItemDeleteTrigger = defineComponent({
  name: 'XhTimePickerItemDeleteTrigger',
  // 标签删除钮：可及名取 translations.deleteItem，点按摘掉所在标签的选中值
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    const tag = useTimePickerTagContext()
    return () => h('button', ctx.api.value.getItemDeleteTriggerProps({ value: tag.value() }), slots.default?.())
  },
})

/** 多选时一个选中值一个标签，即库内 tag 的 root（data-scope="tag"）。 */
export const XhTimePickerTag = defineComponent({
  name: 'XhTimePickerTag',
  props: {
    /** 它代表哪个选中值。 */
    value: { type: String, required: true },
  },
  // 标签部件：向下传它代表的选中值，供里面的删除钮取用
  setup(props, { slots }) {
    const ctx = useTimePickerContext()
    provideTimePickerTag({ value: () => props.value })
    return () => h('span', ctx.api.value.getTagProps({ value: props.value }), tagChildren(slots.default?.()))
  },
})

/** 折叠的标签合成的一个标签：有插槽时使用插槽，否则显示 +N。没有折叠的标签时连接层写 hidden。 */
export const XhTimePickerOverflowTag = defineComponent({
  name: 'XhTimePickerOverflowTag',
  // 折叠标签部件：没写插槽就显示 +N
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    return () => h(
      'span',
      ctx.api.value.getOverflowTagProps(),
      tagChildren(slots.default?.() ?? ctx.api.value.overflowText),
    )
  },
})

/**
 * 标签行：多选时放在盒里、触发钮之前；单选时连接层给 hidden。
 * 不写插槽即按 tags 铺出带删除钮的标签与 +N 那一枚，写了插槽由作者自己铺。
 */
export const XhTimePickerTagList = defineComponent({
  name: 'XhTimePickerTagList',
  // 标签行部件：没写插槽就按 tags 铺出标签与 +N
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    return () => h('span', ctx.api.value.getTagListProps(), slots.default
      ? slots.default()
      : [
          ...ctx.api.value.tags.map(tag => h(XhTimePickerTag, { key: tag.value, value: tag.value }, () => [
            h(XhTimePickerTagLabel, null, () => tag.label),
            h(XhTimePickerItemDeleteTrigger),
          ])),
          h(XhTimePickerOverflowTag),
        ])
  },
})

export const XhTimePickerSegmentGroup = defineComponent({
  name: 'XhTimePickerSegmentGroup',
  // 段组部件：单选时放时、分、秒等段与分隔符
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    return () => h('div', ctx.api.value.getSegmentGroupProps(), slots.default?.())
  },
})

export const XhTimePickerSegment = defineComponent({
  name: 'XhTimePickerSegment',
  props: {
    // 段的身份由作者声明
    segment: { type: String as PropType<TimeSegmentType>, required: true },
  },
  // 段部件：身份由 segment 属性声明，没有插槽就显示该段的文字
  setup(props, { slots }) {
    const ctx = useTimePickerContext()
    // 有插槽用插槽，否则显示该段的文字，空段为占位串
    return () => h(
      'span',
      ctx.api.value.getSegmentProps({ segment: props.segment }),
      slots.default?.() ?? ctx.api.value.getSegmentText({ segment: props.segment }),
    )
  },
})

export const XhTimePickerTrigger = defineComponent({
  name: 'XhTimePickerTrigger',
  // 触发钮：叠上字段接线，并登记 triggerRef 作为浮层收起后归还焦点的落点
  setup(_, { slots }) {
    // 放进字段时字段的说明与错误文案接到触发钮上；按钮不收 aria-required / aria-readonly，只取描述链，
    // 只读、必填与校验状态由各段自己按字段状态投影
    const fieldWiring = useFieldGroupWiring()
    // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
    const fieldLabel = useFieldLabelWiring()
    const ctx = useTimePickerContext()
    return () => h('button', fieldLabel.value({
      ...fieldWiring.value,
      ...ctx.api.value.getTriggerProps(),
      // 归还焦点要落到它身上：锚点取的是整个输入行，那一层不可聚焦
      ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
    }), slots.default?.())
  },
})

export const XhTimePickerClearTrigger = defineComponent({
  name: 'XhTimePickerClearTrigger',
  // 清空按钮部件：点击清空选中值并通知 clear
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

export const XhTimePickerPositioner = defineComponent({
  name: 'XhTimePickerPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 定位层：搬到 portal 落点，作者写的 class / style 合并到 positioner 上
  setup(props, { slots, attrs }) {
    const ctx = useTimePickerContext()
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.controlRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, slots.default?.()),
    ])
  },
})

export const XhTimePickerContent = defineComponent({
  name: 'XhTimePickerContent',
  // 浮层内容：节点常驻，收起跟着退场闸门走；里面的面板按 lazyMount / unmountOnExit 决定挂不挂
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
      // content 节点常驻；里面的面板挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处
    }, ctx.api.value.isContentMounted(ctx.visible.value) ? slots.default?.() : undefined)
  },
})

export const XhTimePickerPresetGroup = defineComponent({
  name: 'XhTimePickerPresetGroup',
  slots: Object as SlotsType<{
    /** 自行铺设条目；未写时按 presets 数据自动铺设，两者产出的 DOM 一致。 */
    default?: (props: TimePickerPresetsSlotProps) => VNode[]
  }>,
  // 根是片段（选项列节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列节点上
  inheritAttrs: false,
  // 快捷选项列：有插槽交给作者，否则按 presets 数据铺条目；定高竖滚，条子贴在列上
  setup(_, { slots, attrs }) {
    const ctx = useTimePickerContext()
    const presetGroupRef = ref<HTMLElement | null>(null)
    // 快捷选项列定高自己竖滚：条子贴在它的盒子上、紧跟在它后面（浮层 4px 档）
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => presetGroupRef.value,
      anchor: 'layer',
      props: () => ({ dir: (ctx.api.value.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
    })
    onUpdated(() => bars.measure())
    return () => {
      const api = ctx.api.value
      const authored = slots.default?.({ presets: api.presets })
      return [
        h(
          'div',
          {
            ...mergeProps(api.getPresetGroupProps(), attrs),
            ref: (el: unknown) => { presetGroupRef.value = el as HTMLElement },
          },
          slotPaints(authored)
            ? authored
            : api.presets.map(preset => h(
                'div',
                { ...api.getPresetProps({ value: preset.value }), key: preset.value },
                preset.label,
              )),
        ),
        ...bars.render(),
      ]
    }
  },
})

export const XhTimePickerPreset = defineComponent({
  name: 'XhTimePickerPreset',
  props: {
    /** 该条目的身份，与 presets 数据中的 value 逐字对应。 */
    value: { type: String, required: true },
  },
  slots: Object as SlotsType<{
    /** 条目内容；未写时使用数据中的 label。 */
    default?: () => VNode[]
  }>,
  // 快捷选项条目：有插槽用插槽，否则显示数据里的 label
  setup(props, { slots }) {
    const ctx = useTimePickerContext()
    return () => {
      const api = ctx.api.value
      const authored = slots.default?.()
      return h(
        'div',
        api.getPresetProps({ value: props.value }),
        slotPaints(authored) ? authored : api.presets.find(p => p.value === props.value)?.label,
      )
    }
  },
})

export const XhTimePickerColumn = defineComponent({
  name: 'XhTimePickerColumn',
  props: {
    unit: { type: String as PropType<TimePickerColumnUnit>, required: true },
  },
  slots: Object as SlotsType<{
    default?: (props: TimePickerColumnSlotProps) => VNode[]
  }>,
  // 根是片段（列节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列节点上
  inheritAttrs: false,
  // 时间列：向下传 unit 给列内的格，定高竖滚，条子贴在列上
  setup(props, { slots, attrs }) {
    const ctx = useTimePickerContext()
    const unit = computed(() => props.unit)
    // 下传单位，供列内选项取到自己归哪一列
    provideTimePickerColumn({ unit })
    const columnRef = ref<HTMLElement | null>(null)
    // 定高的时间列自己竖滚：条子贴在本列的盒子上、紧跟在它后面（浮层 4px 档）
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => columnRef.value,
      anchor: 'layer',
      props: () => ({ dir: (ctx.api.value.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
    })
    onUpdated(() => bars.measure())
    return () => [
      h(
        'div',
        {
          ...mergeProps(ctx.api.value.getColumnProps({ unit: props.unit }), attrs),
          ref: (el: unknown) => { columnRef.value = el as HTMLElement },
        },
        slots.default?.({ options: ctx.api.value.columns.find(c => c.unit === props.unit)?.options ?? [] }),
      ),
      ...bars.render(),
    ]
  },
})

export const XhTimePickerItem = defineComponent({
  name: 'XhTimePickerItem',
  props: {
    /** 两位补零的显示串（'09' / '30'）；上下午列写 '00' / '01'。 */
    value: { type: String, required: true },
  },
  // 时间格：从所在列取单位，有插槽用插槽，否则显示该格的文字
  setup(props, { slots }) {
    const ctx = useTimePickerContext()
    const { unit } = useTimePickerColumnContext()
    // 有插槽用插槽，否则显示这一格该显示的文字（上下午列按 locale 译成「上午 / 下午」）
    return () => h(
      'div',
      ctx.api.value.getItemProps({ unit: unit.value, value: props.value }),
      slots.default?.() ?? ctx.api.value.getItemText({ unit: unit.value, value: props.value }),
    )
  },
})

/** 「添加」：多选时把浮层里拼好的草稿收进值，浮层不收；单选时连接层给 hidden。文字由作者写。 */
export const XhTimePickerConfirmTrigger = defineComponent({
  name: 'XhTimePickerConfirmTrigger',
  // 「添加」钮：多选时把草稿收进值
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    return () => h('button', ctx.api.value.getConfirmTriggerProps(), slots.default?.())
  },
})

export const XhTimePickerFooter = defineComponent({
  name: 'XhTimePickerFooter',
  // 浮层底栏：放「添加」钮等操作
  setup(_, { slots }) {
    const ctx = useTimePickerContext()
    // 浮层底部的通栏操作区：写在 content 里、排在各列之后，「添加」钮通常放在这里；
    // 不进任何集合的拥有关系，方向键走不到，里面的按钮照常进 Tab 序列，从列上按 Tab 就能走到，浮层不收
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

export const XhTimePickerHiddenInput = defineComponent({
  name: 'XhTimePickerHiddenInput',
  // 表单影子输入：多选时一个选中值一份同名输入，单选一份
  setup() {
    const ctx = useTimePickerContext()
    // 多选时一个选中值一份同名输入，表单按原生多值收；单选仍是一份
    return () => ctx.api.value.multiple
      ? ctx.api.value.value.map(value => h('input', { key: value, ...ctx.api.value.getHiddenInputProps({ value }) }))
      : h('input', ctx.api.value.getHiddenInputProps())
  },
})

/** 结构里的部件 → 部件组件；委派出去的部件按「组件名/部件名」查。 */
const TIME_PICKER_PARTS = {
  'label': XhTimePickerLabel,
  'control': XhTimePickerControl,
  'tag-list': XhTimePickerTagList,
  'segment-group': XhTimePickerSegmentGroup,
  'segment': XhTimePickerSegment,
  'trigger': XhTimePickerTrigger,
  'clear-trigger': XhTimePickerClearTrigger,
  'positioner': XhTimePickerPositioner,
  'content': XhTimePickerContent,
  'preset-group': XhTimePickerPresetGroup,
  'preset': XhTimePickerPreset,
  'column': XhTimePickerColumn,
  'item': XhTimePickerItem,
  'footer': XhTimePickerFooter,
  'confirm-trigger': XhTimePickerConfirmTrigger,
  'hidden-input': XhTimePickerHiddenInput,
  'tag/tag': XhTimePickerTag,
  'tag/tag-label': XhTimePickerTagLabel,
  'tag/item-delete-trigger': XhTimePickerItemDeleteTrigger,
  'tag/overflow-tag': XhTimePickerOverflowTag,
}

/**
 * 未写默认插槽时照 timePickerStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 标题文字由 label 给出，需要放置其他内容时由 label 插槽接管。
 */
function renderDefaultStructure(api: TimePickerApi, label: string | undefined, labelSlot?: () => VNode[]): VNode[] {
  const nodes = timePickerStructure(api, { label, slotted: name => name === 'label' && labelSlot != null })
  return renderStructure(nodes, TIME_PICKER_PARTS, node => node.slot?.name === 'label' ? labelSlot?.() : undefined)
}

// 各组件接受的 props，与 React 同名
export type XhTimePickerClearTriggerProps = PropsOf<typeof XhTimePickerClearTrigger>
export type XhTimePickerColumnProps = PropsOf<typeof XhTimePickerColumn>
export type XhTimePickerConfirmTriggerProps = PropsOf<typeof XhTimePickerConfirmTrigger>
export type XhTimePickerContentProps = PropsOf<typeof XhTimePickerContent>
export type XhTimePickerControlProps = PropsOf<typeof XhTimePickerControl>
export type XhTimePickerFooterProps = PropsOf<typeof XhTimePickerFooter>
export type XhTimePickerHiddenInputProps = PropsOf<typeof XhTimePickerHiddenInput>
export type XhTimePickerItemProps = PropsOf<typeof XhTimePickerItem>
export type XhTimePickerItemDeleteTriggerProps = PropsOf<typeof XhTimePickerItemDeleteTrigger>
export type XhTimePickerLabelProps = PropsOf<typeof XhTimePickerLabel>
export type XhTimePickerOverflowTagProps = PropsOf<typeof XhTimePickerOverflowTag>
export type XhTimePickerPositionerProps = PropsOf<typeof XhTimePickerPositioner>
export type XhTimePickerPresetProps = PropsOf<typeof XhTimePickerPreset>
export type XhTimePickerPresetGroupProps = PropsOf<typeof XhTimePickerPresetGroup>
export type XhTimePickerRootProps = PropsOf<typeof XhTimePickerRoot>
export type XhTimePickerSegmentProps = PropsOf<typeof XhTimePickerSegment>
export type XhTimePickerSegmentGroupProps = PropsOf<typeof XhTimePickerSegmentGroup>
export type XhTimePickerTagProps = PropsOf<typeof XhTimePickerTag>
export type XhTimePickerTagLabelProps = PropsOf<typeof XhTimePickerTagLabel>
export type XhTimePickerTagListProps = PropsOf<typeof XhTimePickerTagList>
export type XhTimePickerTriggerProps = PropsOf<typeof XhTimePickerTrigger>
