/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, PropTypes, Size, Tone } from '@xihan-ui/core'
import type { CollectionVirtualizer, SelectApi, SelectGroupProps, SelectionValueKey, SelectItemProps, SelectNode, SelectNodeMeta, SelectOpenChangeDetails, SelectSchema, SelectValueChangeDetails, StructureVirtualItem } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { BivariantCallback } from '../../runtime/bivariant'
import type { PropsOf } from '../../runtime/props-of'
import type { StructureVirtualSlot } from '../virtualizer/structure-slot'
import { selectStructure, valueKeyOf } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { slotIsPlainText } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { withHandlers } from '../../runtime/with-handlers'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { provideStructureVirtual, STRUCTURE_VIRTUAL_PARTS } from '../virtualizer/structure-slot'
import { provideSelect, provideSelectGroup, provideSelectItem, provideSelectTag, useSelectContext, useSelectGroupContext, useSelectItemContext, useSelectTagContext } from './context'
import { useSelect } from './use-select'

type SelectProps = SelectSchema['props']

/** 默认插槽的载荷：展开态、选中集合与显示文字、可见标签与被折叠的个数及其文字，以及修改展开、修改值、清空、移除值四个动作。V 是选中值的类型。 */
export type SelectRootSlotProps<V = string> = Pick<
  SelectApi<PropTypes, V>,
  'open' | 'value' | 'displayText' | 'tags' | 'overflowCount' | 'overflowText' | 'setOpen' | 'setValue' | 'clear' | 'deselect'
>

/**
 * 表单影子：由根部件装配，作者不必手写。空串选项打底，每个选中值一个 selected 选项，供 required 判定。
 * 选中态一律靠选项的 selected 表达，多选下 select.value 表达不了集合。
 */
const SelectHiddenSelect = /* @__PURE__ */ defineComponent({
  name: 'XhSelectHiddenSelect',
  // 取上下文，按已选值逐个生成选项，渲染原生 select 作表单出口
  setup() {
    const ctx = useSelectContext()
    return () => {
      const api = ctx.api.value
      const options = [h('option', { value: '' })]
      // 表单提交的是键：字符串值即它本身，数字转成字符串，对象按 valueKey
      for (const [i, v] of api.valueKeys.entries())
        options.push(h('option', { value: v, selected: true }, api.valueText[i] ?? v))
      return h('select', api.getHiddenSelectProps(), options)
    }
  },
})

/** 标准结构开虚拟化时条目的预估高度（px），与 md 档的条目高度相当；渲出后按实测校正。 */
const SELECT_VIRTUAL_ESTIMATE = 36

