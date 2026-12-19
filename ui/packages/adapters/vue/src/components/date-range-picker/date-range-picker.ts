/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Size, Tone } from '@xihan-ui/core'
import type {
  CalendarCellProps,
  CalendarGranularity,
  CalendarRangePickerApi,
  CalendarView,
  DateFieldSegmentState,
  DatePickerTimeUnit,
  DateRangePickerApi,
  DateRangePickerEndIndex,
  DateRangePickerPreset,
  DateRangePickerPresetState,
  DateRangePickerSchema,
  DateSegmentPlaceholders,
  DateSegmentSet,
  DateSegmentType,
  TimeHourCycle,
  TimeStep,
  TimeUnavailablePredicate,
} from '@xihan-ui/headless'
import type { ComputedRef, PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { dateRangePickerFieldAt, dateRangePickerStructure, resolveDateRangePickerFieldIndex, resolveDateRangePickerPanelIndex } from '@xihan-ui/headless'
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
  provideDateRangePicker,
  provideDateRangePickerCell,
  provideDateRangePickerColumnGroup,
  provideDateRangePickerPanel,
  provideDateRangePickerSegmentGroup,
  provideDateRangePickerTimeColumn,
  useDateRangePickerCellContext,
  useDateRangePickerColumnGroupContext,
  useDateRangePickerContext,
  useDateRangePickerPanelContext,
  useDateRangePickerSegmentGroupContext,
  useDateRangePickerTimeColumnContext,
} from './context'
import { useDateRangePickerWithRoot } from './use-date-range-picker'

type DateRangePickerProps = DateRangePickerSchema['props']

/**
 * 部件属于并排的第几张面板：自己写了即按自己写的，未写时跟随所在的日历。
 * 兼收字符串以支持模板中写 index="1"。
 */
function usePanelIndex(props: { index?: number | string }): ComputedRef<number> {
  const panel = useDateRangePickerPanelContext()
  return computed(() => resolveDateRangePickerPanelIndex(props.index, panel.index.value))
}

/** 默认插槽的载荷：选择器的开合与两端、内嵌范围日历的展示数据、两组段位，以及改写值的句柄。 */
export type DateRangePickerRootSlotProps
  = & Pick<
    DateRangePickerApi,
    | 'open'
    | 'value'
    | 'start'
    | 'end'
    | 'periodValue'
    | 'focusedValue'
    | 'canClear'
    | 'setOpen'
    | 'setValue'
    | 'clear'
  >
  & Pick<
    CalendarRangePickerApi,
    | 'visibleMonth'
    | 'panels'
    | 'periods'
    | 'rows'
    | 'weeks'
    | 'weekDays'
    | 'headingLabel'
    | 'canGoPrev'
    | 'canGoNext'
  >
  & {
    /** 起点组段位。 */
    segments: DateFieldSegmentState[]
    /** 终点组段位。 */
    endSegments: DateFieldSegmentState[]
  }

/** 段位默认插槽的载荷：本段的投影；下标越界时缺席。 */
export interface DateRangePickerSegmentSlotProps {
  segment: DateFieldSegmentState | undefined
}

/** 快捷选项列默认插槽的载荷：逐条的投影，作者据此自行铺设条目。 */
export interface DateRangePickerPresetsSlotProps {
  presets: readonly DateRangePickerPresetState[]
}

