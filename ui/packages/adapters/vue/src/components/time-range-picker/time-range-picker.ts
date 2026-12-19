/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Size, Tone } from '@xihan-ui/core'
import type {
  TimeGranularity,
  TimeHourCycle,
  TimePickerColumn,
  TimePickerColumnUnit,
  TimeRangePickerApi,
  TimeRangePickerEndIndex,
  TimeRangePickerPreset,
  TimeRangePickerPresetState,
  TimeRangePickerSchema,
  TimeSegmentType,
  TimeStep,
  TimeUnavailablePredicate,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { resolveTimeRangePickerEndIndex, timeRangePickerStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onUpdated, ref } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { withHandlers } from '../../runtime/with-handlers'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import {
  provideTimeRangePicker,
  provideTimeRangePickerColumn,
  provideTimeRangePickerEnd,
  useTimeRangePickerColumnContext,
  useTimeRangePickerContext,
  useTimeRangePickerEndContext,
} from './context'
import { useTimeRangePicker } from './use-time-range-picker'

type TimeRangePickerProps = TimeRangePickerSchema['props']

/** 默认插槽的载荷：浮层开合与两端、值状态标志、当前的段与两组时列，以及开合、写值、清空的动作。 */
export type TimeRangePickerRootSlotProps = Pick<
  TimeRangePickerApi,
  | 'open'
  | 'value'
  | 'start'
  | 'end'
  | 'empty'
  | 'outOfRange'
  | 'reversed'
  | 'segments'
  | 'columnGroups'
  | 'canClear'
  | 'setOpen'
  | 'setValue'
  | 'clear'
>

/** 时列外壳默认插槽的载荷：该端当前应排列的列。 */
export interface TimeRangePickerColumnGroupSlotProps {
  columns: readonly TimePickerColumn[]
}

/** 默认插槽的载荷：该列当前的可选值。 */
export interface TimeRangePickerColumnSlotProps {
  options: TimePickerColumn['options']
}

/** 快捷选项列默认插槽的载荷：逐条的投影，作者据此自行铺设条目。 */
export interface TimeRangePickerPresetsSlotProps {
  presets: readonly TimeRangePickerPresetState[]
}

export const XhTimeRangePickerRoot = defineComponent({
  name: 'XhTimeRangePickerRoot',
  // 缺省值由 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    /** 标题文字：不写默认插槽时铺带这段文字的 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 区间两端 [start, end]；空缺的一端用空串占位。 */
    value: { type: Array as PropType<string[]> },
    defaultValue: { type: Array as PropType<string[]> },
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
    presets: { type: Array as PropType<TimeRangePickerPreset[]> },
    disabled: { type: Boolean, default: undefined },
    // 两组段位与时列各自的读屏名字
    translations: { type: Object as PropType<TimeRangePickerProps['translations']> },
    /** 逐格可选性：时列按 24 小时制给值，第三个参数带这一端已选的时分与端号。 */
    isTimeUnavailable: { type: Function as PropType<TimeUnavailablePredicate> },
    readOnly: { type: Boolean, default: undefined },
    /** 清空能力，缺省开启；写 false 时不铺清空按钮，api.clear() 也不生效。 */
    clearable: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    name: { type: String },
    // 终点那份隐藏输入的表单名；不给即终点不参与提交
    endName: { type: String },
    /** 起点那组段位的整条占位：一段都没填、焦点也不在段上时显示这句文字，焦点进到段上即换回段位。 */
    startPlaceholder: { type: String },
    /** 终点那组段位的整条占位，规则同 startPlaceholder。 */
    endPlaceholder: { type: String },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 第一次展开时才挂载 content 里的面板（快捷选项、起止两套时间列与底栏），默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的面板，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
    dir: { type: String as PropType<Direction> },
  },
  // *-change 携带 details 对象，update:* 携带裸值；值恒为 [start, end]，只填了终点时是 ['', end]
  emits: {
    'clear': () => true,
    'value-change': (_details: PayloadOf<TimeRangePickerProps, 'onValueChange'>) => true,
    'open-change': (_details: PayloadOf<TimeRangePickerProps, 'onOpenChange'>) => true,
    'update:value': (_value: PayloadOf<TimeRangePickerProps, 'onValueChange'>['value']) => true,
    'update:open': (_open: PayloadOf<TimeRangePickerProps, 'onOpenChange'>['open']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TimeRangePickerRootSlotProps) => VNode[]
    /** 不写默认插槽时标题的内容，盖过 label 文字。 */
    label?: () => VNode[]
  }>,
  // 先把值与开合的变化同时通知给事件和 v-model，再建机器并下发上下文，最后返回渲染函数
  setup(props, { slots, emit }) {
    const notifyValue: TimeRangePickerProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyOpen: TimeRangePickerProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    useFieldsetDisabled()
    const ctx = useTimeRangePicker(withHandlers(withXhConfig('time-range-picker', useFormControlProps(props)), { onClear: () => emit('clear') }) as TimeRangePickerProps, {
      onValueChange: notifyValue,
      onOpenChange: notifyOpen,
    })
    provideTimeRangePicker(ctx)

    // 没写默认插槽时照 timeRangePickerStructure 铺整套结构
    return () => h('div', ctx.api.value.getRootProps(), !slots.default
      ? renderDefaultStructure(ctx.api.value, props.label, slots.label)
      : slots.default({
          open: ctx.api.value.open,
          value: ctx.api.value.value,
          start: ctx.api.value.start,
          end: ctx.api.value.end,
          empty: ctx.api.value.empty,
          outOfRange: ctx.api.value.outOfRange,
          reversed: ctx.api.value.reversed,
          segments: ctx.api.value.segments,
          columnGroups: ctx.api.value.columnGroups,
          canClear: ctx.api.value.canClear,
          setOpen: ctx.api.value.setOpen,
          setValue: ctx.api.value.setValue,
          clear: ctx.api.value.clear,
        }))
  },
})