// 运行时的根组件按 unknown 收值；对外导出的 XhSelectRoot 在它上面套一层按值类型收窄的类型，见文件后面
const XhSelectRootImpl = /* @__PURE__ */ defineComponent({
  name: 'XhSelectRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    collection: { type: Array as PropType<SelectNode<unknown>[]> },
    /** 对象值怎样取键：字段名或取值函数；同一个选项每次都是新对象时给它，不给按对象身份认。 */
    valueKey: { type: [String, Function] as PropType<string | ((value: never) => string)> },
    virtualizer: { type: Object as PropType<CollectionVirtualizer> },
    /**
     * 标准结构下开虚拟化：浮层里只铺滚到的那一屏条目，长列表一个开关即可。挂载时定下，之后改它不生效；
     * 手写部件时不使用它，照旧自己套 Virtualizer 再把 collectionVirtualizer 交给 virtualizer。
     */
    virtual: Boolean,
    /** 虚拟化时每条的预估高度（px），缺省 36；条目渲出后按实测校正。 */
    estimateSize: { type: Number },
    /** 列表内容第一次展开时才挂载；打开前的选中文字与收起态连打按 collection 算。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载列表内容，默认 false；下次展开重新挂载。收起之后的连打按 collection 算。 */
    unmountOnExit: { type: Boolean, default: undefined },
    /** 标题文字。提供后不必再写 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 自动渲染树中的空态文字，没给时取 translations.empty；需要放置其他内容时改用 empty 插槽。 */
    empty: { type: String },
    // 值可以是字符串、数字或对象：运行时不查类型，类型由对外导出的 XhSelectRoot 按值类型收窄
    value: { type: null as unknown as PropType<unknown> },
    defaultValue: { type: null as unknown as PropType<unknown> },
    multiple: Boolean,
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    disabled: { type: Boolean, default: undefined },
    /** 只读：浮层照常展开与浏览，但选中值不可修改、也不可清空。 */
    readOnly: { type: Boolean, default: undefined },
    /** 自动渲染树中是否带清空按钮；手写部件不使用它，写了节点即可清空。 */
    clearable: Boolean,
    invalid: { type: Boolean, default: undefined },
    loading: { type: Boolean, default: undefined },
    /** 整表取数失败：浮层里露出 error 与 retry-trigger，空态占位让位；重试由 retry 事件交给宿主。 */
    error: Boolean,
    required: { type: Boolean, default: undefined },
    name: { type: String },
    translations: { type: Object as PropType<SelectProps['translations']> },
    maxTagCount: { type: Number },
    /** 多选下最多选几项：选满后没选中的条目按禁用处理、加不进去，已选的照旧可以去掉；只拦用户这一路的加选。小于 1 时不设上限，单选下不生效。 */
    maxSelected: { type: Number },
    placeholder: { type: String },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    loop: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
  },
  // *-change 携带 details 对象，update:* 携带裸值。
  // 校验函数恒真，只声明载荷类型：'update:value' 是数组，单选也是长度 1 的数组而非裸值。
  emits: {
    'clear': () => true,
    // 整表取数失败后请求重试：点了 retry-trigger，或浮层里没有高亮条目时按了 Enter / Space
    'retry': () => true,
    // 浮层里的列表滚到末端时请求下一页：只在跨进末端那一下派发；在途、取数失败、禁用时不派发
    'load-more': () => true,
    'value-change': (_details: SelectValueChangeDetails<unknown>) => true,
    'open-change': (_details: SelectOpenChangeDetails) => true,
    'update:value': (_value: unknown[]) => true,
    'update:open': (_open: boolean) => true,
  },
  slots: Object as SlotsType<{
    'default'?: (props: SelectRootSlotProps<unknown>) => VNode[]
    'label'?: () => VNode[]
    /** 自动渲染树中空态占位的内容 */
    'empty'?: () => VNode[]
    /** 只填条目的文字槽，副文本与首尾两格照旧各归各的 */
    'item'?: (node: SelectNodeMeta<unknown>) => VNode[]
    /** 只接管行首那一格，其余槽照旧由数据铺 */
    'item-prefix'?: (node: SelectNodeMeta<unknown>) => VNode[]
    /** 只接管行尾那一格（计数、徽标、次级图标），其余槽照旧由数据铺 */
    'item-suffix'?: (node: SelectNodeMeta<unknown>) => VNode[]
  }>,
  // 按顺序：转发事件 → 虚拟化占位 → 建上下文 → 提供给子部件 → 渲染（有默认插槽用它，没有就铺标准结构）
  setup(props, { slots, emit }) {
    const notifyValue: SelectProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyOpen: SelectProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    // 标准结构的虚拟化：Virtualizer 由异步加载进来的视口自己跑，这里只留一个空位等它登记。
    // 视口挂上来之前不带桥、列表里也没有条目；挂上来之后桥交给机器、条目按窗口铺
    // 条数直取 collection 的长度，不经选择器的 api（见 StructureVirtualSlot.count）；视口自己滚
    const virtual: StructureVirtualSlot | undefined = props.virtual
      ? { count: () => props.collection?.length ?? 0, estimateSize: () => props.estimateSize ?? SELECT_VIRTUAL_ESTIMATE, scrollContainer: 'viewport', estimateFromMeasured: false, view: shallowRef(null) }
      : undefined
    const handlers: Record<string, unknown> = { onClear: () => emit('clear'), onRetry: () => emit('retry'), onLoadMore: () => emit('load-more') }
    // 桥随 Virtualizer 的状态换身份，用取值器现取，机器每次读 prop 都拿到当下这一份
    if (virtual)
      Object.defineProperty(handlers, 'virtualizer', { enumerable: true, get: () => virtual.view.value?.api.value.collectionVirtualizer })
    useFieldsetDisabled()
    const ctx = useSelect(withHandlers(withXhConfig('select', useFormControlProps(props)), handlers) as unknown as SelectProps, notifyValue, notifyOpen)
    // 开了虚拟化才向子部件提供视口登记位
    if (virtual)
      provideStructureVirtual(virtual)
    provideSelect(ctx)

    return () => {
      const api = ctx.api.value
      const rootProps = api.getRootProps()
      // 作者没写默认插槽：按数据铺标准结构
      if (!slots.default)
        return h('div', rootProps, renderDefaultStructure(api, { label: props.label, empty: props.empty, clearable: props.clearable, virtualItems: virtual ? (virtual.view.value?.api.value.virtualItems ?? []) : undefined }, slots))
      return h('div', rootProps, [
        h(SelectHiddenSelect),
        ...(slots.default({
          open: api.open,
          value: api.value,
          displayText: api.displayText,
          tags: api.tags,
          overflowCount: api.overflowCount,
          overflowText: api.overflowText,
          setOpen: api.setOpen,
          setValue: api.setValue,
          clear: api.clear,
          deselect: api.deselect,
        }) ?? []),
      ])
    }
  },
})

