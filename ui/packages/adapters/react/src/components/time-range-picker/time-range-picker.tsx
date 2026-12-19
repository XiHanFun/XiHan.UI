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
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { resolveTimeRangePickerEndIndex, timeRangePickerStructure } from '@xihan-ui/headless'
import { useEffect, useRef } from 'react'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { renderSlot, slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import {
  TimeRangePickerColumnProvider,
  TimeRangePickerEndProvider,
  TimeRangePickerProvider,
  useTimeRangePickerColumnContext,
  useTimeRangePickerContext,
  useTimeRangePickerEndContext,
} from './context'
import { useTimeRangePicker } from './use-time-range-picker'

type TimeRangePickerProps = TimeRangePickerSchema['props']

/** 空函数：给影子输入占一个 onChange 位，值本身由机器持有。 */
function noop(): void {}

/** 函数式 children 的载荷：浮层开合与两端、值状态标志、当前的段与两组时列，以及开合、写值、清空的动作。 */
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

/** 时列外壳函数式 children 的载荷：该端当前应排列的列。 */
export interface TimeRangePickerColumnGroupSlotProps {
  columns: readonly TimePickerColumn[]
}

/** 列函数式 children 的载荷：该列当前的可选值。 */
export interface TimeRangePickerColumnSlotProps {
  options: TimePickerColumn['options']
}

/** 快捷选项列函数式 children 的载荷：逐条的投影，作者据此自行铺设条目。 */
export interface TimeRangePickerPresetsSlotProps {
  presets: readonly TimeRangePickerPresetState[]
}

export interface XhTimeRangePickerRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue'> {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  /** 区间两端 [start, end]；空缺的一端用空串占位。 */
  value?: string[]
  defaultValue?: string[]
  open?: boolean
  defaultOpen?: boolean
  min?: string
  max?: string
  locale?: string
  hourCycle?: TimeHourCycle
  granularity?: TimeGranularity
  /** 按单位的步进：`{ hour?, minute?, second? }`，各单位缺省 1。 */
  timeStep?: TimeStep
  /** 快捷选项；提供后浮层中多出一列，时刻要在调用方计算后再传入。 */
  presets?: TimeRangePickerPreset[]
  disabled?: boolean
  /** 两组段位与时列各自的读屏名字。 */
  translations?: TimeRangePickerProps['translations']
  /** 逐格可选性：时列按 24 小时制给值，第三个参数带这一端已选的时分与端号。 */
  isTimeUnavailable?: TimeUnavailablePredicate
  readOnly?: boolean
  /** 清空能力，缺省开启；写 false 时不铺清空按钮，api.clear() 也不生效。 */
  clearable?: boolean
  invalid?: boolean
  required?: boolean
  name?: string
  /** 终点隐藏输入的表单名；未提供时终点不参与提交。 */
  endName?: string
  /** 起点那组段位的整条占位：一段都没填、焦点也不在段上时显示这句文字，焦点进到段上即换回段位。 */
  startPlaceholder?: string
  /** 终点那组段位的整条占位，规则同 startPlaceholder。 */
  endPlaceholder?: string
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  placement?: Placement
  offset?: number
  /** 第一次展开时才挂载 content 里的面板（快捷选项、起止两套时间列与底栏），默认 false。 */
  lazyMount?: boolean
  /** 收起动画播完后卸载 content 里的面板，默认 false；下次展开重新挂载。 */
  unmountOnExit?: boolean
  /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
  dir?: Direction
  onValueChange?: TimeRangePickerProps['onValueChange']
  /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
  onClear?: () => void
  onOpenChange?: TimeRangePickerProps['onOpenChange']
  /** 标题。不给 children 时铺 label 部件。 */
  label?: ReactNode
  /** 不给时照标准结构铺整套部件。 */
  children?: SlotChildren<TimeRangePickerRootSlotProps>
}