export const XhTimeRangePickerLabel = defineComponent({
  name: 'XhTimeRangePickerLabel',
  // 标题：渲染时向根登记「有标题」，其余可聚焦部件的 aria-labelledby 据此决定指不指过来
  setup(_, { slots }) {
    const ctx = useTimeRangePickerContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    // 仍用原生 label 保持表单语义，点标题聚焦第一段由连接层的 click 接管
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhTimeRangePickerControl = defineComponent({
  name: 'XhTimeRangePickerControl',
  // 输入行：整行是浮层的定位锚点，节点引用交给上下文
  setup(_, { slots }) {
    const ctx = useTimeRangePickerContext()
    return () => h('div', {
      ...ctx.api.value.getControlProps(),
      ref: (el: unknown) => { ctx.controlRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhTimeRangePickerSegmentGroup = defineComponent({
  name: 'XhTimeRangePickerSegmentGroup',
  props: {
    // 端号：0 起点、1 终点，兼收字符串以支持模板里写 index="1"
    index: { type: [Number, String] as PropType<number | string>, default: 0 },
  },
  // 一端的段位容器：把端号换算成 0 / 1 并下发给组内的段位与影子输入
  setup(props, { slots }) {
    const ctx = useTimeRangePickerContext()
    const index = computed<TimeRangePickerEndIndex>(() => resolveTimeRangePickerEndIndex(props.index))
    // 组内的段位据此认领起止
    provideTimeRangePickerEnd({ index })
    return () => h('div', ctx.api.value.getSegmentGroupProps({ index: index.value }), slots.default?.())
  },
})

export const XhTimeRangePickerSegment = defineComponent({
  name: 'XhTimeRangePickerSegment',
  props: {
    // 段的身份由作者声明；属于哪一端跟着所在的段位容器走
    segment: { type: String as PropType<TimeSegmentType>, required: true },
  },
  // 一个时间段：端号取所在容器，身份取 segment prop
  setup(props, { slots }) {
    const ctx = useTimeRangePickerContext()
    const end = useTimeRangePickerEndContext()
    // 有插槽用插槽，否则显示该段的文字，空段为占位串
    return () => h(
      'span',
      ctx.api.value.getSegmentProps({ index: end.index.value, segment: props.segment }),
      slots.default?.() ?? ctx.api.value.getSegmentText({ index: end.index.value, segment: props.segment }),
    )
  },
})

export const XhTimeRangePickerRangeSeparator = defineComponent({
  name: 'XhTimeRangePickerRangeSeparator',
  // 起止两组段位之间的分隔符，缺省显示「-」
  setup(_, { slots }) {
    const ctx = useTimeRangePickerContext()
    return () => h(
      'span',
      ctx.api.value.getRangeSeparatorProps(),
      slots.default?.() ?? '-',
    )
  },
})

export const XhTimeRangePickerTrigger = defineComponent({
  name: 'XhTimeRangePickerTrigger',
  // 展开钮：并入字段的描述与标签线，节点引用交给上下文，浮层收起时焦点归还给它
  setup(_, { slots }) {
    // 放进字段时字段的说明与错误文案接到触发钮上；按钮不收 aria-required / aria-readonly，只取描述链，
    // 只读、必填与校验状态由各段自己按字段状态投影
    const fieldWiring = useFieldGroupWiring()
    // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
    const fieldLabel = useFieldLabelWiring()
    const ctx = useTimeRangePickerContext()
    return () => h('button', fieldLabel.value({
      ...fieldWiring.value,
      ...ctx.api.value.getTriggerProps(),
      // 归还焦点要落到它身上：锚点取的是整个输入行，那一层不可聚焦
      ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
    }), slots.default?.())
  },
})

export const XhTimeRangePickerClearTrigger = defineComponent({
  name: 'XhTimeRangePickerClearTrigger',
  // 清空按钮：属性与点击行为都来自 connect
  setup(_, { slots }) {
    const ctx = useTimeRangePickerContext()
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

export const XhTimeRangePickerPositioner = defineComponent({
  name: 'XhTimeRangePickerPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 浮层定位层：经 Portal 搬到落点，随退场闸门保留到退场播完；横向溢出时的自绘横条与 content 同级
  setup(props, { slots, attrs }) {
    const ctx = useTimeRangePickerContext()
    // 浮层面板的自绘条：两组时列并排放不下时面板整体横滚，横条与 content 同级挂在已经 fixed 的 positioner 上，
    // 条子走浮层 4px 档；各列自己竖滚的条子贴在列上、挂在 content 里
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => ctx.contentRef.value,
      axes: ['horizontal'],
      props: () => ({ dir: (ctx.api.value.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
    })
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.controlRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

export const XhTimeRangePickerContent = defineComponent({
  name: 'XhTimeRangePickerContent',
  // 浮层内容：节点常驻，可见性跟着退场闸门走；面板是否挂载由 headless 判定
  setup(_, { slots }) {
    const ctx = useTimeRangePickerContext()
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

export const XhTimeRangePickerPresetGroup = defineComponent({
  name: 'XhTimeRangePickerPresetGroup',
  slots: Object as SlotsType<{
    /** 自行铺设条目；未写时按 presets 数据自动铺设，两者产出的 DOM 一致。 */
    default?: (props: TimeRangePickerPresetsSlotProps) => VNode[]
  }>,
  // 根是片段（选项列节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列节点上
  inheritAttrs: false,
  // 快捷选项列：没写插槽时按 presets 数据铺条目；列定高竖滚，自绘滚动条贴在列旁
  setup(_, { slots, attrs }) {
    const ctx = useTimeRangePickerContext()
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

export const XhTimeRangePickerPreset = defineComponent({
  name: 'XhTimeRangePickerPreset',
  props: {
    /** 该条目的身份，与 presets 数据中的 value 逐字对应。 */
    value: { type: String, required: true },
  },
  slots: Object as SlotsType<{
    /** 条目内容；未写时使用数据中的 label。 */
    default?: () => VNode[]
  }>,
  // 一条快捷选项：写了插槽用插槽，否则显示 presets 数据里同 value 那条的 label
  setup(props, { slots }) {
    const ctx = useTimeRangePickerContext()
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

export const XhTimeRangePickerColumnGroup = defineComponent({
  name: 'XhTimeRangePickerColumnGroup',
  props: {
    // 端号：0 起点、1 终点，兼收字符串以支持模板里写 index="1"
    index: { type: [Number, String] as PropType<number | string>, default: 0 },
  },
  slots: Object as SlotsType<{
    default?: (props: TimeRangePickerColumnGroupSlotProps) => VNode[]
  }>,
  // 一端的时列外壳：把端号下发给组内的小标题、列与选项，插槽收到这一端的列
  setup(props, { slots }) {
    const ctx = useTimeRangePickerContext()
    const index = computed<TimeRangePickerEndIndex>(() => resolveTimeRangePickerEndIndex(props.index))
    // 组内的小标题、列与选项据此认领起止
    provideTimeRangePickerEnd({ index })
    return () => h(
      'div',
      ctx.api.value.getColumnGroupProps({ index: index.value }),
      slots.default?.({ columns: ctx.api.value.columnGroups[index.value].columns }),
    )
  },
})

export const XhTimeRangePickerColumnGroupLabel = defineComponent({
  name: 'XhTimeRangePickerColumnGroupLabel',
  // 列组顶上的小标题，端号取所在列组
  setup(_, { slots }) {
    const ctx = useTimeRangePickerContext()
    const end = useTimeRangePickerEndContext()
    return () => h('div', ctx.api.value.getColumnGroupLabelProps({ index: end.index.value }), slots.default?.())
  },
})

export const XhTimeRangePickerColumn = defineComponent({
  name: 'XhTimeRangePickerColumn',
  props: {
    unit: { type: String as PropType<TimePickerColumnUnit>, required: true },
  },
  slots: Object as SlotsType<{
    default?: (props: TimeRangePickerColumnSlotProps) => VNode[]
  }>,
  // 根是片段（列节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列节点上
  inheritAttrs: false,
  // 一列时间选项：按端号与 unit 定位这一列并下传 unit，插槽收到这一列的选项；自绘滚动条贴在列旁
  setup(props, { slots, attrs }) {
    const ctx = useTimeRangePickerContext()
    const end = useTimeRangePickerEndContext()
    const unit = computed(() => props.unit)
    // 下传单位，供列内选项取到自己归哪一列
    provideTimeRangePickerColumn({ unit })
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
          ...mergeProps(ctx.api.value.getColumnProps({ index: end.index.value, unit: props.unit }), attrs),
          ref: (el: unknown) => { columnRef.value = el as HTMLElement },
        },
        slots.default?.({ options: ctx.api.value.columnGroups[end.index.value].columns.find(c => c.unit === props.unit)?.options ?? [] }),
      ),
      ...bars.render(),
    ]
  },
})

export const XhTimeRangePickerItem = defineComponent({
  name: 'XhTimeRangePickerItem',
  props: {
    /** 两位补零的显示串（'09' / '30'）；上下午列写 '00' / '01'。 */
    value: { type: String, required: true },
  },
  // 一格时间选项：端号取所在列组，单位取所在列，value 是两位补零的显示串
  setup(props, { slots }) {
    const ctx = useTimeRangePickerContext()
    const end = useTimeRangePickerEndContext()
    const { unit } = useTimeRangePickerColumnContext()
    // 有插槽用插槽，否则显示这一格该显示的文字（上下午列按 locale 译成「上午 / 下午」）
    return () => h(
      'div',
      ctx.api.value.getItemProps({ index: end.index.value, unit: unit.value, value: props.value }),
      slots.default?.() ?? ctx.api.value.getItemText({ unit: unit.value, value: props.value }),
    )
  },
})

export const XhTimeRangePickerHiddenInput = defineComponent({
  name: 'XhTimeRangePickerHiddenInput',
  props: {
    // 写在段位容器外面时用它指明属于哪一端；写在容器里面不必给，跟着容器走
    index: { type: [Number, String] as PropType<number | string> },
  },
  // 影子输入：index 缺省时跟随所在容器的端号，写在容器外面时用 index 指明
  setup(props) {
    const ctx = useTimeRangePickerContext()
    const end = useTimeRangePickerEndContext()
    return () => {
      const index = props.index === undefined ? end.index.value : resolveTimeRangePickerEndIndex(props.index)
      return h('input', ctx.api.value.getHiddenInputProps({ index }))
    }
  },
})

/** 结构里的部件 → 部件组件。 */
const TIME_RANGE_PICKER_PARTS = {
  'label': XhTimeRangePickerLabel,
  'control': XhTimeRangePickerControl,
  'segment-group': XhTimeRangePickerSegmentGroup,
  'segment': XhTimeRangePickerSegment,
  'range-separator': XhTimeRangePickerRangeSeparator,
  'trigger': XhTimeRangePickerTrigger,
  'clear-trigger': XhTimeRangePickerClearTrigger,
  'positioner': XhTimeRangePickerPositioner,
  'content': XhTimeRangePickerContent,
  'preset-group': XhTimeRangePickerPresetGroup,
  'preset': XhTimeRangePickerPreset,
  'column-group': XhTimeRangePickerColumnGroup,
  'column-group-label': XhTimeRangePickerColumnGroupLabel,
  'column': XhTimeRangePickerColumn,
  'item': XhTimeRangePickerItem,
  'hidden-input': XhTimeRangePickerHiddenInput,
}

/**
 * 未写默认插槽时照 timeRangePickerStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 标题文字由 label 给出，需要放置其他内容时由 label 插槽接管。
 */
function renderDefaultStructure(api: TimeRangePickerApi, label: string | undefined, labelSlot?: () => VNode[]): VNode[] {
  const nodes = timeRangePickerStructure(api, { label, slotted: name => name === 'label' && labelSlot != null })
  return renderStructure(nodes, TIME_RANGE_PICKER_PARTS, node => node.slot?.name === 'label' ? labelSlot?.() : undefined)
}

// 各组件接受的 props，与 React 同名
export type XhTimeRangePickerClearTriggerProps = PropsOf<typeof XhTimeRangePickerClearTrigger>
export type XhTimeRangePickerColumnProps = PropsOf<typeof XhTimeRangePickerColumn>
export type XhTimeRangePickerColumnGroupProps = PropsOf<typeof XhTimeRangePickerColumnGroup>
export type XhTimeRangePickerColumnGroupLabelProps = PropsOf<typeof XhTimeRangePickerColumnGroupLabel>
export type XhTimeRangePickerContentProps = PropsOf<typeof XhTimeRangePickerContent>
export type XhTimeRangePickerControlProps = PropsOf<typeof XhTimeRangePickerControl>
export type XhTimeRangePickerHiddenInputProps = PropsOf<typeof XhTimeRangePickerHiddenInput>
export type XhTimeRangePickerItemProps = PropsOf<typeof XhTimeRangePickerItem>
export type XhTimeRangePickerLabelProps = PropsOf<typeof XhTimeRangePickerLabel>
export type XhTimeRangePickerPositionerProps = PropsOf<typeof XhTimeRangePickerPositioner>
export type XhTimeRangePickerPresetProps = PropsOf<typeof XhTimeRangePickerPreset>
export type XhTimeRangePickerPresetGroupProps = PropsOf<typeof XhTimeRangePickerPresetGroup>
export type XhTimeRangePickerRangeSeparatorProps = PropsOf<typeof XhTimeRangePickerRangeSeparator>
export type XhTimeRangePickerRootProps = PropsOf<typeof XhTimeRangePickerRoot>
export type XhTimeRangePickerSegmentProps = PropsOf<typeof XhTimeRangePickerSegment>
export type XhTimeRangePickerSegmentGroupProps = PropsOf<typeof XhTimeRangePickerSegmentGroup>
export type XhTimeRangePickerTriggerProps = PropsOf<typeof XhTimeRangePickerTrigger>