/** 根组件里随值类型收窄的那几项 prop：选中值、条目数据、取键方式与值变化的回调。 */
export interface XhSelectRootValueProps<V> {
  'value'?: V | V[] | null
  'defaultValue'?: V | V[] | null
  'collection'?: SelectNode<V>[]
  'valueKey'?: SelectionValueKey<V>
  'onUpdate:value'?: BivariantCallback<[value: V[]]>
  'onValueChange'?: BivariantCallback<[details: SelectValueChangeDetails<V>]>
}

type XhSelectRootInstance = InstanceType<typeof XhSelectRootImpl>

/** 根组件在模板与 `h()` 里接受的 props（含 onXxx 监听），随值类型收窄的几项取自 XhSelectRootValueProps。 */
export type XhSelectRootProps<V = string> = Omit<XhSelectRootInstance['$props'], keyof XhSelectRootValueProps<V>> & XhSelectRootValueProps<V>

/**
 * 按值类型收窄的根组件类型。模板里由 Volar 照 value / collection 推断 V：v-model:value 绑数字或对象的数组都不必断言，
 * 默认插槽与条目插槽交出来的也是 V。`h()` 推断不了泛型，那里按 unknown 收。
 */
export type XhSelectRootComponent = Omit<typeof XhSelectRootImpl, never> & {
  new<V = string>(props?: XhSelectRootProps<V>): Omit<XhSelectRootInstance, '$props' | '$slots'> & {
    $props: XhSelectRootProps<V>
    $slots: Omit<XhSelectRootInstance['$slots'], 'default' | 'item' | 'item-prefix' | 'item-suffix'> & {
      'default'?: (props: SelectRootSlotProps<V>) => VNode[]
      'item'?: (node: SelectNodeMeta<V>) => VNode[]
      'item-prefix'?: (node: SelectNodeMeta<V>) => VNode[]
      'item-suffix'?: (node: SelectNodeMeta<V>) => VNode[]
    }
  }
}

export const XhSelectRoot = XhSelectRootImpl as unknown as XhSelectRootComponent

