/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { TabsActivationMode, TabsApi, TabsNode, TabsNodeMeta, TabsSchema, TabsStructureOptions, TabsVariant } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { tabsOverflowMenuProps, tabsStructure } from '@xihan-ui/headless'
import { defineComponent, h, onBeforeUnmount, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergePartProps } from '../../runtime/merge-props'
import { usePartRegistration } from '../../runtime/part-presence'
import { slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { XhIcon } from '../icon/icon'
import { XhMenuRoot } from '../menu/menu'
import { provideTabs, useTabsContext } from './context'
import { useTabs } from './use-tabs'

type TabsProps = TabsSchema['props']

export const XhTabsRoot = defineComponent({
  name: 'XhTabsRoot',
  // 缺省值由 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    collection: { type: Array as PropType<TabsNode[]> },
    value: { type: String as PropType<string | null> },
    defaultValue: { type: String as PropType<string | null> },
    orientation: { type: String as PropType<Orientation> },
    /** 标签带落在面板的哪一侧：start 在前、end 在后，轴向仍由 orientation 定。 */
    placement: { type: String as PropType<TabsProps['placement']> },
    /** 横排的标签按标签带的宽度平分。 */
    fullWidth: Boolean,
    dir: { type: String as PropType<Direction> },
    activationMode: { type: String as PropType<TabsActivationMode> },
    loop: { type: Boolean, default: undefined },
    variant: { type: String as PropType<TabsVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    /** 标签可以拖动换位。整个标签都是拖动源，不另设把手。 */
    reorderable: Boolean,
    /** 标签可关闭：点 close-trigger，或焦点落在标签上按 Delete / Backspace，即触发 tab-close。 */
    closable: Boolean,
    /** 标签带之后露出新增钮：点 add-trigger 即触发 tab-add。 */
    addable: Boolean,
    /** 面板内容等到对应标签第一次被选中才渲染。 */
    lazyMount: Boolean,
    /** 标签被选走后卸掉面板内容。 */
    unmountOnExit: Boolean,
    translations: { type: Object as PropType<TabsProps['translations']> },
  },
  // value-change 携带 { value }，update:value 携带裸值
  emits: {
    'value-change': (_details: PayloadOf<TabsProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<TabsProps, 'onValueChange'>['value']) => true,
    // 换位是通知，标签序的真源在使用者的数据里，故没有配对的 update:*
    'tab-move': (_details: PayloadOf<TabsProps, 'onTabMove'>) => true,
    // 关闭同理：库不持有标签序，只发意图
    'tab-close': (_details: PayloadOf<TabsProps, 'onTabClose'>) => true,
    // 新增同理：库不建标签，只发意图，没有载荷
    'tab-add': () => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[]
    /** 每个标签对应面板的内容。 */
    panel?: (node: TabsNodeMeta) => VNode[]
  }>,
  // 把三个通知事件接成监听器交给 useTabs，提供上下文；渲染时作者写了内容就照用，否则按数据铺标准结构
  setup(props, { slots, emit }) {
    const notify: TabsProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    // 监听器不进 props 对象，故作为位置参数交给 useTabs，不能指望 { ...props } 带上
    const onTabMove: TabsProps['onTabMove'] = (details) => {
      emit('tab-move', details)
    }
    const onTabClose: TabsProps['onTabClose'] = (details) => {
      emit('tab-close', details)
    }
    const onTabAdd: TabsProps['onTabAdd'] = () => {
      emit('tab-add')
    }
    const ctx = useTabs(withXhConfig('tabs', props) as TabsProps, notify, onTabMove, onTabClose, onTabAdd)
    provideTabs(ctx)
    return () => {
      // 默认插槽里有真内容就照旧交给作者；只剩注释或空白时当没写，照标准结构按数据铺开
      const authored = slots.default?.()
      const children = slotPaints(authored)
        ? authored
        : renderDefaultStructure(ctx.api.value, { closable: props.closable, addable: props.addable }, slots.panel)
      return h('div', ctx.api.value.getRootProps(), children)
    }
  },
})

export const XhTabsList = defineComponent({
  name: 'XhTabsList',
  // 渲染标签带 div，节点引用交给上下文供机器量指示条与溢出
  setup(_, { slots }) {
    const ctx = useTabsContext()
    return () => h('div', {
      ...ctx.api.value.getListProps(),
      ref: (el: unknown) => { ctx.listRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

/** 选中标签下的滑条：位置由状态机测量后写入内联样式；位于 list 中，以 list 为定位参照系 */
export const XhTabsIndicator = defineComponent({
  name: 'XhTabsIndicator',
  // 渲染选中标签下的指示条，位置全由机器量好写进属性
  setup() {
    const ctx = useTabsContext()
    return () => h('div', ctx.api.value.getIndicatorProps())
  },
})

/** 标签之间的细分隔线，纯装饰 */
export const XhTabsSeparator = defineComponent({
  name: 'XhTabsSeparator',
  // 渲染标签之间的分隔线
  setup() {
    const ctx = useTabsContext()
    return () => h('div', ctx.api.value.getSeparatorProps())
  },
})

/**
 * 标签带的往前翻页钮：标签带放不下时露面，贴在起始端；没塞内容时由皮肤画一枚 chevron。
 * 放在 list 里、与标签平级；对读屏隐藏、不占 Tab 位——键盘用方向键在标签间移动即可。
 */
export const XhTabsPrevTrigger = defineComponent({
  name: 'XhTabsPrevTrigger',
  // 渲染往前翻页钮
  setup(_, { slots }) {
    const ctx = useTabsContext()
    return () => h('button', ctx.api.value.getPrevTriggerProps(), slots.default?.())
  },
})

/** 标签带的往后翻页钮：与 XhTabsPrevTrigger 成对，贴在结束端。 */
export const XhTabsNextTrigger = defineComponent({
  name: 'XhTabsNextTrigger',
  // 渲染往后翻页钮
  setup(_, { slots }) {
    const ctx = useTabsContext()
    return () => h('button', ctx.api.value.getNextTriggerProps(), slots.default?.())
  },
})

/**
 * 标签带之后的「更多」钮：标签带放不下时露面，弹出的下拉列出此刻没有整个露在可见区里的标签，
 * 选中一项即选中那个标签并把它挪进可见区；放得下时收着。放在 root 里、紧跟 XhTabsList 之后（不放进 list：
 * tablist 只收 tab），自占一个 Tab 位。它同时是一张 Menu 的触发器——下拉的条目与落位由标签页的机器现给
 * （tabsOverflowMenuProps），钮按 asChild 接菜单的开合接线，自己的解剖不让位。不写内容时由皮肤画一枚横排三点。
 */
export const XhTabsOverflowTrigger = defineComponent({
  name: 'XhTabsOverflowTrigger',
  // 直通属性合到钮上，而不是落到菜单的根组件上
  inheritAttrs: false,
  // 把「更多」钮包进一张菜单：条目与落位由标签页机器提供，钮按菜单触发器接线；登记在场，根据此换成网格
  setup(_, { slots, attrs }) {
    const ctx = useTabsContext()
    usePartRegistration(ctx.trailingCount)
    return () => h(XhMenuRoot, { ...tabsOverflowMenuProps(ctx.service), triggerAsChild: true }, {
      trigger: () => [h('button', mergePartProps(ctx.api.value.getOverflowTriggerProps(), attrs), slots.default?.())],
    })
  },
})

/**
 * 标签带之后的新增钮：addable 时露面，点按（键盘 Enter / Space 走原生按钮的激活）触发 tab-add，焦点留在钮上。
 * 放在 root 里、排在 XhTabsList 之后（不放进 list：tablist 只收 tab），自占一个 Tab 位；与 XhTabsOverflowTrigger
 * 并用时一般排在它之后。不写内容时由皮肤画一枚加号。
 */
export const XhTabsAddTrigger = defineComponent({
  name: 'XhTabsAddTrigger',
  // 渲染新增钮；登记在场，根据此换成网格
  setup(_, { slots }) {
    const ctx = useTabsContext()
    usePartRegistration(ctx.trailingCount)
    return () => h('button', ctx.api.value.getAddTriggerProps(), slots.default?.())
  },
})

/**
 * 拖动过程的读屏播报区，视觉上不可见。
 *
 * 放在 root 中、与 list 部件平级。它必须在拖动开始之前就在 DOM 上：
 * 读屏不播报后插入的节点，等到拖起才渲染等于没有。
 */
export const XhTabsLiveRegion = defineComponent({
  name: 'XhTabsLiveRegion',
  // 渲染读屏播报区，文案取机器里的 announcement
  setup() {
    const ctx = useTabsContext()
    return () => h(
      'div',
      ctx.api.value.getLiveRegionProps(),
      ctx.service.context.get('announcement'),
    )
  },
})

export const XhTabsTrigger = defineComponent({
  name: 'XhTabsTrigger',
  props: {
    value: { type: String, required: true },
    // 缺省交给 connect 回 collection 里查，写死 false 会盖掉数据里的禁用
    disabled: { type: Boolean, default: undefined },
  },
  // 渲染标签按钮；本节点持有焦点时，value 变更重报焦点，卸载时通知列表失焦
  setup(props, { slots }) {
    const ctx = useTabsContext()
    // 本节点持有焦点时，value 变更重报焦点标签，卸载时上报列表失焦
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      // value 没变：不用重报
      if (next === prev)
        return
      const svc = ctx.service
      // 机器还没启动或已停机：不发事件
      if (svc.getStatus() !== 'Started')
        return
      // 只有本标签正持有焦点才重报，免得把焦点标签错记成别的
      if (itemEl.value && svc.scope.getActiveElement() === itemEl.value)
        svc.send({ type: 'TRIGGER.FOCUS', value: next })
    })
    onBeforeUnmount(() => {
      // 机器还没启动或已停机：不发事件
      if (ctx.service.getStatus() !== 'Started')
        return
      // 按「本节点当下正持有焦点」判定，不按 value 比对
      if (itemEl.value && ctx.service.scope.getActiveElement() === itemEl.value)
        ctx.service.send({ type: 'LIST.BLUR' })
    })
    return () => h(
      'button',
      { ...ctx.api.value.getTriggerProps({ value: props.value, disabled: props.disabled }), ref: itemEl },
      slots.default?.(),
    )
  },
})

/**
 * 标签的关闭钮：紧跟在所属 XhTabsTrigger 之后、与它平级，写同一个 value；没塞内容时由皮肤画一枚叉。
 * 对读屏隐藏、不占 Tab 位——键盘用标签上的 Delete / Backspace。closable 关闭时收起。
 */
export const XhTabsCloseTrigger = defineComponent({
  name: 'XhTabsCloseTrigger',
  props: {
    /** 所属标签的 value。 */
    value: { type: String, required: true },
    // 缺省交给 connect 回 collection 里查，与所属标签同一条来路
    disabled: { type: Boolean, default: undefined },
  },
  // 渲染标签的关闭钮
  setup(props, { slots }) {
    const ctx = useTabsContext()
    return () => h(
      'button',
      ctx.api.value.getCloseTriggerProps({ value: props.value, disabled: props.disabled }),
      slots.default?.(),
    )
  },
})

/**
 * 标签拖拽把手。放在标签中，自带 touch-action: none，按下即拖动，不等待激活距离。
 * 对读屏隐藏、也不占 Tab 位；键盘换位由标签上的 Alt + 方向键承担。
 * 整个标签拖动的路径照常可用，把手是叠加的第二个入口。
 */
export const XhTabsTabDragTrigger = defineComponent({
  name: 'XhTabsTabDragTrigger',
  props: {
    /** 所属标签的 value。 */
    value: { type: String, required: true },
  },
  // 渲染标签里的拖拽把手
  setup(props, { slots }) {
    const ctx = useTabsContext()
    return () => h(
      'span',
      ctx.api.value.getTabDragTriggerProps({ value: props.value }),
      slots.default?.(),
    )
  },
})

export const XhTabsContent = defineComponent({
  name: 'XhTabsContent',
  props: {
    value: { type: String, required: true },
  },
  // 渲染面板节点，内容按 connect 判定渲不渲染
  setup(props, { slots }) {
    const ctx = useTabsContext()
    // 面板节点常在；里面的内容按 lazyMount / unmountOnExit 由 connect 判定渲不渲染
    return () => h(
      'div',
      ctx.api.value.getContentProps({ value: props.value }),
      ctx.api.value.isContentMounted(props.value) ? slots.default?.() : undefined,
    )
  },
})

/** 标准结构里各部件对应的组件。 */
const TABS_PARTS = {
  'list': XhTabsList,
  'trigger': XhTabsTrigger,
  'close-trigger': XhTabsCloseTrigger,
  'add-trigger': XhTabsAddTrigger,
  'content': XhTabsContent,
}

/** 标准结构里组合进来的组件：数据里给了图标的标签，图标是一枚 XhIcon。 */
const TABS_INSTANCES = { icon: XhIcon }

/**
 * 未写默认插槽时照 tabsStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 面板内容经 panel 插槽，未写时为空面板。能关的标签后面跟一枚关闭钮，addable 时标签带之后跟一颗新增钮。
 */
function renderDefaultStructure(api: TabsApi, options: Pick<TabsStructureOptions, 'closable' | 'addable'>, panelSlot?: (node: TabsNodeMeta) => VNode[]): VNode[] {
  const nodes = tabsStructure(api, { ...options, slotted: name => name === 'panel' && panelSlot != null })
  return renderStructure(nodes, TABS_PARTS, node =>
    node.slot?.name === 'panel' ? panelSlot?.(node.data as TabsNodeMeta) : undefined, TABS_INSTANCES)
}

// 各组件接受的 props，与 React 同名
export type XhTabsAddTriggerProps = PropsOf<typeof XhTabsAddTrigger>
export type XhTabsCloseTriggerProps = PropsOf<typeof XhTabsCloseTrigger>
export type XhTabsContentProps = PropsOf<typeof XhTabsContent>
export type XhTabsIndicatorProps = PropsOf<typeof XhTabsIndicator>
export type XhTabsListProps = PropsOf<typeof XhTabsList>
export type XhTabsLiveRegionProps = PropsOf<typeof XhTabsLiveRegion>
export type XhTabsNextTriggerProps = PropsOf<typeof XhTabsNextTrigger>
export type XhTabsOverflowTriggerProps = PropsOf<typeof XhTabsOverflowTrigger>
export type XhTabsPrevTriggerProps = PropsOf<typeof XhTabsPrevTrigger>
export type XhTabsRootProps = PropsOf<typeof XhTabsRoot>
export type XhTabsSeparatorProps = PropsOf<typeof XhTabsSeparator>
export type XhTabsTabDragTriggerProps = PropsOf<typeof XhTabsTabDragTrigger>
export type XhTabsTriggerProps = PropsOf<typeof XhTabsTrigger>