export const XhDateRangePickerRoot = defineComponent({
  name: 'XhDateRangePickerRoot',
  // 有 connect / machine 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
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
    /** 周首日，0 = 星期日 … 6 = 星期六；不给按 locale。只改日历的表头、行首与 Home / End，月份名与星期名仍按 locale。 */
    firstDayOfWeek: { type: Number },
    timeZone: { type: String },
    /** 选择粒度；两组输入行铺设哪几段也跟随它。 */
    granularity: { type: String as PropType<CalendarGranularity> },
    /** 面板当前所处的层级；给定即受控，默认跟随 granularity。 */
    activeView: { type: String as PropType<CalendarView> },
    /** 输入行铺设哪几段；未提供时按 granularity 推导。 */
    segments: { type: Array as PropType<DateSegmentSet> },
    /** 逐段的占位串，两组段位共用，覆盖内置的 yyyy / mm / dd。 */
    placeholder: { type: Object as PropType<DateSegmentPlaceholders> },
    /** 起点那组段位的整条占位：一段都没填、焦点也不在段上时显示这句文字，焦点进到段上即换回段位。 */
    startPlaceholder: { type: String },
    /** 终点那组段位的整条占位，规则同 startPlaceholder。 */
    endPlaceholder: { type: String },
    /** 并排展示几页；默认 1，起止常跨月时可设为 2。 */
    visibleCount: { type: Number },
    /** 日历恒渲染六行，默认开启。关闭后翻页时浮层高度会随月份变化。 */
    fixedWeeks: { type: Boolean, default: undefined },
    /** 初始聚焦日，同时决定展开时先落在哪一页；未提供时退回起点，再退回今天。 */
    defaultFocusedValue: { type: String },
    /** 快捷选项；提供后浮层中多出一列，日期要在自己的 computed 中计算后再传入。 */
    presets: { type: Array as PropType<DateRangePickerPreset[]> },
    isDateUnavailable: { type: Function as PropType<(value: string, anchor: string | null) => boolean> },
    /** 允许跨过不可用的日期；默认关闭，落下起点后只能选到两侧最近的不可用日为止。 */
    allowNonContiguousRanges: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    /** 清空能力，缺省开启；写 false 时不铺清空按钮，api.clear() 也不生效。 */
    clearable: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    name: { type: String },
    // 终点那份隐藏输入的表单名；不给即终点不参与提交
    endName: { type: String },
    // 两组段位各自的读屏名字与快捷选项列的名字
    translations: { type: Object as PropType<DateRangePickerProps['translations']> },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
    dir: { type: String as PropType<Direction> },
    closeOnSelect: { type: Boolean, default: undefined },
    /** 第一次展开时才挂载 content 里的面板（两张日历、快捷选项、时间列与底栏），默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的面板，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    /** 一体化时间：两端升格为日期时间，起止各多出一组时间列，由确认按钮收口；只在按天挑时生效。 */
    showTime: { type: Boolean, default: undefined },
    timeGranularity: { type: String as PropType<DateRangePickerProps['timeGranularity']> },
    /** showTime 的小时制，默认 24；12 时多出上下午列与上下午段。 */
    hourCycle: { type: Number as PropType<TimeHourCycle> },
    /** showTime 时间列按单位的步进：`{ hour?, minute?, second? }`。 */
    timeStep: { type: Object as PropType<TimeStep> },
    /** showTime 时间列的逐格可选性：时列按 24 小时制给值，第三个参数带这一端已选的时分、日期与端号。 */
    isTimeUnavailable: { type: Function as PropType<TimeUnavailablePredicate> },
    /** 只点日期时起止各补的时刻，例如 ['00:00:00', '23:59:59']。 */
    defaultTime: { type: Array as unknown as PropType<[string, string]> },
    /** 当前编辑哪一端；给定即受控，未给时每次展开按入口重定。 */
    activeIndex: { type: Number as PropType<DateRangePickerEndIndex> },
  },
  // *-change 携带 details 对象，update:* 携带裸值；值恒为 [start, end]，只填了终点时是 ['', end]
  emits: {
    'clear': () => true,
    'value-change': (_details: PayloadOf<DateRangePickerProps, 'onValueChange'>) => true,
    'open-change': (_details: PayloadOf<DateRangePickerProps, 'onOpenChange'>) => true,
    'focused-value-change': (_details: PayloadOf<DateRangePickerProps, 'onFocusedValueChange'>) => true,
    'active-view-change': (_details: PayloadOf<DateRangePickerProps, 'onActiveViewChange'>) => true,
    'update:value': (_value: PayloadOf<DateRangePickerProps, 'onValueChange'>['value']) => true,
    'update:open': (_open: PayloadOf<DateRangePickerProps, 'onOpenChange'>['open']) => true,
    'update:activeView': (_view: PayloadOf<DateRangePickerProps, 'onActiveViewChange'>['activeView']) => true,
    'active-index-change': (_details: PayloadOf<DateRangePickerProps, 'onActiveIndexChange'>) => true,
    'update:activeIndex': (_index: PayloadOf<DateRangePickerProps, 'onActiveIndexChange'>['activeIndex']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: DateRangePickerRootSlotProps) => VNode[]
    /** 不写默认插槽时标题的内容，盖过 label 文字。 */
    label?: () => VNode[]
  }>,
  // 把组件事件接成机器回调，建出四台机器并向后代提供上下文；
  // 作者写了默认插槽就把状态交给插槽，没写则铺标准结构
  setup(props, { slots, emit }) {
    const rootRef = ref<HTMLElement | null>(null)
    const notifyValue: DateRangePickerProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyOpen: DateRangePickerProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    // 聚焦日只对外播报，不提供 v-model
    const notifyFocus: DateRangePickerProps['onFocusedValueChange'] = details => emit('focused-value-change', details)
    const notifyActiveView: DateRangePickerProps['onActiveViewChange'] = (details) => {
      emit('active-view-change', details)
      emit('update:activeView', details.activeView)
    }
    const notifyActiveIndex: DateRangePickerProps['onActiveIndexChange'] = (details) => {
      emit('active-index-change', details)
      emit('update:activeIndex', details.activeIndex)
    }
    useFieldsetDisabled()
    const ctx = useDateRangePickerWithRoot(withHandlers(withXhConfig('date-range-picker', useFormControlProps(props)), { onClear: () => emit('clear') }) as DateRangePickerProps, {
      onValueChange: notifyValue,
      onOpenChange: notifyOpen,
      onFocusedValueChange: notifyFocus,
      onActiveViewChange: notifyActiveView,
      onActiveIndexChange: notifyActiveIndex,
    }, rootRef)
    provideDateRangePicker(ctx)
    // 写了默认插槽时网格与段位由作者照插槽里的 weeks（日视图）/ rows（周期视图）/ segments 自行渲染；
    // 没写时照 dateRangePickerStructure 铺整套结构
    return () => h('div', { ...ctx.api.value.getRootProps(), ref: rootRef }, !slots.default
      ? renderDefaultStructure(ctx.api.value, props.label, slots.label)
      : slots.default({
          open: ctx.api.value.open,
          value: ctx.api.value.value,
          start: ctx.api.value.start,
          end: ctx.api.value.end,
          periodValue: ctx.api.value.periodValue,
          focusedValue: ctx.api.value.focusedValue,
          visibleMonth: ctx.api.value.calendar.visibleMonth,
          panels: ctx.api.value.calendar.panels,
          periods: ctx.api.value.calendar.periods,
          rows: ctx.api.value.calendar.rows,
          weeks: ctx.api.value.calendar.weeks,
          weekDays: ctx.api.value.calendar.weekDays,
          headingLabel: ctx.api.value.calendar.headingLabel,
          canGoPrev: ctx.api.value.calendar.canGoPrev,
          canGoNext: ctx.api.value.calendar.canGoNext,
          segments: ctx.api.value.field.segments,
          endSegments: ctx.api.value.fieldEnd.segments,
          canClear: ctx.api.value.canClear,
          setOpen: ctx.api.value.setOpen,
          setValue: ctx.api.value.setValue,
          clear: ctx.api.value.clear,
        }))
  },
})