/** 根部件：用 props 建出机器与上下文并铺出根节点；没写 children 时按标准结构铺整套，写了就把状态与动作交给作者自己排。 */
export function XhTimeRangePickerRoot({
  ariaLabel,
  label,
  value,
  defaultValue,
  open,
  defaultOpen,
  min,
  max,
  locale,
  hourCycle,
  granularity,
  timeStep,
  presets,
  disabled,
  translations,
  isTimeUnavailable,
  readOnly,
  clearable,
  invalid,
  required,
  name,
  endName,
  startPlaceholder,
  endPlaceholder,
  variant,
  tone,
  size,
  placement,
  offset,
  lazyMount,
  unmountOnExit,
  dir,
  onValueChange,
  onClear,
  onOpenChange,
  children,
  ...rest
}: XhTimeRangePickerRootProps): ReactNode {
  const ctx = useTimeRangePicker(withXhConfig('time-range-picker', useFormControlProps({
    ariaLabel,
    value,
    defaultValue,
    open,
    defaultOpen,
    min,
    max,
    locale,
    hourCycle,
    granularity,
    timeStep,
    presets,
    disabled,
    translations,
    isTimeUnavailable,
    readOnly,
    clearable,
    invalid,
    required,
    name,
    endName,
    startPlaceholder,
    endPlaceholder,
    variant,
    tone,
    size,
    placement,
    offset,
    lazyMount,
    unmountOnExit,
    dir,
    onValueChange,
    onClear,
    onOpenChange,
  })) as TimeRangePickerProps)
  const api = ctx.api
  return (
    <TimeRangePickerProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {children == null
          ? renderDefaultStructure(api, label)
          : renderSlot(children, {
              open: api.open,
              value: api.value,
              start: api.start,
              end: api.end,
              empty: api.empty,
              outOfRange: api.outOfRange,
              reversed: api.reversed,
              segments: api.segments,
              columnGroups: api.columnGroups,
              canClear: api.canClear,
              setOpen: api.setOpen,
              setValue: api.setValue,
              clear: api.clear,
            })}
      </div>
    </TimeRangePickerProvider>
  )
}

XhTimeRangePickerRoot.xhEvents = ['clear', 'value-change', 'open-change'] as const

export interface XhTimeRangePickerLabelProps extends ComponentPropsWithRef<'label'> {}
/** 仍使用原生 label 保持表单语义，点击标题聚焦第一段由连接层的 click 接管。 */
export function XhTimeRangePickerLabel({ children, ...rest }: XhTimeRangePickerLabelProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return <label {...mergeReactProps(ctx.api.getLabelProps(), rest)}>{children}</label>
}

export interface XhTimeRangePickerControlProps extends ComponentPropsWithRef<'div'> {}
/** 输入行：整行是浮层的定位锚点，节点引用交给上下文。 */
export function XhTimeRangePickerControl({ children, ...rest }: XhTimeRangePickerControlProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getControlProps(),
        rest,
        { ref: (el: HTMLDivElement | null) => { ctx.controlRef.current = el } },
      )}
    >
      {children}
    </div>
  )
}

export interface XhTimeRangePickerSegmentGroupProps extends ComponentPropsWithRef<'div'> {
  /** 端号：0 起点、1 终点，兼收字符串。 */
  index?: number | string
}
/** 一端的段位容器，组内的段位据此认领起止。 */
export function XhTimeRangePickerSegmentGroup({ index = 0, children, ...rest }: XhTimeRangePickerSegmentGroupProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const end: TimeRangePickerEndIndex = resolveTimeRangePickerEndIndex(index)
  return (
    <TimeRangePickerEndProvider value={end}>
      <div {...mergeReactProps(ctx.api.getSegmentGroupProps({ index: end }), rest)}>
        {children}
      </div>
    </TimeRangePickerEndProvider>
  )
}

