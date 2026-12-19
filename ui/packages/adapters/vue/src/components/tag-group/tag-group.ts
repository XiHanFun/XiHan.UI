/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { TagGroupApi, TagGroupItemProps, TagGroupNode, TagGroupNodeMeta, TagGroupSchema, TagGroupSelectionMode, TagGroupStructureOptions, TagGroupTranslations, TagVariant } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { tagGroupStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, onBeforeUnmount, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderStructure } from '../../runtime/structure'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { provideTagGroup, provideTagGroupItem, useTagGroupContext, useTagGroupItemContext } from './context'
import { useTagGroup } from './use-tag-group'

type TagGroupProps = TagGroupSchema['props']

/** 默认插槽的载荷：选中集合、选择模式与焦点锚点，以及判定选中与整份赋值、单选、切换、移除的命令。 */
export type TagGroupRootSlotProps = Pick<
  TagGroupApi,
  'value' | 'selectionMode' | 'focusedValue' | 'isSelected' | 'setValue' | 'select' | 'toggle' | 'deleteItem'
>

export const XhTagGroupRoot = defineComponent({
  name: 'XhTagGroupRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    collection: { type: Array as PropType<TagGroupNode[]> },
    /** 标题文字。提供后不必再写 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    value: { type: [String, Array] as PropType<string | string[]> },
    defaultValue: { type: [String, Array] as PropType<string | string[]> },
    selectionMode: { type: String as PropType<TagGroupSelectionMode> },
    deletable: Boolean,
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    /** 校验失败：标签列表报告 aria-invalid，根与列表带 data-invalid。 */
    invalid: { type: Boolean, default: undefined },
    /** 必填：根与列表带 data-required；给了 name 时表单出口另带原生 required。 */
    required: { type: Boolean, default: undefined },
    /** 表单字段名；提供后标准结构铺表单出口，选中值按逗号拼成一串随表单提交。 */
    name: { type: String },
    loop: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    orientation: { type: String as PropType<Orientation> },
    typeahead: { type: Boolean, default: undefined },
    variant: { type: String as PropType<TagVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<TagGroupTranslations>> },
  },
  // value-change 携带 { value }，update:value 携带裸集合；回传值恒为数组，单选时长度 ≤ 1。
  // item-delete 只报「用户要摘这一枚」，条目的去留由宿主改自己的数据
  emits: {
    'value-change': (_details: PayloadOf<TagGroupProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<TagGroupProps, 'onValueChange'>['value']) => true,
    'item-delete': (_details: PayloadOf<TagGroupProps, 'onItemDelete'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TagGroupRootSlotProps) => VNode[]
    label?: () => VNode[]
    item?: (node: TagGroupNodeMeta) => VNode[]
  }>,
  // 把值变更与摘除通知转成事件，提供上下文；默认插槽有内容就照用，否则按数据铺标准结构
  setup(props, { slots, emit }) {
    const notify: TagGroupProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyDelete: TagGroupProps['onItemDelete'] = (details) => {
      emit('item-delete', details)
    }
    useFieldsetDisabled()
    const ctx = useTagGroup(withXhConfig('tag-group', useFormControlProps(props)) as TagGroupProps, notify, notifyDelete)
    provideTagGroup(ctx)
    return () => h('div', ctx.api.value.getRootProps(), [
      ...(slots.default
        ? slots.default({
          value: ctx.api.value.value,
          selectionMode: ctx.api.value.selectionMode,
          focusedValue: ctx.api.value.focusedValue,
          isSelected: ctx.api.value.isSelected,
          setValue: ctx.api.value.setValue,
          select: ctx.api.value.select,
          toggle: ctx.api.value.toggle,
          deleteItem: ctx.api.value.deleteItem,
        }) ?? []
        : renderDefaultStructure(ctx.api.value, { label: props.label, hiddenInput: props.name != null }, { label: slots.label, item: slots.item })),
    ])
  },
})

export const XhTagGroupLabel = defineComponent({
  name: 'XhTagGroupLabel',
  // 渲染标签组标题，渲出来就登记
  setup(_, { slots }) {
    const ctx = useTagGroupContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhTagGroupList = defineComponent({
  name: 'XhTagGroupList',
  // 渲染标签列表，接上字段给的名字与说明
  setup(_, { slots }) {
    const ctx = useTagGroupContext()
    // 放进表单字段时，字段的标题与说明接到标签列表上：读屏进列表时念字段名与说明
    const fieldWiring = useFieldGroupWiring()
    const fieldLabel = useFieldLabelWiring()
    return () => h('div', fieldLabel.value({ ...fieldWiring.value, ...ctx.api.value.getListProps() }), slots.default?.())
  },
})

/** 一个标签：渲染为 tag 的 root（data-scope="tag"），组把行角色、Tab 停靠点、选中与锚点叠加在它上面。 */
export const XhTagGroupItem = defineComponent({
  name: 'XhTagGroupItem',
  props: {
    value: { type: String, required: true },
    // 缺省交给 connect 回 collection 里查，写死 false 会盖掉数据里的声明
    disabled: { type: Boolean, default: undefined },
    deletable: { type: Boolean, default: undefined },
  },
  // 渲染一枚标签：把条目声明交给 connect，本节点持有焦点时 value 变更重报焦点，卸载时上报整组失焦
  setup(props, { slots }) {
    const ctx = useTagGroupContext()
    const item = computed<TagGroupItemProps>(() => ({
      value: props.value,
      disabled: props.disabled,
      deletable: props.deletable,
    }))
    provideTagGroupItem({ item })
    // 本条目持有焦点时，value 变更重报焦点条目，卸载时上报整组失焦
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      // value 没变：不用重报
      if (next === prev)
        return
      const { service } = ctx
      // 机器还没启动或已停机：不发事件
      if (service.getStatus() !== 'Started')
        return
      // 只有本标签正持有焦点才重报，免得把焦点条目错记成别的
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.FOCUS', value: next })
    })
    onBeforeUnmount(() => {
      const { service } = ctx
      // 机器还没启动或已停机：不发事件
      if (service.getStatus() !== 'Started')
        return
      // 按「本节点当下正持有焦点」判定，不按 value 比对
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'LIST.BLUR' })
    })
    return () => h(
      'span',
      { ...ctx.api.value.getItemProps(item.value), ref: itemEl },
      slots.default?.(),
    )
  },
})