export const XhDateRangePickerLabel = defineComponent({
  name: 'XhDateRangePickerLabel',
  // 标题：渲染成 span 并登记在场，供触发钮与浮层的名字引用
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    // 渲染为 span 而非 label，点击聚焦由连接层接管
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhDateRangePickerControl = defineComponent({
  name: 'XhDateRangePickerControl',
  // 输入行：登记节点，既是整块控件的盒，也是浮层的定位锚点
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('div', {
      ...ctx.api.value.getControlProps(),
      ref: (el: unknown) => { ctx.controlRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhDateRangePickerSegmentGroup = defineComponent({
  name: 'XhDateRangePickerSegmentGroup',
  props: {
    // 组号：0 起点、1 终点，兼收字符串以支持模板里写 index="1"
    index: { type: [Number, String] as PropType<number | string>, default: 0 },
  },
  // 分段容器：解析组号，向组内提供，渲染 role=group 的外壳
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const index = computed<0 | 1>(() => resolveDateRangePickerFieldIndex(props.index))
    // 组内的段位与隐藏输入据此认领起止
    provideDateRangePickerSegmentGroup({ index })
    // role=group 的分段容器，也是换段时的查询边界
    return () => h(
      'div',
      ctx.api.value.getSegmentGroupProps({ index: index.value }),
      slots.default?.(),
    )
  },
})

export const XhDateRangePickerSegment = defineComponent({
  name: 'XhDateRangePickerSegment',
  props: {
    // 段位下标，兼收字符串以支持模板里写 index="0"
    index: { type: [Number, String] as PropType<number | string> },
    /** 按段名声明该格。段集中没有该段时它收起；与 index 二选一，两个都写时按段名计算。 */
    segment: { type: String as PropType<DateSegmentType> },
  },
  slots: Object as SlotsType<{
    default?: (props: DateRangePickerSegmentSlotProps) => VNode[]
  }>,
  // 单个段位：按下标或段名向分段输入机器取该段，插槽优先，否则显示段文本
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const group = useDateRangePickerSegmentGroupContext()
    return () => {
      const field = dateRangePickerFieldAt(ctx.api.value, group.index.value)
      // 落点由连接层算：按下标还是按段名是同一条路，适配器这边不重写一份
      const declared = props.segment != null
        ? { segment: props.segment }
        : { index: Math.trunc(Number(props.index)) }
      const state = field.segmentOf(declared)
      // 有插槽用插槽，否则渲染连接层算好的段位文本
      return h(
        'div',
        field.getSegmentProps(declared),
        slots.default ? slots.default({ segment: state }) : state?.text,
      )
    }
  },
})

export const XhDateRangePickerRangeSeparator = defineComponent({
  name: 'XhDateRangePickerRangeSeparator',
  // 起止之间的分隔符，没有插槽内容时显示 "-"
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h(
      'span',
      ctx.api.value.getRangeSeparatorProps(),
      slots.default?.() ?? '-',
    )
  },
})

export const XhDateRangePickerClearTrigger = defineComponent({
  name: 'XhDateRangePickerClearTrigger',
  // 清空钮：点击清掉区间两端
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

export const XhDateRangePickerTrigger = defineComponent({
  name: 'XhDateRangePickerTrigger',
  // 触发钮：展开或收起日历浮层，并把字段的描述链与标签并进它的名字链
  setup(_, { slots }) {
    // 放进字段时字段的说明与错误文案接到触发钮上；按钮不收 aria-required / aria-readonly，只取描述链，
    // 只读、必填与校验状态由各段自己按字段状态投影
    const fieldWiring = useFieldGroupWiring()
    // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
    const fieldLabel = useFieldLabelWiring()
    const ctx = useDateRangePickerContext()
    return () => h('button', fieldLabel.value({ ...fieldWiring.value, ...ctx.api.value.getTriggerProps() }), slots.default?.())
  },
})

export const XhDateRangePickerPositioner = defineComponent({
  name: 'XhDateRangePickerPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 浮层定位层：搬到 portal 落点，里面放内容与自绘滚动条，并登记定位节点
  setup(props, { slots, attrs }) {
    const ctx = useDateRangePickerContext()
    // 浮层面板的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner；
    // 面板皮肤两轴都滚，条子走浮层 4px 档
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => ctx.contentRef.value,
      scope: ctx.services.root.scope,
      axes: ['vertical', 'horizontal'],
      props: () => ({ dir: (ctx.api.value.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
    })
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => {
      const target = props.container ?? ctx.portalTarget.value
      return h(XhPortal, {
        to: target,
        source: ctx.controlRef,
        present: ctx.visible.value,
        // SSR 与客户端首帧都还没有真实 root：保持同一原地结构，绑定 Scope 后再搬运。
        disabled: props.container == null && typeof target === 'string',
      }, () => [
        h('div', {
          ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
          ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
        }, [...(slots.default?.() ?? []), ...bars.render()]),
      ])
    }
  },
})

export const XhDateRangePickerContent = defineComponent({
  name: 'XhDateRangePickerContent',
  // 浮层内容：登记节点，收起态等退场播完才隐藏，面板是否挂载交给 headless 判断
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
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

// 以下是内嵌范围日历的角色节点，DOM 上带 data-scope="calendar-range-picker"，行为取自本组件持有的日历机器

export const XhDateRangePickerCalendar = defineComponent({
  name: 'XhDateRangePickerCalendar',
  props: {
    /** 并排的第几张面板，默认 0。写在这里，面板内的标题、网格与格子就不必各写一遍。 */
    index: { type: [Number, String], default: 0 },
  },
  // 内嵌日历：解析面板号并向后代提供，渲染日历根节点
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    provideDateRangePickerPanel({ index: usePanelIndex(props) })
    // 内嵌日历的挂载点，同时是日历的根节点
    return () => h('div', ctx.api.value.getCalendarProps(), slots.default?.())
  },
})

export const XhDateRangePickerPresetGroup = defineComponent({
  name: 'XhDateRangePickerPresetGroup',
  slots: Object as SlotsType<{
    /** 自行铺设条目；未写时按 presets 数据自动铺设，两者产出的 DOM 一致。 */
    default?: (props: DateRangePickerPresetsSlotProps) => VNode[]
  }>,
  // 根是片段（选项列节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列节点上
  inheritAttrs: false,
  // 快捷选项列：自己滚动，贴两轴滚动条；插槽有内容时以作者为准，否则按 presets 数据铺条目
  setup(_, { slots, attrs }) {
    const ctx = useDateRangePickerContext()
    const presetGroupRef = ref<HTMLElement | null>(null)
    // 快捷选项列自己滚（窄视口横排横滚、宽视口竖排竖滚）：两轴的条子贴在它的盒子上、紧跟在它后面
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => presetGroupRef.value,
      anchor: 'layer',
      axes: ['vertical', 'horizontal'],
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

export const XhDateRangePickerPreset = defineComponent({
  name: 'XhDateRangePickerPreset',
  props: {
    /** 该条目的身份，与 presets 数据中的 value 逐字对应。 */
    value: { type: String, required: true },
  },
  slots: Object as SlotsType<{
    /** 条目内容；未写时使用数据中的 label。 */
    default?: () => VNode[]
  }>,
  // 单个快捷选项：插槽有内容用插槽，否则显示数据里的 label
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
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

/** 一格时间选项：value 写两位补零的值（上下午列写 '00' / '01'）；没写内容时显示按 locale 译好的文字。要放在 XhDateRangePickerTimeColumn 里。 */
export const XhDateRangePickerTimeItem = defineComponent({
  name: 'XhDateRangePickerTimeItem',
  props: {
    /** 这一格的值，与时间列的可选值逐字对应。 */
    value: { type: String, required: true },
  },
  slots: Object as SlotsType<{
    /** 格里的内容；未写时显示按 locale 译好的文字。 */
    default?: () => VNode[]
  }>,
  // 单格时间选项：按所在端、所在列与自身的 value 取属性，插槽有内容用插槽，否则显示译好的文字
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const group = useDateRangePickerColumnGroupContext()
    const column = useDateRangePickerTimeColumnContext()
    return () => {
      const api = ctx.api.value
      const item = { index: group.index.value, unit: column.unit.value, value: props.value }
      const authored = slots.default?.()
      return h('div', api.getTimeItemProps(item), slotPaints(authored) ? authored : api.getTimeItemText({ unit: item.unit, value: item.value }))
    }
  },
})

/**
 * 一端的一列时间选项连同贴在它盒子上的竖条：每列一台滚动条机器。端号取所在的 XhDateRangePickerColumnGroup；
 * 不写默认插槽时按这一列的可选值铺 XhDateRangePickerTimeItem；这一单位不在当前精度里（如没开秒）时整列不渲染。
 */
export const XhDateRangePickerTimeColumn = defineComponent({
  name: 'XhDateRangePickerTimeColumn',
  props: {
    /** 这一列的单位：hour、minute、second 或 dayPeriod。 */
    unit: { type: String as PropType<DatePickerTimeUnit>, required: true },
  },
  slots: Object as SlotsType<{
    /** 自行铺 XhDateRangePickerTimeItem；未写时按这一列的可选值自动铺。 */
    default?: () => VNode[]
  }>,
  // 一列时间选项：提供单位给列里的时间项，登记竖向滚动条；不写插槽时按这一列的可选值铺时间项
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const group = useDateRangePickerColumnGroupContext()
    provideDateRangePickerTimeColumn({ unit: computed(() => props.unit) })
    const timeColumnRef = ref<HTMLElement | null>(null)
    // 定高的时间列自己竖滚：条子贴在本列的盒子上、紧跟在它后面（浮层 4px 档）
    const bars = useOverlayScrollbars({
      present: () => ctx.visible.value,
      scrollable: () => timeColumnRef.value,
      anchor: 'layer',
      props: () => ({ dir: (ctx.api.value.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
    })
    onUpdated(() => bars.measure())
    return () => {
      const api = ctx.api.value
      const column = api.timeColumnGroups[group.index.value].columns.find(item => item.unit === props.unit)
      // 这一单位不在当前精度里（如没开秒）：整列不渲染
      if (!column)
        return null
      return [
        h(
          'div',
          {
            ...api.getTimeColumnProps({ index: group.index.value, unit: column.unit }),
            ref: (el: unknown) => { timeColumnRef.value = el as HTMLElement },
          },
          slots.default?.() ?? column.options.map(option => h(XhDateRangePickerTimeItem, { key: option, value: option })),
        ),
        ...bars.render(),
      ]
    }
  },
})

/** 时间组顶部的小标题，纯视觉：没写内容时显示 translations.startTime / endTime。要放在 XhDateRangePickerColumnGroup 里。 */
export const XhDateRangePickerColumnGroupLabel = defineComponent({
  name: 'XhDateRangePickerColumnGroupLabel',
  slots: Object as SlotsType<{
    /** 小标题的内容；未写时显示这一端的名字。 */
    default?: () => VNode[]
  }>,
  // 时间组的小标题：纯视觉，没写内容时显示这一端的名字
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    const group = useDateRangePickerColumnGroupContext()
    return () => {
      const api = ctx.api.value
      const authored = slots.default?.()
      return h('div', api.getColumnGroupLabelProps({ index: group.index.value }), slotPaints(authored) ? authored : api.timeColumnGroups[group.index.value].label)
    }
  },
})

/**
 * 一端的时间组外壳（role=group）：index 写 0 起点、1 终点。不写默认插槽时铺小标题与这一端的各列；
 * 没开 showTime 时连接层写 hidden。
 */
export const XhDateRangePickerColumnGroup = defineComponent({
  name: 'XhDateRangePickerColumnGroup',
  props: {
    /** 0 起点、1 终点，兼收字符串以支持模板里写 index="1"。 */
    index: { type: [Number, String] as PropType<number | string>, default: 0 },
  },
  slots: Object as SlotsType<{
    /** 自行铺小标题与各列；未写时按这一端的列自动铺。 */
    default?: () => VNode[]
  }>,
  // 一端的时间组外壳：解析端号并向组内提供；不写插槽时铺小标题与这一端的各列
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const index = computed<DateRangePickerEndIndex>(() => resolveDateRangePickerFieldIndex(props.index))
    // 组内的小标题、时间列与时间项据此认领起止
    provideDateRangePickerColumnGroup({ index })
    return () => {
      const api = ctx.api.value
      return h('div', api.getColumnGroupProps({ index: index.value }), slots.default?.() ?? [
        h(XhDateRangePickerColumnGroupLabel),
        ...api.timeColumnGroups[index.value].columns.map(column => h(XhDateRangePickerTimeColumn, { unit: column.unit, key: column.unit })),
      ])
    }
  },
})

export const XhDateRangePickerTimePanel = defineComponent({
  name: 'XhDateRangePickerTimePanel',
  // 起止两组时间列整组自动铺开
  setup() {
    const ctx = useDateRangePickerContext()
    // 起止两组时间列整组自动铺：每组一个外壳、一行小标题与时/分[/秒][/上下午]各一列；没开 showTime 时整组带 hidden
    return () => ctx.api.value.timeColumnGroups.map(group => h(XhDateRangePickerColumnGroup, { index: group.index, key: group.index }))
  },
})

export const XhDateRangePickerConfirmTrigger = defineComponent({
  name: 'XhDateRangePickerConfirmTrigger',
  // 确认钮：showTime 下挑完日期与时刻后由它收起浮层
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('button', ctx.api.value.getConfirmTriggerProps(), slots.default?.())
  },
})

export const XhDateRangePickerFooter = defineComponent({
  name: 'XhDateRangePickerFooter',
  // 浮层底部的通栏操作区
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    // 浮层底部的通栏操作区：写在 content 里、排在面板主体之后，确认钮通常放在这里；
    // 不进任何集合的拥有关系，方向键走不到，里面的按钮照常进 Tab 序列
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

export const XhDateRangePickerHeader = defineComponent({
  name: 'XhDateRangePickerHeader',
  // 日历头部：翻页钮与标题所在的一行
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('div', ctx.api.value.calendar.getHeaderProps(), slots.default?.())
  },
})

export const XhDateRangePickerPrevYearTrigger = defineComponent({
  name: 'XhDateRangePickerPrevYearTrigger',
  // 上一年按钮
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('button', ctx.api.value.calendar.getPrevYearTriggerProps(), slots.default?.())
  },
})

export const XhDateRangePickerPrevTrigger = defineComponent({
  name: 'XhDateRangePickerPrevTrigger',
  // 上一页按钮（按当前层级翻一页）
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('button', ctx.api.value.calendar.getPrevTriggerProps(), slots.default?.())
  },
})

export const XhDateRangePickerNextTrigger = defineComponent({
  name: 'XhDateRangePickerNextTrigger',
  // 下一页按钮（按当前层级翻一页）
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('button', ctx.api.value.calendar.getNextTriggerProps(), slots.default?.())
  },
})

export const XhDateRangePickerNextYearTrigger = defineComponent({
  name: 'XhDateRangePickerNextYearTrigger',
  // 下一年按钮
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('button', ctx.api.value.calendar.getNextYearTriggerProps(), slots.default?.())
  },
})

export const XhDateRangePickerHeading = defineComponent({
  name: 'XhDateRangePickerHeading',
  props: {
    /** 属于第几个面板；未写时跟随所在的日历。 */
    index: { type: [Number, String] },
  },
  // 面板标题：面板号取自自己或所在日历，没有插槽内容时显示本面板的标题文字
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const index = usePanelIndex(props)
    // 有插槽用插槽，否则渲染本面板的标题
    return () => h(
      'div',
      ctx.api.value.calendar.getHeadingProps({ index: index.value }),
      slots.default?.() ?? (ctx.api.value.calendar.panels[index.value]?.headingLabel ?? ctx.api.value.calendar.headingLabel),
    )
  },
})

export const XhDateRangePickerHeadingYearTrigger = defineComponent({
  name: 'XhDateRangePickerHeadingYearTrigger',
  props: {
    /** 属于第几个面板；未写时跟随所在的日历。 */
    index: { type: [Number, String] },
  },
  // 标题里年那一截的按钮：点了切到年视图
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const index = usePanelIndex(props)
    // 有插槽用插槽，否则渲染标题里年那一截；年视图下它是整个十年跨度
    return () => h(
      'button',
      ctx.api.value.calendar.getHeadingYearTriggerProps({ index: index.value }),
      slots.default?.() ?? ctx.api.value.calendar.panels[index.value]?.headingYear,
    )
  },
})

export const XhDateRangePickerHeadingMonthTrigger = defineComponent({
  name: 'XhDateRangePickerHeadingMonthTrigger',
  props: {
    /** 属于第几个面板；未写时跟随所在的日历。 */
    index: { type: [Number, String] },
  },
  // 标题里月份那一截的按钮：点了切到月视图；没有插槽内容时显示本面板的月份文字
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const index = usePanelIndex(props)
    return () => h(
      'button',
      ctx.api.value.calendar.getHeadingMonthTriggerProps({ index: index.value }),
      slots.default?.() ?? ctx.api.value.calendar.panels[index.value]?.headingMonth,
    )
  },
})

export const XhDateRangePickerGrid = defineComponent({
  name: 'XhDateRangePickerGrid',
  props: {
    /** 属于第几个面板；未写时跟随所在的日历。 */
    index: { type: [Number, String] },
  },
  // 日期网格：只有第 0 张面板的网格登记为键盘落点
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const index = usePanelIndex(props)
    return () => h(
      'div',
      {
        ...ctx.api.value.calendar.getGridProps({ index: index.value }),
        // 键盘在首个网格上收口；其余面板只渲染，方向键仍能跨面板走（落点按值现查）
        ref: index.value === 0 ? ctx.gridRef : undefined,
      },
      slots.default?.(),
    )
  },
})

export const XhDateRangePickerGridHead = defineComponent({
  name: 'XhDateRangePickerGridHead',
  // 网格表头行：放星期名
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('div', ctx.api.value.calendar.getGridHeadProps(), slots.default?.())
  },
})

export const XhDateRangePickerGridBody = defineComponent({
  name: 'XhDateRangePickerGridBody',
  // 网格主体：放各周的行
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('div', ctx.api.value.calendar.getGridBodyProps(), slots.default?.())
  },
})

// 表头行与日期行共用同一个 role=row
export const XhDateRangePickerWeekRow = defineComponent({
  name: 'XhDateRangePickerWeekRow',
  // 一行周：表头行与日期行共用
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    return () => h('div', ctx.api.value.calendar.getWeekRowProps(), slots.default?.())
  },
})

export const XhDateRangePickerWeekNumber = defineComponent({
  name: 'XhDateRangePickerWeekNumber',
  props: {
    /** 该行行首那一天的 ISO 串。 */
    value: { type: String, required: true },
  },
  // 周序号：value 是该行行首那一天
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    // 有插槽用插槽，否则显示这一行的周序号
    return () => h(
      'span',
      ctx.api.value.calendar.getWeekNumberProps({ value: props.value }),
      slots.default?.() ?? ctx.api.value.calendar.getWeekNumberText({ value: props.value }),
    )
  },
})

