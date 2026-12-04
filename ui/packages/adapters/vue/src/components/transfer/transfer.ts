/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Size, Tone } from '@xihan-ui/core'
import type {
  CollectionVirtualizer,
  TransferApi,
  TransferCheckState,
  TransferFilter,
  TransferGroupProps,
  TransferItem,
  TransferItemProps,
  TransferPanelProps,
  TransferSchema,
  TransferSide,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { transferStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onUpdated, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { renderStructure } from '../../runtime/structure'
import { useScrollbars } from '../../runtime/use-scrollbars'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import {
  provideTransfer,
  provideTransferGroup,
  provideTransferItem,
  provideTransferPanel,
  useTransferContext,
  useTransferGroupContext,
  useTransferItemContext,
  useTransferPanelContext,
} from './context'
import { useTransfer } from './use-transfer'

type TransferProps = TransferSchema['props']

/** 默认插槽的载荷：目标侧的值与两侧的勾选、两侧当前可见的条目，以及勾选、写值与移动的动作。 */
export interface TransferRootSlotProps {
  value: string[]
  selection: string[]
  sourceItems: readonly TransferItem[]
  targetItems: readonly TransferItem[]
  canMove: (to: TransferSide) => boolean
  checkState: (side: TransferSide) => TransferCheckState
  isChecked: (value: string) => boolean
  setValue: (next: string[]) => void
  setSelection: (next: string[]) => void
  toggle: (value: string) => void
  toggleAll: (side: TransferSide) => void
  move: (to: TransferSide) => void
}

/** 面板默认插槽的载荷：该侧的身份、当前可见的条目、该侧的全选三态与搜索词。 */
export interface TransferPanelSlotProps {
  side: TransferSide
  items: readonly TransferItem[]
  checkState: TransferCheckState
  query: string
  /** 这一侧分侧 + 搜索之后共有几条（不分页）。 */
  total: number
  /** 当前页码（从 1 起）；不分页时恒为 1。 */
  page: number
  /** 共有几页（至少 1 页）。 */
  pageCount: number
  /** 翻到这一侧的第 page 页。 */
  setPage: (page: number) => void
}

/** 源/目标两个面板部件共用的插槽集合。 */
interface TransferPanelSlots {
  default?: (props: TransferPanelSlotProps) => VNode[]
}

export const XhTransferRoot = defineComponent({
  name: 'XhTransferRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    collection: { type: Array as PropType<TransferItem[]> },
    virtualizers: { type: Object as PropType<Partial<Record<TransferSide, CollectionVirtualizer>>> },
    value: { type: Array as PropType<string[]> },
    defaultValue: { type: Array as PropType<string[]> },
    name: { type: String },
    form: { type: String },
    selection: { type: Array as PropType<string[]> },
    defaultSelection: { type: Array as PropType<string[]> },
    searchable: Boolean,
    filter: { type: Function as PropType<TransferFilter> },
    pageSize: { type: Number },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    loading: Boolean,
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    oneWay: Boolean,
    loop: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    translations: { type: Object as PropType<TransferProps['translations']> },
  },
  // *-change 携带 details 对象，update:* 携带裸集合以支持 v-model
  emits: {
    'value-change': (_details: PayloadOf<TransferProps, 'onValueChange'>) => true,
    'selection-change': (_details: PayloadOf<TransferProps, 'onSelectionChange'>) => true,
    'update:value': (_value: PayloadOf<TransferProps, 'onValueChange'>['value']) => true,
    'update:selection': (_value: PayloadOf<TransferProps, 'onSelectionChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TransferRootSlotProps) => VNode[]
  }>,
  setup(props, { slots, emit }) {
    const notifyValue: TransferProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifySelection: TransferProps['onSelectionChange'] = (details) => {
      emit('selection-change', details)
      emit('update:selection', details.value)
    }
    useFieldsetDisabled()
    const ctx = useTransfer(withXhConfig('transfer', useFormControlProps(props)) as TransferProps, {
      onValueChange: notifyValue,
      onSelectionChange: notifySelection,
    })
    provideTransfer(ctx)
    return () => h('div', ctx.api.value.getRootProps(), [slots.default
      ? slots.default({
          value: ctx.api.value.value,
          selection: ctx.api.value.selection,
          sourceItems: ctx.api.value.visibleItems('source'),
          targetItems: ctx.api.value.visibleItems('target'),
          canMove: ctx.api.value.canMove,
          checkState: ctx.api.value.checkState,
          isChecked: ctx.api.value.isChecked,
          setValue: ctx.api.value.setValue,
          setSelection: ctx.api.value.setSelection,
          toggle: ctx.api.value.toggle,
          toggleAll: ctx.api.value.toggleAll,
          move: ctx.api.value.move,
        })
      : renderDefaultStructure(ctx.api.value), ...ctx.api.value.value.map(value => h('input', {
      ...ctx.api.value.getHiddenInputProps({ value }),
      key: value,
    })), ...(ctx.api.value.value.length === 0 && ctx.api.value.required
      // 必填且没有值：补一份空值占位，原生 required 才拦得住空表单
      ? [h('input', { ...ctx.api.value.getHiddenInputProps(), key: 'required' })]
      : [])])
  },
})

/** 生成源/目标面板共用的 setup，两侧只在 side 上不同 */
function panelSetup(side: TransferSide): (props: unknown, ctx: { slots: TransferPanelSlots }) => () => VNode {
  return (_: unknown, { slots }: { slots: TransferPanelSlots }) => {
    const ctx = useTransferContext()
    const panel = computed<TransferPanelProps>(() => ({ side }))
    provideTransferPanel({ panel })
    return () => h('div', ctx.api.value.getPanelProps(panel.value), slots.default?.({
      side,
      // 这一侧当下看得见的条目（分侧 + 搜索之后），不是数据入口：入口叫 collection，是整份全集
      items: ctx.api.value.visibleItems(side),
      checkState: ctx.api.value.checkState(side),
      query: ctx.api.value.query(side),
      total: ctx.api.value.filteredItems(side).length,
      page: ctx.api.value.page(side),
      pageCount: ctx.api.value.pageCount(side),
      setPage: (page: number) => ctx.api.value.setPage(side, page),
    }))
  }
}

export const XhTransferSourcePanel = defineComponent({
  name: 'XhTransferSourcePanel',
  slots: Object as SlotsType<TransferPanelSlots>,
  setup: panelSetup('source'),
})

export const XhTransferTargetPanel = defineComponent({
  name: 'XhTransferTargetPanel',
  slots: Object as SlotsType<TransferPanelSlots>,
  setup: panelSetup('target'),
})

export const XhTransferPanelHeader = defineComponent({
  name: 'XhTransferPanelHeader',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    return () => h('div', ctx.api.value.getPanelHeaderProps(panel.value), slots.default?.())
  },
})

export const XhTransferPanelTitle = defineComponent({
  name: 'XhTransferPanelTitle',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    return () => h('span', ctx.api.value.getPanelTitleProps(panel.value), slots.default?.())
  },
})

