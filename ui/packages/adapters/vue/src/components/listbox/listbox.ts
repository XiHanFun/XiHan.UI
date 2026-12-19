/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, PropTypes, Size, Tone } from '@xihan-ui/core'
import type { CollectionVirtualizer, ListboxApi, ListboxGroupProps, ListboxItemProps, ListboxNode, ListboxNodeMeta, ListboxSchema, ListboxSelectionMode, ListboxTranslations, ListboxValueChangeDetails, SelectionValueKey } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { BivariantCallback } from '../../runtime/bivariant'
import type { PropsOf } from '../../runtime/props-of'
import { listboxStructure, valueKeyOf } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onUpdated, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderStructure } from '../../runtime/structure'
import { useScrollbars } from '../../runtime/use-scrollbars'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import {
  provideListbox,
  provideListboxItem,
  provideListboxItemGroup,
  useListboxContext,
  useListboxGroupContext,
  useListboxItemContext,
} from './context'
import { useListbox } from './use-listbox'

type ListboxProps = ListboxSchema['props']

/** 默认插槽的载荷：选中集合、选择模式与焦点锚点，以及判定选中与整份赋值、单选、切换的命令。V 是选中值的类型。 */
export type ListboxRootSlotProps<V = string> = Pick<
  ListboxApi<PropTypes, V>,
  'value' | 'selectionMode' | 'focusedValue' | 'isSelected' | 'setValue' | 'select' | 'toggle'
>

// 运行时的根组件按 unknown 收值；对外导出的 XhListboxRoot 在它上面套一层按值类型收窄的类型，见文件后面
const XhListboxRootImpl = defineComponent({
  name: 'XhListboxRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    collection: { type: Array as PropType<ListboxNode<unknown>[]> },
    /** 对象值怎样取键：字段名或取值函数；同一个选项每次都是新对象时给它，不给按对象身份认。 */
    valueKey: { type: [String, Function] as PropType<string | ((value: never) => string)> },
    virtualizer: { type: Object as PropType<CollectionVirtualizer> },
    /** 标题文字。提供后不必再写 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    // 值可以是字符串、数字或对象：运行时不查类型，类型由对外导出的 XhListboxRoot 按值类型收窄
    value: { type: null as unknown as PropType<unknown> },
    defaultValue: { type: null as unknown as PropType<unknown> },
    selectionMode: { type: String as PropType<ListboxSelectionMode> },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    loading: Boolean,
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    loop: { type: Boolean, default: undefined },
    typeahead: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    orientation: { type: String as PropType<Orientation> },
    translations: { type: Object as PropType<Partial<ListboxTranslations>> },
  },
  // value-change 携带 { value }，update:value 携带裸集合；回传值恒为数组，单选时长度 ≤ 1
  emits: {
    'value-change': (_details: ListboxValueChangeDetails<unknown>) => true,
    'update:value': (_value: unknown[]) => true,
  },
  slots: Object as SlotsType<{
    'default'?: (props: ListboxRootSlotProps<unknown>) => VNode[]
    'label'?: () => VNode[]
    /** 不写默认插槽时空态占位的内容；未写时取 translations.empty。 */
    'empty'?: () => VNode[]
    /** 只填条目的文字槽，副文本与首尾两格照旧各归各的 */
    'item'?: (node: ListboxNodeMeta<unknown>) => VNode[]
    /** 只接管行首那一格，其余槽照旧由数据铺 */
    'item-prefix'?: (node: ListboxNodeMeta<unknown>) => VNode[]
    /** 只接管行尾那一格（计数、徽标、次级图标），其余槽照旧由数据铺 */
    'item-suffix'?: (node: ListboxNodeMeta<unknown>) => VNode[]
  }>,
  // 依次：把值变化转成两种事件、接外层 fieldset 的禁用、建状态机并连接、提供上下文；
  // 渲染根 div：写了默认插槽就交给作者排布，否则按数据铺默认结构
  setup(props, { slots, emit }) {
    const notify: ListboxProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    useFieldsetDisabled()
    const ctx = useListbox(withXhConfig('listbox', useFormControlProps(props)) as unknown as ListboxProps, notify)
    provideListbox(ctx)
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
        }) ?? []
        : renderDefaultStructure(ctx.api.value, props.label, {
            'label': slots.label,
            'empty': slots.empty,
            'item': slots.item,
            'item-prefix': slots['item-prefix'],
            'item-suffix': slots['item-suffix'],
          })),
    ])
  },
})