export const XhDateRangePickerWeekDay = defineComponent({
  name: 'XhDateRangePickerWeekDay',
  props: {
    // 列序 0-6，兼收字符串
    value: { type: [Number, String] as PropType<number | string>, required: true },
  },
  // 星期名：value 是列序 0-6，没有插槽内容时显示该列的星期文字
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const index = computed(() => Number(props.value))
    return () => h(
      'span',
      ctx.api.value.calendar.getWeekDayProps({ value: index.value }),
      slots.default?.() ?? ctx.api.value.calendar.weekDays[index.value]?.label,
    )
  },
})

export const XhDateRangePickerCell = defineComponent({
  name: 'XhDateRangePickerCell',
  props: {
    /** ISO 日期串。 */
    value: { type: String, required: true },
    /**
     * 属于第几个面板；未写时跟随所在的日历。同一天会同时出现在两个面板中
     * （8 月末的几天也铺在 9 月的首行），是否为本月只有连同面板一起看才能判定。
     */
    index: { type: [Number, String] },
  },
  // 日期格：向格内提供自己声明的那一天与面板号，渲染格子外壳
  setup(props, { slots }) {
    const ctx = useDateRangePickerContext()
    const index = usePanelIndex(props)
    const cell = computed<CalendarCellProps>(() => ({ value: props.value, index: index.value }))
    provideDateRangePickerCell({ cell })
    // 不上报格子卸载，翻月后由日历机器按聚焦日重新落点
    return () => h('div', ctx.api.value.calendar.getCellProps(cell.value), slots.default?.())
  },
})