export const XhTagGroupCell = defineComponent({
  name: 'XhTagGroupCell',
  // 渲染标签里的那一格
  setup(_, { slots }) {
    const ctx = useTagGroupContext()
    const { item } = useTagGroupItemContext()
    return () => h('span', ctx.api.value.getCellProps(item.value), slots.default?.())
  },
})

/** 选中标记：落在格子内、文字之后与摘除钮之前，选中时展示、未选中时收起；内容留空时由皮肤绘制对号。 */
export const XhTagGroupItemIndicator = defineComponent({
  name: 'XhTagGroupItemIndicator',
  // 渲染选中标记
  setup(_, { slots }) {
    const ctx = useTagGroupContext()
    const { item } = useTagGroupItemContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(item.value), slots.default?.())
  },
})

/** 标签文字：渲染为 tag 的 label。 */
export const XhTagGroupItemText = defineComponent({
  name: 'XhTagGroupItemText',
  // 渲染标签文字
  setup(_, { slots }) {
    const ctx = useTagGroupContext()
    const { item } = useTagGroupItemContext()
    return () => h('span', ctx.api.value.getItemTextProps(item.value), slots.default?.())
  },
})

/** 移除按钮：渲染为所在标签那份 tag 的 close-trigger，不占 Tab 位；整组未开放移除时收起。 */
export const XhTagGroupItemDeleteTrigger = defineComponent({
  name: 'XhTagGroupItemDeleteTrigger',
  // 渲染摘除钮
  setup(_, { slots }) {
    const ctx = useTagGroupContext()
    const { item } = useTagGroupItemContext()
    return () => h('button', ctx.api.value.getItemDeleteTriggerProps(item.value), slots.default?.())
  },
})

/** 表单出口：整组只有一份，提供 name 后才参与提交。 */
export const XhTagGroupHiddenInput = defineComponent({
  name: 'XhTagGroupHiddenInput',
  // 渲染表单出口
  setup() {
    const ctx = useTagGroupContext()
    return () => h('input', ctx.api.value.getHiddenInputProps())
  },
})

/** 标准结构里各部件对应的组件；标签、标签文字与摘除钮委派给 tag，按「tag/部件名」找。 */
const TAG_GROUP_PARTS = {
  'label': XhTagGroupLabel,
  'list': XhTagGroupList,
  'tag/item': XhTagGroupItem,
  'cell': XhTagGroupCell,
  'tag/item-text': XhTagGroupItemText,
  'item-indicator': XhTagGroupItemIndicator,
  'tag/item-delete-trigger': XhTagGroupItemDeleteTrigger,
  'hidden-input': XhTagGroupHiddenInput,
}

interface TagGroupStructureSlots {
  label?: () => VNode[]
  item?: (node: TagGroupNodeMeta) => VNode[]
}

/**
 * 未写默认插槽时铺开的整套结构，作者只提供数据：照 headless 的 tagGroupStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。标题与标签文字由对应插槽接管。
 */
function renderDefaultStructure(api: TagGroupApi, options: Pick<TagGroupStructureOptions, 'label' | 'hiddenInput'>, authored: TagGroupStructureSlots): VNode[] {
  const nodes = tagGroupStructure(api, { ...options, slotted: name => authored[name as keyof TagGroupStructureSlots] != null })
  return renderStructure(nodes, TAG_GROUP_PARTS, (node) => {
    const meta = node.data as TagGroupNodeMeta
    // 按槽位名取作者提供的内容：标题取 label 插槽，标签取 item 插槽（没给就用条目文字），其余不接管
    switch (node.slot?.name) {
      case 'label':
        return authored.label?.()
      case 'item':
        return authored.item?.(meta) ?? meta.label
      default:
        return undefined
    }
  })
}

// 各组件接受的 props，与 React 同名
export type XhTagGroupCellProps = PropsOf<typeof XhTagGroupCell>
export type XhTagGroupHiddenInputProps = PropsOf<typeof XhTagGroupHiddenInput>
export type XhTagGroupItemProps = PropsOf<typeof XhTagGroupItem>
export type XhTagGroupItemDeleteTriggerProps = PropsOf<typeof XhTagGroupItemDeleteTrigger>
export type XhTagGroupItemIndicatorProps = PropsOf<typeof XhTagGroupItemIndicator>
export type XhTagGroupItemTextProps = PropsOf<typeof XhTagGroupItemText>
export type XhTagGroupLabelProps = PropsOf<typeof XhTagGroupLabel>
export type XhTagGroupListProps = PropsOf<typeof XhTagGroupList>
export type XhTagGroupRootProps = PropsOf<typeof XhTagGroupRoot>