/** 根组件里随值类型收窄的那几项 prop：选中值、条目数据、取键方式与值变化的回调。 */
export interface XhListboxRootValueProps<V> {
  'value'?: V | V[]
  'defaultValue'?: V | V[]
  'collection'?: ListboxNode<V>[]
  'valueKey'?: SelectionValueKey<V>
  'onUpdate:value'?: BivariantCallback<[value: V[]]>
  'onValueChange'?: BivariantCallback<[details: ListboxValueChangeDetails<V>]>
}

type XhListboxRootInstance = InstanceType<typeof XhListboxRootImpl>

/** 根组件在模板与 `h()` 里接受的 props（含 onXxx 监听），随值类型收窄的几项取自 XhListboxRootValueProps。 */
export type XhListboxRootProps<V = string> = Omit<XhListboxRootInstance['$props'], keyof XhListboxRootValueProps<V>> & XhListboxRootValueProps<V>

/**
 * 按值类型收窄的根组件类型。模板里由 Volar 照 value / collection 推断 V：v-model:value 绑数字或对象的数组都不必断言，
 * 默认插槽与条目插槽交出来的也是 V。`h()` 推断不了泛型，那里按 unknown 收。
 */
export type XhListboxRootComponent = Omit<typeof XhListboxRootImpl, never> & {
  new<V = string>(props?: XhListboxRootProps<V>): Omit<XhListboxRootInstance, '$props' | '$slots'> & {
    $props: XhListboxRootProps<V>
    $slots: Omit<XhListboxRootInstance['$slots'], 'default' | 'item' | 'item-prefix' | 'item-suffix'> & {
      'default'?: (props: ListboxRootSlotProps<V>) => VNode[]
      'item'?: (node: ListboxNodeMeta<V>) => VNode[]
      'item-prefix'?: (node: ListboxNodeMeta<V>) => VNode[]
      'item-suffix'?: (node: ListboxNodeMeta<V>) => VNode[]
    }
  }
}

export const XhListboxRoot = XhListboxRootImpl as unknown as XhListboxRootComponent