export const XhDateRangePickerCellTrigger = defineComponent({
  name: 'XhDateRangePickerCellTrigger',
  // 日期格里的可点击层：取所在格声明的那一天
  setup(_, { slots }) {
    const ctx = useDateRangePickerContext()
    const { cell } = useDateRangePickerCellContext()
    return () => h(
      'div',
      ctx.api.value.calendar.getCellTriggerProps(cell.value),
      slots.default?.(),
    )
  },
})

export const XhDateRangePickerHiddenInput = defineComponent({
  name: 'XhDateRangePickerHiddenInput',
  props: {
    // 写在分段容器外面时用它指明属于哪一端；写在容器里面不必给，跟着容器走
    index: { type: [Number, String] as PropType<number | string> },
  },
  // 隐藏的表单输入：显式写了 index 就按它，否则跟着所在分段容器的组号
  setup(props) {
    const ctx = useDateRangePickerContext()
    const group = useDateRangePickerSegmentGroupContext()
    return () => {
      const index = props.index === undefined ? group.index.value : resolveDateRangePickerFieldIndex(props.index)
      return h('input', dateRangePickerFieldAt(ctx.api.value, index).getHiddenInputProps())
    }
  },
})

/** 结构里的部件 → 部件组件；委派出去的部件按「组件名/部件名」查。 */
const DATE_RANGE_PICKER_PARTS = {
  'label': XhDateRangePickerLabel,
  'control': XhDateRangePickerControl,
  'segment-group': XhDateRangePickerSegmentGroup,
  'range-separator': XhDateRangePickerRangeSeparator,
  'trigger': XhDateRangePickerTrigger,
  'clear-trigger': XhDateRangePickerClearTrigger,
  'positioner': XhDateRangePickerPositioner,
  'content': XhDateRangePickerContent,
  'preset-group': XhDateRangePickerPresetGroup,
  'preset': XhDateRangePickerPreset,
  'calendar': XhDateRangePickerCalendar,
  'column-group': XhDateRangePickerColumnGroup,
  'column-group-label': XhDateRangePickerColumnGroupLabel,
  'time-column': XhDateRangePickerTimeColumn,
  'time-item': XhDateRangePickerTimeItem,
  'footer': XhDateRangePickerFooter,
  'confirm-trigger': XhDateRangePickerConfirmTrigger,
  'date-field/segment': XhDateRangePickerSegment,
  'date-field/hidden-input': XhDateRangePickerHiddenInput,
  'calendar-range-picker/header': XhDateRangePickerHeader,
  'calendar-range-picker/prev-year-trigger': XhDateRangePickerPrevYearTrigger,
  'calendar-range-picker/prev-trigger': XhDateRangePickerPrevTrigger,
  'calendar-range-picker/heading': XhDateRangePickerHeading,
  'calendar-range-picker/heading-year-trigger': XhDateRangePickerHeadingYearTrigger,
  'calendar-range-picker/heading-month-trigger': XhDateRangePickerHeadingMonthTrigger,
  'calendar-range-picker/next-trigger': XhDateRangePickerNextTrigger,
  'calendar-range-picker/next-year-trigger': XhDateRangePickerNextYearTrigger,
  'calendar-range-picker/grid': XhDateRangePickerGrid,
  'calendar-range-picker/grid-head': XhDateRangePickerGridHead,
  'calendar-range-picker/week-row': XhDateRangePickerWeekRow,
  'calendar-range-picker/week-day': XhDateRangePickerWeekDay,
  'calendar-range-picker/grid-body': XhDateRangePickerGridBody,
  'calendar-range-picker/cell': XhDateRangePickerCell,
  'calendar-range-picker/cell-trigger': XhDateRangePickerCellTrigger,
}

