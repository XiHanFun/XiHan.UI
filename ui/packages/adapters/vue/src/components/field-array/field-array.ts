/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FieldArrayApi, FieldArrayCellSlotData, FieldArrayColumn, FieldArrayItem, FieldArrayItemProps, FieldArrayLayout, FieldArraySchema, FieldArrayTranslations, FormPath } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { fieldArrayStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { renderStructure } from '../../runtime/structure'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useOptionalFormContext } from '../form/context'
import { useFormControlProps } from '../form/use-form-control'
import { provideFieldArray, provideFieldArrayItem, useFieldArrayContext, useFieldArrayItemContext } from './context'
import { useFieldArray } from './use-field-array'

type FieldArrayProps = FieldArraySchema['props']

/** 默认插槽的载荷：逐行投影与整份值、行数与上下限状态，以及整份替换、增删、移动的动作。 */
export type FieldArrayRootSlotProps = Pick<
  FieldArrayApi,
  | 'items'
  | 'value'
  | 'count'
  | 'empty'
  | 'atMin'
  | 'atMax'
  | 'canAdd'
  | 'setValue'
  | 'add'
  | 'insert'
  | 'remove'
  | 'move'
  | 'moveUp'
  | 'moveDown'
>

/** item-content 插槽的载荷：这一行。 */
export interface FieldArrayItemContentSlotProps {
  item: FieldArrayItem
}

/** item-cell 插槽的载荷：所在的行与列。 */
export type FieldArrayItemCellSlotProps = FieldArrayCellSlotData

export const XhFieldArrayRoot = defineComponent({
  name: 'XhFieldArrayRoot',
  // 有 connect 与机器兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    // 缺席值 undefined 表示非受控
    value: { type: Array as PropType<unknown[]> },
    defaultValue: { type: Array as PropType<unknown[]> },
    minItems: { type: Number },
    maxItems: { type: Number },
    createItem: { type: Function as PropType<() => unknown> },
    reorderable: Boolean,
    /** 表格排布下行尾把手钉在末端侧，缺省 true；关掉时把手随行一起横向滚动。 */
    stickyActions: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    /** 排布：list（缺省）一行一条纵向堆叠；table 是 role=table 的表格，表头与各行共用一套列宽。 */
    layout: { type: String as PropType<FieldArrayLayout> },
    /** 表格排布的各列，只在 table 排布下生效；顺序即列序。 */
    columns: { type: Array as PropType<FieldArrayColumn[]> },
    name: { type: [String, Array] as PropType<FormPath> },
    translations: { type: Object as PropType<Partial<FieldArrayTranslations>> },
  },
  // value-change 携带 { value }，update:value 携带裸数组
  emits: {
    'value-change': (_details: PayloadOf<FieldArrayProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<FieldArrayProps, 'onValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    'default'?: (props: FieldArrayRootSlotProps) => VNode[]
    /** 不写默认插槽时每一行的作者内容（列表排布），载荷是这一行。 */
    'item-content'?: (props: FieldArrayItemContentSlotProps) => VNode[]
    /** 不写默认插槽时每一格的作者内容（表格排布），载荷是所在的行与列。 */
    'item-cell'?: (props: FieldArrayItemCellSlotProps) => VNode[]
  }>,
  // 依次：取表单上下文，把值变化同时转成 value-change 与 update:value，接上字段集禁用，建上下文并提供给子部件，最后渲染
  setup(props, { slots, emit }) {
    const form = useOptionalFormContext()
    const onValueChange: FieldArrayProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    useFieldsetDisabled()
    const ctx = useFieldArray(withXhConfig('field-array', useFormControlProps(props)) as FieldArrayProps, { onValueChange }, form?.service)
    provideFieldArray(ctx)
    // 写了默认插槽时 items 里每一项都带 key，作者铺行时直接 :key="row.key"；没写时照 fieldArrayStructure 铺整套结构
    return () => h('div', { ...(ctx.api.value.getRootProps()), ref: ctx.rootRef }, !slots.default
      ? renderDefaultStructure(ctx.api.value, { 'item-content': slots['item-content'], 'item-cell': slots['item-cell'] })
      : slots.default({
          items: ctx.api.value.items,
          value: ctx.api.value.value,
          count: ctx.api.value.count,
          empty: ctx.api.value.empty,
          atMin: ctx.api.value.atMin,
          atMax: ctx.api.value.atMax,
          canAdd: ctx.api.value.canAdd,
          setValue: ctx.api.value.setValue,
          add: ctx.api.value.add,
          insert: ctx.api.value.insert,
          remove: ctx.api.value.remove,
          move: ctx.api.value.move,
          moveUp: ctx.api.value.moveUp,
          moveDown: ctx.api.value.moveDown,
        }))
  },
})