export const XhListboxLabel = defineComponent({
  name: 'XhListboxLabel',
  // 取列表框上下文，渲染标题
  setup(_, { slots }) {
    const ctx = useListboxContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhListboxContent = defineComponent({
  name: 'XhListboxContent',
  // 根是片段（列表节点 + 贴层的条子），Vue 不会把直通属性合上去：作者写的 class、style 与 data-* 自己接住落到列表节点上
  inheritAttrs: false,
  // 取上下文并接上字段的标题与说明，渲染列表容器和自绘滚动条
  setup(_, { slots, attrs }) {
    const ctx = useListboxContext()
    // 放进表单字段时，字段的标题与说明接到列表上：读屏进列表时念字段名与说明
    const fieldWiring = useFieldGroupWiring()
    const fieldLabel = useFieldLabelWiring()
    const contentRef = ref<HTMLElement | null>(null)
    // 定高小列表走自绘条：条子是 content 的兄弟、挂在 root 这个定位盒上，贴在 content 自己的盒子上
    // （root 里还有标题与占位，贴壳边会盖到它们）；两条轴都摆——皮肤给的是两轴 overflow: auto。
    // 页内宿主走 6px 缺省档；横条的正负按排版方向算，把机器里那份 dir 交过去
    const bars = useScrollbars({
      scrollable: () => contentRef.value,
      axes: ['vertical', 'horizontal'],
      anchor: 'layer',
      props: () => ({ dir: ctx.service.prop('dir') }),
    })
    // 条目增减、占位显隐都会挪动列表在壳内的位置与尺寸：每次更新后重量一次偏移盒
    onUpdated(() => bars.measure())
    return () => [
      h('div', {
        ...mergeProps(fieldLabel.value({ ...fieldWiring.value, ...ctx.api.value.getContentProps() }), attrs),
        ref: (el: unknown) => { contentRef.value = el as HTMLElement | null },
      }, slots.default?.()),
      ...bars.render(),
    ]
  },
})

export const XhListboxEmpty = defineComponent({
  name: 'XhListboxEmpty',
  // 取上下文，渲染空态占位
  setup(_, { slots }) {
    const ctx = useListboxContext()
    // 空态占位：写在 root 里、content 的兄弟，不进列表框的拥有关系。
    // 给了 collection 时收放归连接层，条目手写时归作者
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.())
  },
})

export const XhListboxLoading = defineComponent({
  name: 'XhListboxLoading',
  // 取上下文，渲染取数在途的占位
  setup(_, { slots }) {
    const ctx = useListboxContext()
    // 在途占位：与空态占位同一个位置，取数期间顶上来
    return () => h('div', ctx.api.value.getLoadingProps(), slots.default?.())
  },
})

export const XhListboxLoadMoreTrigger = defineComponent({
  name: 'XhListboxLoadMoreTrigger',
  // 取上下文，渲染「加载更多」按钮
  setup(_, { slots }) {
    const ctx = useListboxContext()
    // 取下一页的入口：点了做什么归作者，这里只把在途与禁用两档焊成点不动
    return () => h('button', ctx.api.value.getLoadMoreTriggerProps(), slots.default?.())
  },
})

export const XhListboxGroup = defineComponent({
  name: 'XhListboxGroup',
  props: {
    value: { type: String, required: true },
  },
  // 把分组的值提供给组内的标题与条目，渲染分组容器
  setup(props, { slots }) {
    const ctx = useListboxContext()
    const group = computed<ListboxGroupProps>(() => ({ value: props.value }))
    provideListboxItemGroup({ group })
    return () => h('div', ctx.api.value.getGroupProps(group.value), slots.default?.())
  },
})

export const XhListboxGroupLabel = defineComponent({
  name: 'XhListboxGroupLabel',
  // 取所在分组，渲染分组标题
  setup(_, { slots }) {
    const ctx = useListboxContext()
    const { group } = useListboxGroupContext()
    return () => h('span', ctx.api.value.getGroupLabelProps(group.value), slots.default?.())
  },
})

export const XhListboxItem = defineComponent({
  name: 'XhListboxItem',
  props: {
    /** 条目代表的值，与根上的值同类型：字符串、数字或对象。 */
    value: { type: null as unknown as PropType<unknown>, required: true },
    // 缺省交给 connect 回 collection 里查，写死 false 会盖掉数据里的禁用
    disabled: { type: Boolean, default: undefined },
  },
  // 提供条目上下文，并在本条目持有焦点时校正机器里的焦点锚点
  setup(props, { slots }) {
    const ctx = useListboxContext()
    const item = computed<ListboxItemProps<unknown>>(() => ({ value: props.value, disabled: props.disabled }))
    provideListboxItem({ item })
    // 本条目持有焦点时，value 变更重报焦点条目，卸载时上报列表失焦
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      // 值没变：焦点条目无需重报
      if (next === prev)
        return
      const { service } = ctx
      // 机器还没启动或已停止：不上报
      if (service.getStatus() !== 'Started')
        return
      // 机器只认键：比对 collection 与上报焦点都用这条的键
      const key = valueKeyOf(service.scope, next)
      // 虚拟列表且这个键就在集合里：焦点由集合侧维护，不在这里重报
      if (service.prop('virtualizer') && service.prop('collection')?.some(node => node.value === key))
        return
      // 只有本条目正持有焦点才重报，别处的焦点不去动它
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.FOCUS', value: key })
    })
    onBeforeUnmount(() => {
      const { service } = ctx
      // 机器已不在运行：不必再通知
      if (service.getStatus() !== 'Started')
        return
      // 按「本节点当下正持有焦点」判定，不按 value 比对
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'LIST.BLUR' })
    })
    return () => h(
      'div',
      { ...ctx.api.value.getItemProps(item.value), ref: itemEl },
      slots.default?.(),
    )
  },
})

export const XhListboxItemText = defineComponent({
  name: 'XhListboxItemText',
  // 取条目上下文，渲染条目文字
  setup(_, { slots }) {
    const ctx = useListboxContext()
    const { item } = useListboxItemContext()
    return () => h('span', ctx.api.value.getItemTextProps(item.value), slots.default?.())
  },
})