export interface XhTimeRangePickerSegmentProps extends ComponentPropsWithRef<'span'> {
  /** 段的身份由作者声明；属于哪一端跟随所在的段位容器。 */
  segment: TimeSegmentType
}
/** 有内容时使用内容，否则显示该段的文字，空段为占位串。 */
export function XhTimeRangePickerSegment({ segment, children, ...rest }: XhTimeRangePickerSegmentProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const index = useTimeRangePickerEndContext()
  const api = ctx.api
  // 段位的聚焦上报不冒泡，改装成原生监听器
  const bind = useNativeEvents(api.getSegmentProps({ index, segment }), ['onFocus'])
  return (
    <span {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
      {children ?? api.getSegmentText({ index, segment })}
    </span>
  )
}

export interface XhTimeRangePickerRangeSeparatorProps extends ComponentPropsWithRef<'span'> {}
/** 起止两组段位之间的分隔符，没写内容时显示「-」。 */
export function XhTimeRangePickerRangeSeparator({ children, ...rest }: XhTimeRangePickerRangeSeparatorProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  return (
    <span {...mergeReactProps(ctx.api.getRangeSeparatorProps(), rest)}>
      {children ?? '-'}
    </span>
  )
}

export interface XhTimeRangePickerTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 展开钮：并入字段的描述与标签线，节点引用交给上下文，浮层收起时焦点归还给它。 */
export function XhTimeRangePickerTrigger({ children, ...rest }: XhTimeRangePickerTriggerProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  // 放进字段时字段的说明与错误文案接到触发钮上；按钮不收 aria-required / aria-readonly，只取描述链，
  // 只读、必填与校验状态由各段自己按字段状态投影
  const fieldWiring = useFieldGroupWiring()
  // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
  const fieldLabel = useFieldLabelWiring()
  return (
    <button
      {...mergeReactProps(
        fieldLabel({ ...fieldWiring, ...ctx.api.getTriggerProps() }),
        rest,
        // 归还焦点要落到它身上：锚点取的是整个输入行，那一层不可聚焦
        { ref: (el: HTMLButtonElement | null) => { ctx.triggerRef.current = el } },
      )}
    >
      {children}
    </button>
  )
}

export interface XhTimeRangePickerClearTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 清空按钮：属性与点击行为都来自 connect。 */
export function XhTimeRangePickerClearTrigger({ children, ...rest }: XhTimeRangePickerClearTriggerProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  return <button {...mergeReactProps(ctx.api.getClearTriggerProps(), rest)}>{children}</button>
}

export interface XhTimeRangePickerPositionerProps extends ComponentPropsWithRef<'div'> {
  /** 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 */
  container?: () => Element | null
}
/** 迁移到浮层落点：留在原地时，宿主祖先只要建立了层叠上下文就能遮住浮层。 */
export function XhTimeRangePickerPositioner({ children, container, ...rest }: XhTimeRangePickerPositionerProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  // 浮层面板的自绘条：两组时列并排放不下时面板整体横滚，横条与 content 同级挂在已经 fixed 的 positioner 上，
  // 条子走浮层 4px 档；各列自己竖滚的条子贴在列上、挂在 content 里
  const bars = useOverlayScrollbars({
    present: () => ctx.rendered,
    scrollable: () => ctx.contentRef.current,
    axes: ['horizontal'],
    props: () => ({ dir: (ctx.api.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
  })
  return (
    <XhPortal container={container ?? ctx.portalContainer} source={ctx.controlRef} present={ctx.rendered}>
      <div
        {...mergeReactProps(
          ctx.api.getPositionerProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.positionerRef.current = el } },
        )}
      >
        {children}
        {bars.render()}
      </div>
    </XhPortal>
  )
}

export interface XhTimeRangePickerContentProps extends ComponentPropsWithRef<'div'> {}
/** 浮层内容：节点常驻，收起跟着退场闸门走；里面的面板按 lazyMount / unmountOnExit 的判定挂或不挂。 */
export function XhTimeRangePickerContent({ children, ...rest }: XhTimeRangePickerContentProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getContentProps(),
        rest,
        {
          // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
          // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
          hidden: !ctx.rendered || undefined,
          style: ctx.rendered ? undefined : { display: 'none' },
          ref: (el: HTMLDivElement | null) => { ctx.contentRef.current = el },
        },
      )}
    >
      {/* content 节点常驻；里面的面板挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处 */}
      {ctx.api.isContentMounted(ctx.rendered) ? children : null}
    </div>
  )
}

export interface XhTimeRangePickerPresetGroupProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 自行铺设条目；未写时按 presets 数据自动铺设，两者产出的 DOM 一致。 */
  children?: SlotChildren<TimeRangePickerPresetsSlotProps>
}
/** 快捷选项列：没写 children 时按 presets 数据铺条目；列定高竖滚，自绘滚动条贴在列旁。 */
export function XhTimeRangePickerPresetGroup({ children, ...rest }: XhTimeRangePickerPresetGroupProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const api = ctx.api
  const presetGroupRef = useRef<HTMLDivElement | null>(null)
  // 快捷选项列定高自己竖滚：条子贴在它的盒子上、紧跟在它后面（浮层 4px 档）
  const bars = useOverlayScrollbars({
    present: () => ctx.rendered,
    scrollable: () => presetGroupRef.current,
    anchor: 'layer',
    props: () => ({ dir: (api.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
  })
  useEffect(() => bars.measure())
  // 作者写了条目就用作者的，没写（或只剩空白）时按 presets 数据铺
  const authored = children == null ? null : renderSlot(children, { presets: api.presets })
  return (
    <>
      <div {...mergeReactProps(api.getPresetGroupProps(), rest, { ref: presetGroupRef })}>
        {slotPaints(authored)
          ? authored
          : api.presets.map(preset => (
              <div key={preset.value} {...api.getPresetProps({ value: preset.value })}>
                {preset.label}
              </div>
            ))}
      </div>
      {bars.render()}
    </>
  )
}

export interface XhTimeRangePickerPresetProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  /** 该条目的身份，与 presets 数据中的 value 逐字对应。 */
  value: string
}
/** 有内容时使用内容，否则使用数据中的 label。 */
export function XhTimeRangePickerPreset({ value, children, ...rest }: XhTimeRangePickerPresetProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const api = ctx.api
  return (
    <div {...mergeReactProps(api.getPresetProps({ value }), rest)}>
      {slotPaints(children) ? children : api.presets.find(p => p.value === value)?.label}
    </div>
  )
}

export interface XhTimeRangePickerColumnGroupProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 端号：0 起点、1 终点，兼收字符串。 */
  index?: number | string
  children?: SlotChildren<TimeRangePickerColumnGroupSlotProps>
}
/** 一端的时列外壳，组内的小标题、列与选项据此认领起止。 */
export function XhTimeRangePickerColumnGroup({ index = 0, children, ...rest }: XhTimeRangePickerColumnGroupProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const api = ctx.api
  const end: TimeRangePickerEndIndex = resolveTimeRangePickerEndIndex(index)
  return (
    <TimeRangePickerEndProvider value={end}>
      <div {...mergeReactProps(api.getColumnGroupProps({ index: end }), rest)}>
        {children == null ? null : renderSlot(children, { columns: api.columnGroups[end].columns })}
      </div>
    </TimeRangePickerEndProvider>
  )
}

export interface XhTimeRangePickerColumnGroupLabelProps extends ComponentPropsWithRef<'div'> {}
/** 列组顶上的小标题，端号取所在列组。 */
export function XhTimeRangePickerColumnGroupLabel({ children, ...rest }: XhTimeRangePickerColumnGroupLabelProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const index = useTimeRangePickerEndContext()
  return <div {...mergeReactProps(ctx.api.getColumnGroupLabelProps({ index }), rest)}>{children}</div>
}

export interface XhTimeRangePickerColumnProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  unit: TimePickerColumnUnit
  children?: SlotChildren<TimeRangePickerColumnSlotProps>
}
/** 一列时间选项：按所在端号与 unit 定位这一列，并把 unit 下传给列内选项；定高竖滚，自绘滚动条贴在列旁。 */
export function XhTimeRangePickerColumn({ unit, children, ...rest }: XhTimeRangePickerColumnProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const index = useTimeRangePickerEndContext()
  const api = ctx.api
  const columnRef = useRef<HTMLDivElement | null>(null)
  // 定高的时间列自己竖滚：条子贴在本列的盒子上、紧跟在它后面（浮层 4px 档）
  const bars = useOverlayScrollbars({
    present: () => ctx.rendered,
    scrollable: () => columnRef.current,
    anchor: 'layer',
    props: () => ({ dir: (api.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
  })
  useEffect(() => bars.measure())
  return (
    // 下传单位，供列内选项取到自己归哪一列
    <TimeRangePickerColumnProvider value={unit}>
      <div {...mergeReactProps(api.getColumnProps({ index, unit }), rest, { ref: columnRef })}>
        {children == null
          ? null
          : renderSlot(children, { options: api.columnGroups[index].columns.find(c => c.unit === unit)?.options ?? [] })}
      </div>
      {bars.render()}
    </TimeRangePickerColumnProvider>
  )
}

export interface XhTimeRangePickerItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  /** 两位补零的显示串（'09' / '30'）；上下午列写 '00' / '01'。 */
  value: string
}
/** 有内容时使用内容，否则显示该格应显示的文字（上下午列按 locale 译为「上午 / 下午」）。 */
export function XhTimeRangePickerItem({ value, children, ...rest }: XhTimeRangePickerItemProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const index = useTimeRangePickerEndContext()
  const unit = useTimeRangePickerColumnContext()
  const api = ctx.api
  // 选项的聚焦上报不冒泡，改装成原生监听器
  const bind = useNativeEvents(api.getItemProps({ index, unit, value }), ['onFocus'])
  return (
    <div {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
      {children ?? api.getItemText({ unit, value })}
    </div>
  )
}

export interface XhTimeRangePickerHiddenInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {
  /** 写在段位容器外面时用它指明属于哪一端；写在容器内时不必提供，跟随容器。 */
  index?: number | string
}
/** 影子输入：提交某一端的值；index 缺省时跟随所在容器的端号，写在容器外面时用 index 指明。 */
export function XhTimeRangePickerHiddenInput({ index, ...rest }: XhTimeRangePickerHiddenInputProps): ReactNode {
  const ctx = useTimeRangePickerContext()
  const group = useTimeRangePickerEndContext()
  const at: TimeRangePickerEndIndex = index === undefined ? group : resolveTimeRangePickerEndIndex(index)
  return (
    <input
      {...mergeReactProps(
        ctx.api.getHiddenInputProps({ index: at }),
        // 值攥在机器里，这份影子输入没有自己的变更出口。React 要求带 value 的输入
        // 交出一个出口，否则在开发构建里逐帧告警；节点是 hidden，这个出口不会被调用
        { onChange: noop },
        rest,
      )}
    />
  )
}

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
 * 不给 children 时照 timeRangePickerStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 文字以外的标题内容交给 label 部件。
 */
function renderDefaultStructure(api: TimeRangePickerApi, label: ReactNode): ReactNode[] {
  const slotted = label != null && typeof label !== 'string'
  const nodes = timeRangePickerStructure(api, { label: typeof label === 'string' ? label : undefined, slotted: name => name === 'label' && slotted })
  return renderStructure(nodes, TIME_RANGE_PICKER_PARTS, node => (node.slot ? label : undefined))
}