export const XhFieldArrayTable = defineComponent({
  name: 'XhFieldArrayTable',
  // 取字段接线；表格排布下把字段的名字与描述链并入表格本体，列表排布下不接线
  setup(_, { slots }) {
    // 表格排布下放进字段时，字段的标签并进表格的名字链、说明与错误文案进描述链；列表排布下表格不带角色，不接线
    const fieldWiring = useFieldGroupWiring()
    const fieldLabel = useFieldLabelWiring()
    const ctx = useFieldArrayContext()
    return () => {
      const props = ctx.api.value.getTableProps()
      return h('div', ctx.api.value.layout === 'table' ? fieldLabel.value({ ...fieldWiring.value, ...props }) : props, slots.default?.())
    }
  },
})

export const XhFieldArrayHeader = defineComponent({
  name: 'XhFieldArrayHeader',
  // 渲染表格表头行
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    return () => h('div', ctx.api.value.getHeaderProps(), slots.default?.())
  },
})

export const XhFieldArrayColumnHeader = defineComponent({
  name: 'XhFieldArrayColumnHeader',
  props: {
    /** 列 id，与 columns 里的 id 对应。 */
    value: { type: String, required: true },
  },
  // 渲染某一列的列头；没写内容时显示该列配置里的 label
  setup(props, { slots }) {
    const ctx = useFieldArrayContext()
    // 没写内容时显示这一列的 label
    return () => h('div', ctx.api.value.getColumnHeaderProps({ value: props.value }), slots.default?.()
      ?? ctx.api.value.columns.find(column => column.id === props.value)?.label)
  },
})

export const XhFieldArrayItemCell = defineComponent({
  name: 'XhFieldArrayItemCell',
  props: {
    /** 列 id，与 columns 里的 id 对应。 */
    value: { type: String, required: true },
  },
  // 渲染这一行里某一列的单元格
  setup(props, { slots }) {
    const ctx = useFieldArrayContext()
    const { item } = useFieldArrayItemContext()
    return () => h('div', ctx.api.value.getItemCellProps({ index: item.value.index, value: props.value }), slots.default?.())
  },
})

export const XhFieldArrayItem = defineComponent({
  name: 'XhFieldArrayItem',
  props: {
    // 下标由作者声明，兼收字符串以支持模板里写 index="0"
    index: { type: [Number, String] as PropType<number | string>, required: true },
  },
  // 按声明的下标（取整）确定本行，提供给行内部件
  setup(props, { slots }) {
    const ctx = useFieldArrayContext()
    const item = computed<FieldArrayItemProps>(() => ({ index: Math.trunc(Number(props.index)) }))
    provideFieldArrayItem({ item })
    return () => h('div', ctx.api.value.getItemProps(item.value), slots.default?.())
  },
})

/** 行前的行号或名目；纯标注，不与行内的控件建立 for 关联。 */
export const XhFieldArrayItemLabel = defineComponent({
  name: 'XhFieldArrayItemLabel',
  // 渲染行前的行号或名目
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    const { item } = useFieldArrayItemContext()
    return () => h('span', ctx.api.value.getItemLabelProps(item.value), slots.default?.())
  },
})

export const XhFieldArrayItemContent = defineComponent({
  name: 'XhFieldArrayItemContent',
  // 渲染行内的作者内容区
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    const { item } = useFieldArrayItemContext()
    return () => h('div', ctx.api.value.getItemContentProps(item.value), slots.default?.())
  },
})

export const XhFieldArrayItemAction = defineComponent({
  name: 'XhFieldArrayItemAction',
  // 渲染行尾的把手区
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    const { item } = useFieldArrayItemContext()
    return () => h('div', ctx.api.value.getItemActionProps(item.value), slots.default?.())
  },
})

export const XhFieldArrayAddTrigger = defineComponent({
  name: 'XhFieldArrayAddTrigger',
  // 渲染新增一行的按钮
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    return () => h('button', ctx.api.value.getAddTriggerProps(), slots.default?.())
  },
})

export const XhFieldArrayItemDeleteTrigger = defineComponent({
  name: 'XhFieldArrayItemDeleteTrigger',
  // 渲染删除这一行的按钮
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    const { item } = useFieldArrayItemContext()
    return () => h('button', ctx.api.value.getItemDeleteTriggerProps(item.value), slots.default?.())
  },
})