export const XhTransferPanelCount = defineComponent({
  name: 'XhTransferPanelCount',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    // 只带 data-checked-count / data-count 属性，文案由作者或皮肤层提供
    return () => h('span', ctx.api.value.getPanelCountProps(panel.value), slots.default?.())
  },
})

export const XhTransferSearch = defineComponent({
  name: 'XhTransferSearch',
  setup() {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    return () => h('input', ctx.api.value.getSearchProps(panel.value))
  },
})

export const XhTransferList = defineComponent({
  name: 'XhTransferList',
  // 根是片段（列表节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列表节点上
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    // 放进字段时字段的标题并进两侧列表的名字（排在面板标题前），说明与错误文案进描述链
    const fieldWiring = useFieldGroupWiring()
    const fieldLabel = useFieldLabelWiring()
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    const listRef = ref<HTMLElement | null>(null)
    // 两侧定高小列表各走一路自绘条：虚拟化时滚动层改为 Virtualizer viewport，
    // 条子仍紧跟在列表后面、贴实际滚动层自己的盒子上，
    // 挂在 root 这个定位盒上（面板不定位，root 才是列表的定位祖先）；两条轴都摆——皮肤给的是两轴 overflow: auto。
    // 页内宿主走 6px 缺省档；横条的正负按排版方向算，把机器里那份 dir 交过去
    const bars = useScrollbars({
      scrollable: () => ctx.service.prop('virtualizers')?.[panel.value.side]?.getViewportElement() ?? listRef.value,
      axes: ['vertical', 'horizontal'],
      anchor: 'layer',
      props: () => ({ dir: ctx.service.prop('dir') }),
    })
    // 搬运、搜索筛选与空态显隐都会挪动列表在壳内的位置与尺寸：每次更新后重量一次偏移盒
    onUpdated(() => bars.measure())
    return () => [
      h('div', {
        ...mergeProps(fieldLabel.value({ ...fieldWiring.value, ...ctx.api.value.getListProps(panel.value) }), attrs),
        ref: (el: unknown) => { listRef.value = el as HTMLElement | null },
      }, slots.default?.()),
      ...bars.render(),
    ]
  },
})