export const XhSelectLabel = /* @__PURE__ */ defineComponent({
  name: 'XhSelectLabel',
  // 渲出来即登记标题，可聚焦部件的 aria-labelledby 才会指向它
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhSelectControl = /* @__PURE__ */ defineComponent({
  name: 'XhSelectControl',
  // 字段盒：触发器与清空钮并排在里面，ref 回填给上下文
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 盒：触发器与清空按钮在里面并排，描边、底色与聚焦环都长在它上面
    return () => h('div', {
      ...ctx.api.value.getControlProps(),
      ref: (el: unknown) => { ctx.controlRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhSelectTrigger = /* @__PURE__ */ defineComponent({
  name: 'XhSelectTrigger',
  // 触发器按钮：并入字段的说明、校验与标签，ref 回填给上下文
  setup(_, { slots }) {
    // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
    const fieldWiring = useFieldStateWiring()
    // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
    const fieldLabel = useFieldLabelWiring()
    const ctx = useSelectContext()
    return () => h('button', fieldLabel.value({
      ...fieldWiring.value,
      ...ctx.api.value.getTriggerProps(),
      ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
    }), slots.default?.())
  },
})

export const XhSelectValueText = /* @__PURE__ */ defineComponent({
  name: 'XhSelectValueText',
  // 选中值文字；作者给了插槽用插槽，否则显示选中文本或占位
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 有插槽用插槽，否则显示选中项文本或 placeholder
    return () => h(
      'span',
      ctx.api.value.getValueTextProps(),
      slots.default?.() ?? ctx.api.value.displayText,
    )
  },
})

export const XhSelectIndicator = /* @__PURE__ */ defineComponent({
  name: 'XhSelectIndicator',
  // 展开箭头
  setup(_, { slots }) {
    const ctx = useSelectContext()
    return () => h('span', ctx.api.value.getIndicatorProps(), slots.default?.())
  },
})

export const XhSelectClearTrigger = /* @__PURE__ */ defineComponent({
  name: 'XhSelectClearTrigger',
  // 清空按钮
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 节点常挂，清不了时靠 hidden 藏掉
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

export const XhSelectTagList = /* @__PURE__ */ defineComponent({
  name: 'XhSelectTagList',
  // 标签行
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 标签行：可见标签与 +N 那一枚在里面并排；无选中时连接层给 hidden，value-text 回来显示占位文字
    return () => h('span', ctx.api.value.getTagListProps(), slots.default?.())
  },
})

/** 标签文字所在的块（tag 的 label）：截断规则挂在这一层。 */
export const XhSelectTagLabel = /* @__PURE__ */ defineComponent({
  name: 'XhSelectTagLabel',
  // 标签文字块
  setup(_, { slots }) {
    const ctx = useSelectContext()
    return () => h('span', ctx.api.value.getTagLabelProps(), slots.default?.())
  },
})

/**
 * 标签内容：只有文字时替它包一层 label：截断规则挂在 label 上，直接展开在 root 上的文字过长会把
 * 删除按钮挤出；作者自己写了节点则原样放行。与 XhTagRoot 同一规则。
 * 库自身填入的文字（+N，没有折叠时是空串）恒包 label，三个适配器渲染出同一棵树。
 */
function tagChildren(content: VNode[] | string | undefined): VNode[] | string | undefined {
  // 纯字符串内容：包 label
  if (typeof content === 'string')
    return [h(XhSelectTagLabel, null, () => content)]
  // 作者只写了文字：包 label；写了节点：原样放行
  return slotIsPlainText(content) ? [h(XhSelectTagLabel, null, () => content)] : content
}

/** 一个选中值一个标签，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从 select 传下，形态按控件的面派生；触发器内纯展示，触发器外配合 XhSelectItemDeleteTrigger 可删除。 */
export const XhSelectTag = /* @__PURE__ */ defineComponent({
  name: 'XhSelectTag',
  props: {
    /** 它代表哪个选中值，与根上的值同类型（标签插槽里的 tag.value 原样交回来）。 */
    value: { type: null as unknown as PropType<unknown>, required: true },
  },
  // 提供标签身份给其内的删除钮，渲染一枚标签
  setup(props, { slots }) {
    const ctx = useSelectContext()
    provideSelectTag({ value: () => props.value })
    // 标签随文排在触发器那一行里，根用 span
    return () => h('span', ctx.api.value.getTagProps({ value: props.value }), tagChildren(slots.default?.()))
  },
})

/** 折叠的标签合成的一个标签：同样是 tag 的 root；有插槽时使用插槽，否则显示 +N。没有折叠的标签时连接层写 hidden。 */
export const XhSelectOverflowTag = /* @__PURE__ */ defineComponent({
  name: 'XhSelectOverflowTag',
  // 折叠标签：有插槽用插槽，否则显示 +N
  setup(_, { slots }) {
    const ctx = useSelectContext()
    return () => h(
      'span',
      ctx.api.value.getOverflowTagProps(),
      tagChildren(slots.default?.() ?? ctx.api.value.overflowText),
    )
  },
})

/** 标签中的删除按钮：即所在标签那份 tag 的 close-trigger（data-scope="tag"），可及名使用 translations.deleteItem；点按移除所在标签的选中值。 */
export const XhSelectItemDeleteTrigger = /* @__PURE__ */ defineComponent({
  name: 'XhSelectItemDeleteTrigger',
  // 取所在标签的值，渲染删除按钮
  setup(_, { slots }) {
    const ctx = useSelectContext()
    const tag = useSelectTagContext()
    return () => h('button', ctx.api.value.getItemDeleteTriggerProps({ value: tag.value() }), slots.default?.())
  },
})

export const XhSelectPositioner = /* @__PURE__ */ defineComponent({
  name: 'XhSelectPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 浮层壳：搬到 Portal 落点，同时挂自绘滚动条
  setup(props, { slots, attrs }) {
    const ctx = useSelectContext()
    // 列表的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner，条子走浮层 4px 档
    // 列表内容判为不挂（lazyMount 还没展开过、unmountOnExit 退场播完）时轴先禁用着：容器暂缺属于预期
    // 虚拟化时滚的是 Virtualizer 的视口，列表只是视口里的一层：自绘条跟着桥交出的视口走，与 TreeSelect、Transfer 同一做法
    const bars = useOverlayScrollbars({ present: () => ctx.visible.value, scrollable: () => ctx.service.prop('virtualizer')?.getViewportElement() ?? ctx.listRef.value, props: () => ({ size: 'sm', disabled: !ctx.api.value.isContentMounted(ctx.visible.value) }) })
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.triggerRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

export const XhSelectContent = /* @__PURE__ */ defineComponent({
  name: 'XhSelectContent',
  // 浮层内容壳：节点常驻，收起跟着退场闸门走
  setup(_, { slots }) {
    const ctx = useSelectContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
      // content 节点常驻；里面的内容挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处
    }, ctx.api.value.isContentMounted(ctx.visible.value) ? slots.default?.() : undefined)
  },
})

export const XhSelectList = /* @__PURE__ */ defineComponent({
  name: 'XhSelectList',
  // 列表框本体
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 列表框本体：条目放这里面。滚动也在这一层，底部操作区因此不随条目滚走
    return () => h('div', {
      ...ctx.api.value.getListProps(),
      ref: (el: unknown) => { ctx.listRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

export const XhSelectFooter = /* @__PURE__ */ defineComponent({
  name: 'XhSelectFooter',
  // 底部操作区
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 浮层底部的操作区：是 list 的兄弟，不进列表框的拥有关系，
    // 放在里面的按钮既不违反 listbox 的子节点约束，也不会被方向键与连打检索走到
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

export const XhSelectEmpty = /* @__PURE__ */ defineComponent({
  name: 'XhSelectEmpty',
  // 空态占位
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 空态占位：写在 content 里、list 的兄弟，不进列表框的拥有关系。
    // 给了 collection 时收放归连接层，条目手写时归作者；没写内容时显示 translations.empty
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.() ?? ctx.api.value.translations.empty)
  },
})

export const XhSelectLoading = /* @__PURE__ */ defineComponent({
  name: 'XhSelectLoading',
  // 在途占位
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 在途占位：与空态占位同一个位置，取数期间顶上来；没写内容时显示 translations.loading
    return () => h('div', ctx.api.value.getLoadingProps(), slots.default?.() ?? ctx.api.value.translations.loading)
  },
})

export const XhSelectError = /* @__PURE__ */ defineComponent({
  name: 'XhSelectError',
  // 取数失败提示
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 整表取数失败的提示：与空态、在途占位同一个位置；没写内容时显示 translations.loadError
    return () => h('div', ctx.api.value.getErrorProps(), slots.default?.() ?? ctx.api.value.translations.loadError)
  },
})

export const XhSelectRetryTrigger = /* @__PURE__ */ defineComponent({
  name: 'XhSelectRetryTrigger',
  // 重试按钮
  setup(_, { slots }) {
    const ctx = useSelectContext()
    // 重试钮：没写内容时显示 translations.retry
    return () => h('button', ctx.api.value.getRetryTriggerProps(), slots.default?.() ?? ctx.api.value.translations.retry)
  },
})

export const XhSelectGroup = /* @__PURE__ */ defineComponent({
  name: 'XhSelectGroup',
  props: {
    value: { type: String, required: true },
  },
  // 提供分组身份给组内的标题，渲染分组容器
  setup(props, { slots }) {
    const ctx = useSelectContext()
    const group = computed<SelectGroupProps>(() => ({ value: props.value }))
    provideSelectGroup({ group })
    // 分组容器：条目照常挂在它里面，role=group 是列表框允许拥有的两种子节点之一
    return () => h('div', ctx.api.value.getGroupProps(group.value), slots.default?.())
  },
})

export const XhSelectGroupLabel = /* @__PURE__ */ defineComponent({
  name: 'XhSelectGroupLabel',
  // 分组标题
  setup(_, { slots }) {
    const ctx = useSelectContext()
    const { group } = useSelectGroupContext()
    return () => h('span', ctx.api.value.getGroupLabelProps(group.value), slots.default?.())
  },
})

export const XhSelectItem = /* @__PURE__ */ defineComponent({
  name: 'XhSelectItem',
  props: {
    /** 条目代表的值，与根上的值同类型：字符串、数字或对象。 */
    value: { type: null as unknown as PropType<unknown>, required: true },
    // 缺省交给 connect 回 collection 里查，写死 false 会盖掉数据里的禁用
    disabled: { type: Boolean, default: undefined },
  },
  // 条目：监听 value 变化与卸载，按需向机器上报高亮或丢失
  setup(props, { slots }) {
    const ctx = useSelectContext()
    const item = computed<SelectItemProps<unknown>>(() => ({ value: props.value, disabled: props.disabled }))
    provideSelectItem({ item })
    // 本条目持有焦点时，value 变更重报高亮条目，卸载时上报条目丢失
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      // value 没变：不用重报
      if (next === prev)
        return
      const svc = ctx.service
      // 机器还没启动或已停机：不上报
      if (svc.getStatus() !== 'Started')
        return
      // 机器只认键
      if (itemEl.value && svc.scope.getActiveElement() === itemEl.value)
        svc.send({ type: 'ITEM.HIGHLIGHT', value: valueKeyOf(svc.scope, next) })
    })
    onBeforeUnmount(() => {
      const { service } = ctx
      // 机器已停机：不上报
      if (service.getStatus() !== 'Started')
        return
      const key = valueKeyOf(service.scope, props.value)
      // 虚拟化且这个键仍在数据里：锚点由数据与桥决定，不按 DOM 上报
      if (service.prop('virtualizer') && service.prop('collection')?.some(node => node.value === key))
        return
      // 按「本节点当下正持有焦点」判定，不按 value 比对
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.LOST' })
    })
    return () => h(
      'div',
      { ...ctx.api.value.getItemProps(item.value), ref: itemEl },
      slots.default?.(),
    )
  },
})

export const XhSelectItemText = /* @__PURE__ */ defineComponent({
  name: 'XhSelectItemText',
  // 条目文字
  setup(_, { slots }) {
    const ctx = useSelectContext()
    const { item } = useSelectItemContext()
    return () => h('span', ctx.api.value.getItemTextProps(item.value), slots.default?.())
  },
})

/** 条目行首的作者内容（图标、色块、头像），对读屏隐藏 */
export const XhSelectItemPrefix = /* @__PURE__ */ defineComponent({
  name: 'XhSelectItemPrefix',
  // 条目行首
  setup(_, { slots }) {
    const ctx = useSelectContext()
    const { item } = useSelectItemContext()
    return () => h('span', ctx.api.value.getItemPrefixProps(item.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标） */
export const XhSelectItemSuffix = /* @__PURE__ */ defineComponent({
  name: 'XhSelectItemSuffix',
  // 条目行尾
  setup(_, { slots }) {
    const ctx = useSelectContext()
    const { item } = useSelectItemContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(item.value), slots.default?.())
  },
})

/** 条目的第 2 行副文本，跨文字槽、走 muted 档 */
export const XhSelectItemDescription = /* @__PURE__ */ defineComponent({
  name: 'XhSelectItemDescription',
  // 条目副文本
  setup(_, { slots }) {
    const ctx = useSelectContext()
    const { item } = useSelectItemContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(item.value), slots.default?.())
  },
})

export const XhSelectItemIndicator = /* @__PURE__ */ defineComponent({
  name: 'XhSelectItemIndicator',
  // 条目选中对号
  setup(_, { slots }) {
    const ctx = useSelectContext()
    const { item } = useSelectItemContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(item.value), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件；标签与 +N 委派给 tag，按「tag/部件名」找。 */
const SELECT_PARTS = {
  'hidden-select': SelectHiddenSelect,
  'label': XhSelectLabel,
  'control': XhSelectControl,
  'trigger': XhSelectTrigger,
  'value-text': XhSelectValueText,
  'indicator': XhSelectIndicator,
  'clear-trigger': XhSelectClearTrigger,
  'tag-list': XhSelectTagList,
  'tag/tag': XhSelectTag,
  'tag/overflow-tag': XhSelectOverflowTag,
  'positioner': XhSelectPositioner,
  'content': XhSelectContent,
  'list': XhSelectList,
  'item': XhSelectItem,
  'item-prefix': XhSelectItemPrefix,
  'item-text': XhSelectItemText,
  'item-description': XhSelectItemDescription,
  'item-suffix': XhSelectItemSuffix,
  'item-indicator': XhSelectItemIndicator,
  'empty': XhSelectEmpty,
  'loading': XhSelectLoading,
  'error': XhSelectError,
  'retry-trigger': XhSelectRetryTrigger,
  ...STRUCTURE_VIRTUAL_PARTS,
}

interface SelectStructureSlots {
  'label'?: () => VNode[]
  'empty'?: () => VNode[]
  'item'?: (node: SelectNodeMeta<unknown>) => VNode[]
  'item-prefix'?: (node: SelectNodeMeta<unknown>) => VNode[]
  'item-suffix'?: (node: SelectNodeMeta<unknown>) => VNode[]
}

/**
 * 未写默认插槽时铺开的整套结构，作者只提供数据：照 headless 的 selectStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。标题、空态、条目文字与行首行尾由对应插槽接管。
 */
function renderDefaultStructure(api: SelectApi<PropTypes, unknown>, options: { label?: string, empty?: string, clearable: boolean, virtualItems?: readonly StructureVirtualItem[] }, slots: SelectStructureSlots): VNode[] {
  const nodes = selectStructure(api, { ...options, slotted: name => slots[name as keyof SelectStructureSlots] != null })
  return renderStructure(nodes, SELECT_PARTS, (node) => {
    // 按插槽名取作者提供的插槽；条目文字缺省退回数据里的 label
    switch (node.slot?.name) {
      case 'label':
        return slots.label?.()
      case 'empty':
        return slots.empty?.()
      case 'item':
        return slots.item?.(node.data as SelectNodeMeta<unknown>) ?? (node.data as SelectNodeMeta<unknown>).label
      case 'item-prefix':
        return slots['item-prefix']?.(node.data as SelectNodeMeta<unknown>)
      case 'item-suffix':
        return slots['item-suffix']?.(node.data as SelectNodeMeta<unknown>)
      default:
        return undefined
    }
  })
}

// 各组件接受的 props，与 React 同名
export type XhSelectClearTriggerProps = PropsOf<typeof XhSelectClearTrigger>
export type XhSelectContentProps = PropsOf<typeof XhSelectContent>
export type XhSelectControlProps = PropsOf<typeof XhSelectControl>
export type XhSelectEmptyProps = PropsOf<typeof XhSelectEmpty>
export type XhSelectErrorProps = PropsOf<typeof XhSelectError>
export type XhSelectFooterProps = PropsOf<typeof XhSelectFooter>
export type XhSelectGroupProps = PropsOf<typeof XhSelectGroup>
export type XhSelectGroupLabelProps = PropsOf<typeof XhSelectGroupLabel>
export type XhSelectIndicatorProps = PropsOf<typeof XhSelectIndicator>
export type XhSelectItemProps = PropsOf<typeof XhSelectItem>
export type XhSelectItemDeleteTriggerProps = PropsOf<typeof XhSelectItemDeleteTrigger>
export type XhSelectItemDescriptionProps = PropsOf<typeof XhSelectItemDescription>
export type XhSelectItemIndicatorProps = PropsOf<typeof XhSelectItemIndicator>
export type XhSelectItemPrefixProps = PropsOf<typeof XhSelectItemPrefix>
export type XhSelectItemSuffixProps = PropsOf<typeof XhSelectItemSuffix>
export type XhSelectItemTextProps = PropsOf<typeof XhSelectItemText>
export type XhSelectLabelProps = PropsOf<typeof XhSelectLabel>
export type XhSelectListProps = PropsOf<typeof XhSelectList>
export type XhSelectLoadingProps = PropsOf<typeof XhSelectLoading>
export type XhSelectOverflowTagProps = PropsOf<typeof XhSelectOverflowTag>
export type XhSelectPositionerProps = PropsOf<typeof XhSelectPositioner>
export type XhSelectRetryTriggerProps = PropsOf<typeof XhSelectRetryTrigger>
export type XhSelectTagProps = PropsOf<typeof XhSelectTag>
export type XhSelectTagLabelProps = PropsOf<typeof XhSelectTagLabel>
export type XhSelectTagListProps = PropsOf<typeof XhSelectTagList>
export type XhSelectTriggerProps = PropsOf<typeof XhSelectTrigger>
export type XhSelectValueTextProps = PropsOf<typeof XhSelectValueText>