/** 条目行首的作者内容（图标、色块、头像），对读屏隐藏 */
export const XhListboxItemPrefix = defineComponent({
  name: 'XhListboxItemPrefix',
  // 取条目上下文，渲染行首位
  setup(_, { slots }) {
    const ctx = useListboxContext()
    const { item } = useListboxItemContext()
    return () => h('span', ctx.api.value.getItemPrefixProps(item.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标） */
export const XhListboxItemSuffix = defineComponent({
  name: 'XhListboxItemSuffix',
  // 取条目上下文，渲染行尾位
  setup(_, { slots }) {
    const ctx = useListboxContext()
    const { item } = useListboxItemContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(item.value), slots.default?.())
  },
})

/** 条目的第 2 行副文本，跨文字槽、走 muted 档 */
export const XhListboxItemDescription = defineComponent({
  name: 'XhListboxItemDescription',
  // 取条目上下文，渲染说明位
  setup(_, { slots }) {
    const ctx = useListboxContext()
    const { item } = useListboxItemContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(item.value), slots.default?.())
  },
})

export const XhListboxItemIndicator = defineComponent({
  name: 'XhListboxItemIndicator',
  // 取条目上下文，渲染选中指示位
  setup(_, { slots }) {
    const ctx = useListboxContext()
    const { item } = useListboxItemContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(item.value), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const LISTBOX_PARTS = {
  'label': XhListboxLabel,
  'content': XhListboxContent,
  'item': XhListboxItem,
  'item-prefix': XhListboxItemPrefix,
  'item-text': XhListboxItemText,
  'item-description': XhListboxItemDescription,
  'item-suffix': XhListboxItemSuffix,
  'item-indicator': XhListboxItemIndicator,
  'empty': XhListboxEmpty,
  'loading': XhListboxLoading,
}

interface ListboxStructureSlots {
  'label'?: () => VNode[]
  'empty'?: () => VNode[]
  'item'?: (node: ListboxNodeMeta<unknown>) => VNode[]
  'item-prefix'?: (node: ListboxNodeMeta<unknown>) => VNode[]
  'item-suffix'?: (node: ListboxNodeMeta<unknown>) => VNode[]
}

/**
 * 未写默认插槽时铺开的整套结构，作者只提供数据：照 headless 的 listboxStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。标题、条目文字与行首行尾由对应插槽接管。
 */
function renderDefaultStructure(api: ListboxApi<PropTypes, unknown>, label: string | undefined, authored: ListboxStructureSlots): VNode[] {
  const nodes = listboxStructure(api, { label, slotted: name => authored[name as keyof ListboxStructureSlots] != null })
  return renderStructure(nodes, LISTBOX_PARTS, (node) => {
    const meta = node.data as ListboxNodeMeta<unknown>
    // 按槽位名取作者给的插槽：标题与空态用作者给的节点，条目缺省退回条目文字，其余没写的返回 undefined 走默认渲染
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
export type XhListboxContentProps = PropsOf<typeof XhListboxContent>
export type XhListboxEmptyProps = PropsOf<typeof XhListboxEmpty>
export type XhListboxGroupProps = PropsOf<typeof XhListboxGroup>
export type XhListboxGroupLabelProps = PropsOf<typeof XhListboxGroupLabel>
export type XhListboxItemProps = PropsOf<typeof XhListboxItem>
export type XhListboxItemDescriptionProps = PropsOf<typeof XhListboxItemDescription>
export type XhListboxItemIndicatorProps = PropsOf<typeof XhListboxItemIndicator>
export type XhListboxItemPrefixProps = PropsOf<typeof XhListboxItemPrefix>
export type XhListboxItemSuffixProps = PropsOf<typeof XhListboxItemSuffix>
export type XhListboxItemTextProps = PropsOf<typeof XhListboxItemText>
export type XhListboxLabelProps = PropsOf<typeof XhListboxLabel>
export type XhListboxLoadingProps = PropsOf<typeof XhListboxLoading>
export type XhListboxLoadMoreTriggerProps = PropsOf<typeof XhListboxLoadMoreTrigger>