export const XhTransferSelectAllTrigger = defineComponent({
  name: 'XhTransferSelectAllTrigger',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    // 用原生 button，激活与禁用交给平台
    return () => h('button', ctx.api.value.getSelectAllTriggerProps(panel.value), slots.default?.())
  },
})

export const XhTransferEmpty = defineComponent({
  name: 'XhTransferEmpty',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    // 空态占位：写在面板里、list 的兄弟；本侧没有可见条目时由连接层放它出面
    return () => h('div', ctx.api.value.getEmptyProps(panel.value), slots.default?.())
  },
})

export const XhTransferLoading = defineComponent({
  name: 'XhTransferLoading',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    // 在途占位：与空态占位同一个位置，取数期间顶上来
    return () => h('div', ctx.api.value.getLoadingProps(panel.value), slots.default?.())
  },
})

export const XhTransferGroup = defineComponent({
  name: 'XhTransferGroup',
  props: {
    value: { type: String, required: true },
  },
  setup(props, { slots }) {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    // 两侧各挂一份同名分组，身份连 side 一起算，两边的标题 id 才不撞
    const group = computed<TransferGroupProps>(() => ({ value: props.value, side: panel.value.side }))
    provideTransferGroup({ group })
    return () => h('div', ctx.api.value.getGroupProps(group.value), slots.default?.())
  },
})

export const XhTransferGroupLabel = defineComponent({
  name: 'XhTransferGroupLabel',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { group } = useTransferGroupContext()
    return () => h('span', ctx.api.value.getGroupLabelProps(group.value), slots.default?.())
  },
})

export const XhTransferGroupSelectAllTrigger = defineComponent({
  name: 'XhTransferGroupSelectAllTrigger',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { group } = useTransferGroupContext()
    // 用原生 button，激活与禁用交给平台；组名（XhTransferGroupLabel）写在它里面
    return () => h('button', ctx.api.value.getGroupSelectAllTriggerProps(group.value), slots.default?.())
  },
})

export const XhTransferItem = defineComponent({
  name: 'XhTransferItem',
  props: {
    value: { type: String, required: true },
  },
  setup(props, { slots }) {
    const ctx = useTransferContext()
    const { panel } = useTransferPanelContext()
    // 条目只报值与所属面板，禁用与标签回 collection 里查；同一 value 的两侧节点靠 side 分身份
    const item = computed<TransferItemProps>(() => ({ value: props.value, side: panel.value.side }))
    provideTransferItem({ item })
    // 本条目持有焦点时，value 变更重报焦点条目，卸载时上报列表失焦
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      if (next === prev)
        return
      const { service } = ctx
      if (service.getStatus() !== 'Started')
        return
      const side = panel.value.side
      if (service.prop('virtualizers')?.[side] && ctx.api.value.visibleItems(side).some(item => item.value === props.value))
        return
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.FOCUS', side: panel.value.side, value: next })
    })
    onBeforeUnmount(() => {
      const { service } = ctx
      // 整组一起卸载时根部件先停机，此刻送事件会在 dev 下抛
      if (service.getStatus() !== 'Started')
        return
      // 按「本节点当下正持有焦点」判定，不按 value 比对
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'LIST.BLUR', side: panel.value.side })
    })
    return () => h(
      'div',
      { ...ctx.api.value.getItemProps(item.value), ref: itemEl },
      slots.default?.(),
    )
  },
})

export const XhTransferItemText = defineComponent({
  name: 'XhTransferItemText',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { item } = useTransferItemContext()
    return () => h('span', ctx.api.value.getItemTextProps(item.value), slots.default?.())
  },
})