/** 拖动把手：按住拖这一行换位，只接指针、不占 Tab 位（键盘用上移、下移）。不换序时收起。 */
export const XhFieldArrayItemDragTrigger = defineComponent({
  name: 'XhFieldArrayItemDragTrigger',
  // 渲染拖动这一行换位的把手
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    const { item } = useFieldArrayItemContext()
    return () => h('button', ctx.api.value.getItemDragTriggerProps(item.value), slots.default?.())
  },
})

export const XhFieldArrayMoveUpTrigger = defineComponent({
  name: 'XhFieldArrayMoveUpTrigger',
  // 渲染把这一行上移的按钮
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    const { item } = useFieldArrayItemContext()
    return () => h('button', ctx.api.value.getMoveUpTriggerProps(item.value), slots.default?.())
  },
})

export const XhFieldArrayMoveDownTrigger = defineComponent({
  name: 'XhFieldArrayMoveDownTrigger',
  // 渲染把这一行下移的按钮
  setup(_, { slots }) {
    const ctx = useFieldArrayContext()
    const { item } = useFieldArrayItemContext()
    return () => h('button', ctx.api.value.getMoveDownTriggerProps(item.value), slots.default?.())
  },
})

/** 结构里的部件 → 部件组件。 */
const FIELD_ARRAY_PARTS = {
  'table': XhFieldArrayTable,
  'header': XhFieldArrayHeader,
  'column-header': XhFieldArrayColumnHeader,
  'item': XhFieldArrayItem,
  'item-label': XhFieldArrayItemLabel,
  'item-content': XhFieldArrayItemContent,
  'item-cell': XhFieldArrayItemCell,
  'item-action': XhFieldArrayItemAction,
  'add-trigger': XhFieldArrayAddTrigger,
  'item-delete-trigger': XhFieldArrayItemDeleteTrigger,
  'item-drag-trigger': XhFieldArrayItemDragTrigger,
  'move-up-trigger': XhFieldArrayMoveUpTrigger,
  'move-down-trigger': XhFieldArrayMoveDownTrigger,
}

interface FieldArrayStructureSlots {
  'item-content'?: (props: FieldArrayItemContentSlotProps) => VNode[]
  'item-cell'?: (props: FieldArrayItemCellSlotProps) => VNode[]
}

/**
 * 未写默认插槽时照 fieldArrayStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 每一行（表格排布下每一格）的内容由 item-content / item-cell 插槽给出，没给时那一格空着。
 */
function renderDefaultStructure(api: FieldArrayApi, content: FieldArrayStructureSlots): VNode[] {
  return renderStructure(fieldArrayStructure(api), FIELD_ARRAY_PARTS, (node) => {
    // 列表排布的行内容出口：交出这一行的作者内容
    if (node.slot?.name === 'item-content')
      return content['item-content']?.({ item: node.data as FieldArrayItem })
    // 表格排布的单元格出口：交出这一行这一列的作者内容
    if (node.slot?.name === 'item-cell')
      return content['item-cell']?.(node.data as FieldArrayCellSlotData)
    return undefined
  })
}

// 各组件接受的 props，与 React 同名
export type XhFieldArrayAddTriggerProps = PropsOf<typeof XhFieldArrayAddTrigger>
export type XhFieldArrayColumnHeaderProps = PropsOf<typeof XhFieldArrayColumnHeader>
export type XhFieldArrayHeaderProps = PropsOf<typeof XhFieldArrayHeader>
export type XhFieldArrayItemProps = PropsOf<typeof XhFieldArrayItem>
export type XhFieldArrayItemActionProps = PropsOf<typeof XhFieldArrayItemAction>
export type XhFieldArrayItemCellProps = PropsOf<typeof XhFieldArrayItemCell>
export type XhFieldArrayItemContentProps = PropsOf<typeof XhFieldArrayItemContent>
export type XhFieldArrayItemDeleteTriggerProps = PropsOf<typeof XhFieldArrayItemDeleteTrigger>
export type XhFieldArrayItemDragTriggerProps = PropsOf<typeof XhFieldArrayItemDragTrigger>
export type XhFieldArrayItemLabelProps = PropsOf<typeof XhFieldArrayItemLabel>
export type XhFieldArrayMoveDownTriggerProps = PropsOf<typeof XhFieldArrayMoveDownTrigger>
export type XhFieldArrayMoveUpTriggerProps = PropsOf<typeof XhFieldArrayMoveUpTrigger>
export type XhFieldArrayRootProps = PropsOf<typeof XhFieldArrayRoot>
export type XhFieldArrayTableProps = PropsOf<typeof XhFieldArrayTable>