/**
 * 未写默认插槽时照 dateRangePickerStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 标题文字由 label 给出，需要放置其他内容时由 label 插槽接管。
 */
function renderDefaultStructure(api: DateRangePickerApi, label: string | undefined, labelSlot?: () => VNode[]): VNode[] {
  const nodes = dateRangePickerStructure(api, { label, slotted: name => name === 'label' && labelSlot != null })
  return renderStructure(nodes, DATE_RANGE_PICKER_PARTS, node => node.slot?.name === 'label' ? labelSlot?.() : undefined)
}

// 各组件接受的 props，与 React 同名
export type XhDateRangePickerCalendarProps = PropsOf<typeof XhDateRangePickerCalendar>
export type XhDateRangePickerCellProps = PropsOf<typeof XhDateRangePickerCell>
export type XhDateRangePickerCellTriggerProps = PropsOf<typeof XhDateRangePickerCellTrigger>
export type XhDateRangePickerClearTriggerProps = PropsOf<typeof XhDateRangePickerClearTrigger>
export type XhDateRangePickerColumnGroupProps = PropsOf<typeof XhDateRangePickerColumnGroup>
export type XhDateRangePickerColumnGroupLabelProps = PropsOf<typeof XhDateRangePickerColumnGroupLabel>
export type XhDateRangePickerConfirmTriggerProps = PropsOf<typeof XhDateRangePickerConfirmTrigger>
export type XhDateRangePickerContentProps = PropsOf<typeof XhDateRangePickerContent>
export type XhDateRangePickerControlProps = PropsOf<typeof XhDateRangePickerControl>
export type XhDateRangePickerFooterProps = PropsOf<typeof XhDateRangePickerFooter>
export type XhDateRangePickerGridProps = PropsOf<typeof XhDateRangePickerGrid>
export type XhDateRangePickerGridBodyProps = PropsOf<typeof XhDateRangePickerGridBody>
export type XhDateRangePickerGridHeadProps = PropsOf<typeof XhDateRangePickerGridHead>
export type XhDateRangePickerHeaderProps = PropsOf<typeof XhDateRangePickerHeader>
export type XhDateRangePickerHeadingProps = PropsOf<typeof XhDateRangePickerHeading>
export type XhDateRangePickerHeadingMonthTriggerProps = PropsOf<typeof XhDateRangePickerHeadingMonthTrigger>
export type XhDateRangePickerHeadingYearTriggerProps = PropsOf<typeof XhDateRangePickerHeadingYearTrigger>
export type XhDateRangePickerHiddenInputProps = PropsOf<typeof XhDateRangePickerHiddenInput>
export type XhDateRangePickerLabelProps = PropsOf<typeof XhDateRangePickerLabel>
export type XhDateRangePickerNextTriggerProps = PropsOf<typeof XhDateRangePickerNextTrigger>
export type XhDateRangePickerNextYearTriggerProps = PropsOf<typeof XhDateRangePickerNextYearTrigger>
export type XhDateRangePickerPositionerProps = PropsOf<typeof XhDateRangePickerPositioner>
export type XhDateRangePickerPresetProps = PropsOf<typeof XhDateRangePickerPreset>
export type XhDateRangePickerPresetGroupProps = PropsOf<typeof XhDateRangePickerPresetGroup>
export type XhDateRangePickerPrevTriggerProps = PropsOf<typeof XhDateRangePickerPrevTrigger>
export type XhDateRangePickerPrevYearTriggerProps = PropsOf<typeof XhDateRangePickerPrevYearTrigger>
export type XhDateRangePickerRangeSeparatorProps = PropsOf<typeof XhDateRangePickerRangeSeparator>
export type XhDateRangePickerRootProps = PropsOf<typeof XhDateRangePickerRoot>
export type XhDateRangePickerSegmentProps = PropsOf<typeof XhDateRangePickerSegment>
export type XhDateRangePickerSegmentGroupProps = PropsOf<typeof XhDateRangePickerSegmentGroup>
export type XhDateRangePickerTimeColumnProps = PropsOf<typeof XhDateRangePickerTimeColumn>
export type XhDateRangePickerTimeItemProps = PropsOf<typeof XhDateRangePickerTimeItem>
export type XhDateRangePickerTimePanelProps = PropsOf<typeof XhDateRangePickerTimePanel>
export type XhDateRangePickerTriggerProps = PropsOf<typeof XhDateRangePickerTrigger>
export type XhDateRangePickerWeekDayProps = PropsOf<typeof XhDateRangePickerWeekDay>
export type XhDateRangePickerWeekNumberProps = PropsOf<typeof XhDateRangePickerWeekNumber>
export type XhDateRangePickerWeekRowProps = PropsOf<typeof XhDateRangePickerWeekRow>