/** 条目的第 2 行副文本，跨文字槽、走 muted 档 */
export const XhTransferItemDescription = defineComponent({
  name: 'XhTransferItemDescription',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { item } = useTransferItemContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(item.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标） */
export const XhTransferItemSuffix = defineComponent({
  name: 'XhTransferItemSuffix',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { item } = useTransferItemContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(item.value), slots.default?.())
  },
})

export const XhTransferItemCheckbox = defineComponent({
  name: 'XhTransferItemCheckbox',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    const { item } = useTransferItemContext()
    return () => h('span', ctx.api.value.getItemCheckboxProps(item.value), slots.default?.())
  },
})

export const XhTransferToTargetTrigger = defineComponent({
  name: 'XhTransferToTargetTrigger',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    // 用原生 button，激活与禁用交给平台
    return () => h('button', ctx.api.value.getToTargetTriggerProps(), slots.default?.())
  },
})

export const XhTransferToSourceTrigger = defineComponent({
  name: 'XhTransferToSourceTrigger',
  setup(_, { slots }) {
    const ctx = useTransferContext()
    return () => h('button', ctx.api.value.getToSourceTriggerProps(), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const TRANSFER_PARTS = {
  'source-panel': XhTransferSourcePanel,
  'target-panel': XhTransferTargetPanel,
  'panel-header': XhTransferPanelHeader,
  'panel-title': XhTransferPanelTitle,
  'panel-count': XhTransferPanelCount,
  'select-all-trigger': XhTransferSelectAllTrigger,
  'search': XhTransferSearch,
  'list': XhTransferList,
  'item': XhTransferItem,
  'item-checkbox': XhTransferItemCheckbox,
  'item-text': XhTransferItemText,
  'item-description': XhTransferItemDescription,
  'empty': XhTransferEmpty,
  'loading': XhTransferLoading,
  'to-target-trigger': XhTransferToTargetTrigger,
  'to-source-trigger': XhTransferToSourceTrigger,
}

/**
 * 未写默认插槽时铺开的整套结构：照 headless 的 transferStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。表单影子仍由根按值装配在后面。
 */
function renderDefaultStructure(api: TransferApi): VNode[] {
  return renderStructure(transferStructure(api), TRANSFER_PARTS)
}

// 各组件接受的 props，与 React 同名
export type XhTransferEmptyProps = PropsOf<typeof XhTransferEmpty>
export type XhTransferGroupProps = PropsOf<typeof XhTransferGroup>
export type XhTransferGroupLabelProps = PropsOf<typeof XhTransferGroupLabel>
export type XhTransferGroupSelectAllTriggerProps = PropsOf<typeof XhTransferGroupSelectAllTrigger>
export type XhTransferItemProps = PropsOf<typeof XhTransferItem>
export type XhTransferItemCheckboxProps = PropsOf<typeof XhTransferItemCheckbox>
export type XhTransferItemDescriptionProps = PropsOf<typeof XhTransferItemDescription>
export type XhTransferItemSuffixProps = PropsOf<typeof XhTransferItemSuffix>
export type XhTransferItemTextProps = PropsOf<typeof XhTransferItemText>
export type XhTransferListProps = PropsOf<typeof XhTransferList>
export type XhTransferLoadingProps = PropsOf<typeof XhTransferLoading>
export type XhTransferPanelCountProps = PropsOf<typeof XhTransferPanelCount>
export type XhTransferPanelHeaderProps = PropsOf<typeof XhTransferPanelHeader>
export type XhTransferPanelTitleProps = PropsOf<typeof XhTransferPanelTitle>
export type XhTransferRootProps = PropsOf<typeof XhTransferRoot>
export type XhTransferSearchProps = PropsOf<typeof XhTransferSearch>
export type XhTransferSelectAllTriggerProps = PropsOf<typeof XhTransferSelectAllTrigger>
export type XhTransferSourcePanelProps = PropsOf<typeof XhTransferSourcePanel>
export type XhTransferTargetPanelProps = PropsOf<typeof XhTransferTargetPanel>
export type XhTransferToSourceTriggerProps = PropsOf<typeof XhTransferToSourceTrigger>
export type XhTransferToTargetTriggerProps = PropsOf<typeof XhTransferToTargetTrigger>
