/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, IconRecord, Orientation, Placement, Size, Tone } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { MenubarAnyItemProps, MenubarApi, MenubarContentProps, MenubarGroupProps, MenubarNode, MenubarNodeMeta, MenubarRadioValue, MenubarSchema, MenuNode, MenuSchema, StructureNode } from '@xihan-ui/headless'
import type { ExtractPropTypes, PropType, SetupContext, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import type { MenubarPartRegistry } from './use-menubar'
import { createRuntimeConfig, withoutUndefined } from '@xihan-ui/core'
import { menubarStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps, onBeforeUnmount, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { liveProps } from '../../runtime/live-props'
import { mergePartProps, withoutScopeClass } from '../../runtime/merge-props'
import { XhPortal } from '../../runtime/portal'
import { renderStructure } from '../../runtime/structure'
import { useOverlayExit } from '../../runtime/use-overlay-exit'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { XhIcon } from '../icon/icon'
import { provideMenu, provideMenuItem, useMenuContext } from '../menu/context'
import { MenuDefaultNodes, XhMenuContent, XhMenuItemIcon, XhMenuItemText, XhMenuPositioner } from '../menu/menu'
import { useMenuWithParent, useSubTriggerRelease } from '../menu/use-menu'
import {
  provideMenubar,
  provideMenubarGroup,
  provideMenubarItem,
  provideMenubarMenu,
  provideMenubarSub,
  useMenubarContext,
  useMenubarGroupContext,
  useMenubarItemContext,
  useMenubarMenuContext,
  useMenubarSubContext,
} from './context'
import { useMenubar } from './use-menubar'

type MenubarProps = MenubarSchema['props']

/** 在 ref 回调中把节点按 value 登记进菜单栏取值表，value 变更时迁移到新键，卸载时注销 */
function useMenubarPart(register: MenubarPartRegistry, value: () => string): (el: HTMLElement | null) => void {
  const node = ref<HTMLElement | null>(null)
  watch(value, (next, prev) => {
    // 身份没变：不用迁移登记
    if (next === prev)
      return
    register(prev, null)
    register(next, node.value)
  })
  onBeforeUnmount(() => register(value(), null))
  return (el) => {
    node.value = el
    register(value(), el)
  }
}

/** 默认插槽的载荷：当前展开的菜单项、是否有菜单展开，以及切换展开项的命令。 */
export type MenubarRootSlotProps = Pick<MenubarApi, 'value' | 'open' | 'setValue' | 'checkboxValue' | 'radioValue' | 'setCheckboxValue' | 'setRadioValue'>

/** 代铺条目时可逐槽接管的三个插槽；三个都不写即完全按数据铺。 */
export interface MenubarItemSlots {
  /** 只填条目的文字槽，其余槽照旧由数据铺。 */
  item?: (node: MenubarNodeMeta) => VNode[]
  /** 只接管行首那一格，其余槽照旧由数据铺。 */
  ['item-prefix']?: (node: MenubarNodeMeta) => VNode[]
  /** 只接管行尾那一格（计数、徽标、次级图标），其余槽照旧由数据铺。 */
  ['item-suffix']?: (node: MenubarNodeMeta) => VNode[]
}

/** role=menubar 根节点：trigger 的 roving tabindex 作用域，各菜单浮层也挂在其内。 */
export const XhMenubarRoot = defineComponent({
  name: 'XhMenubarRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    collection: { type: Array as PropType<MenubarNode[]> },
    checkboxValue: { type: Array as PropType<string[]> },
    defaultCheckboxValue: { type: Array as PropType<string[]> },
    radioValue: { type: Object as PropType<MenubarRadioValue> },
    defaultRadioValue: { type: Object as PropType<MenubarRadioValue> },
    value: { type: String as PropType<string | null> },
    defaultValue: { type: String as PropType<string | null> },
    orientation: { type: String as PropType<Orientation> },
    loop: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    disabled: { type: Boolean, default: undefined },
    typeahead: { type: Boolean, default: undefined },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<MenubarProps['translations']> },
  },
  // value-change 携带 { value }、select 携带 { menu, value }，update:value 携带裸值
  emits: {
    'value-change': (_details: PayloadOf<MenubarProps, 'onValueChange'>) => true,
    'item-select': (_details: PayloadOf<MenubarProps, 'onItemSelect'>) => true,
    'checkbox-value-change': (_details: PayloadOf<MenubarProps, 'onCheckboxValueChange'>) => true,
    'radio-value-change': (_details: PayloadOf<MenubarProps, 'onRadioValueChange'>) => true,
    'update:value': (_value: PayloadOf<MenubarProps, 'onValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    'default'?: (props: MenubarRootSlotProps) => VNode[]
    /** 只填条目的文字槽，标记位、副文本与快捷键照旧由数据铺 */
    'item'?: (node: MenubarNodeMeta) => VNode[]
    /** 只接管行首那一格，其余槽照旧由数据铺 */
    'item-prefix'?: (node: MenubarNodeMeta) => VNode[]
    /** 只接管行尾那一格（计数、徽标、次级图标），其余槽照旧由数据铺 */
    'item-suffix'?: (node: MenubarNodeMeta) => VNode[]
  }>,
  // 先把 emits 接成机器回调，建好菜单栏上下文并下发；渲染根节点时有默认插槽就把展开项与勾选状态交给它，没有则按标准结构铺整套
  setup(props, { slots, emit }) {
    const notifyValue: MenubarProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyItemSelect: MenubarProps['onItemSelect'] = details => emit('item-select', details)
    useFieldsetDisabled()
    const ctx = useMenubar(
      withXhConfig('menubar', props) as MenubarProps,
      notifyValue,
      notifyItemSelect,
      details => emit('checkbox-value-change', details),
      details => emit('radio-value-change', details),
    )
    provideMenubar(ctx)
    return () => h('div', {
      ...ctx.api.value.getRootProps(),
      ref: (el: unknown) => { ctx.rootRef.value = el as HTMLElement },
    }, slots.default
      ? slots.default({
          value: ctx.api.value.value,
          open: ctx.api.value.open,
          setValue: ctx.api.value.setValue,
          checkboxValue: ctx.api.value.checkboxValue,
          radioValue: ctx.api.value.radioValue,
          setCheckboxValue: ctx.api.value.setCheckboxValue,
          setRadioValue: ctx.api.value.setRadioValue,
        })
      : renderDefaultStructure(ctx.api.value, { 'item': slots.item, 'item-prefix': slots['item-prefix'], 'item-suffix': slots['item-suffix'] }))
  },
})

export const XhMenubarTrigger = defineComponent({
  name: 'XhMenubarTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    // 缺省交给 connect 回 collection 里查，写死 false 会盖掉数据里的禁用
    disabled: { type: Boolean, default: undefined },
    /** 借用作者的子节点作为触发器，不再渲染自己的包裹元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 登记入口节点；入口持有焦点时 value 变了要重报，卸载时上报菜单栏失焦；渲染 button，asChild 时合到作者的子节点上
  setup(props, { slots, attrs }) {
    const ctx = useMenubarContext()
    // trigger 同时作为定位锚点与焦点归还目标
    const setEl = useMenubarPart(ctx.registerTrigger, () => props.value)
    // 本入口持有焦点时，value 变更重报焦点入口，卸载时上报菜单栏失焦
    const triggerEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      // value 没变：不用重报
      if (next === prev)
        return
      const { service } = ctx
      // 根机器已停机：不再送事件
      if (service.getStatus() !== 'Started')
        return
      // 只有本入口此刻持有焦点才按新 value 重报入口焦点，并带上禁用声明
      if (triggerEl.value && service.scope.getActiveElement() === triggerEl.value)
        service.send({ type: 'TRIGGER.FOCUS', value: next, disabled: props.disabled })
    })
    onBeforeUnmount(() => {
      const { service } = ctx
      // 整条栏一起卸载时根部件先停机，此刻送事件会在 dev 下抛
      if (service.getStatus() !== 'Started')
        return
      // 按「本入口当下正持有焦点」判定，不按 value 比对
      if (triggerEl.value && service.scope.getActiveElement() === triggerEl.value)
        service.send({ type: 'MENUBAR.BLUR' })
    })
    return () => {
      const part = mergePartProps({
        ...ctx.api.value.getTriggerProps({ value: props.value, disabled: props.disabled }),
        ref: (el: unknown) => {
          triggerEl.value = el as HTMLElement | null
          setEl(el as HTMLElement | null)
        },
      }, attrs)
      const children = slots.default?.()
      // asChild：把触发器属性合到作者的节点上，不再自己渲染包裹元素
      if (props.asChild)
        return mergeIntoChild(children, part, 'menubar')
      return h('button', part, children)
    }
  },
})

export const XhMenubarPositioner = defineComponent({
  name: 'XhMenubarPositioner',
  props: {
    value: { type: String, required: true },
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 向内部 content 提供本菜单的身份与回写口；登记定位层节点；把定位层搬到 portal 落点并挂自绘滚动条
  setup(props, { slots, attrs }) {
    const ctx = useMenubarContext()
    const menu = computed<MenubarContentProps>(() => ({ value: props.value }))
    // 供内部 content 继承 value，并把它的内容节点写回来给自绘条
    const contentRef = ref<HTMLElement | null>(null)
    const visible = ref(false)
    provideMenubarMenu({ menu, contentRef, visible })
    const setEl = useMenubarPart(ctx.registerPositioner, () => props.value)
    // 这张菜单的条目列表的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner；
    // 一张菜单一套，浮层里的条子走 4px 档
    const bars = useOverlayScrollbars({ present: () => visible.value, scrollable: () => contentRef.value, props: { size: 'sm' } })
    // 每张菜单各搬各的定位层到 portal 落点，逃开祖先的层叠上下文
    // 关着的菜单不建视觉桥：菜单栏上每一项各有一个定位层，几项就是几台挂在祖先链上的观察
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.rootRef, present: visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(menu.value), attrs),
        ref: (el: unknown) => setEl(el as HTMLElement | null),
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

export const XhMenubarContent = defineComponent({
  name: 'XhMenubarContent',
  props: {
    // 缺省时沿用外层 positioner 提供的身份，无 positioner 时必填
    value: { type: String },
  },
  // 渲染菜单内容：身份取自身 value 或外层 positioner；收起跟着退场闸门走，呈现状态上报机器并回写给 positioner
  setup(props, { slots }) {
    const ctx = useMenubarContext()
    const inherited = useMenubarMenuContext()
    // 既没写 value 又不在 positioner 里：不知道属于哪张菜单，报错
    if (props.value == null && !inherited)
      throw new Error('[xh] XhMenubarContent 必须写在 XhMenubarPositioner 内，或自带 value')
    const menu = computed<MenubarContentProps>(() => ({ value: props.value ?? inherited!.menu.value.value }))
    const setEl = useMenubarPart(ctx.registerContent, () => menu.value.value)
    // 一个菜单一份退场闸门：它们各开各的、动画各跑各的，一份管不过来。
    // 开合判据直接取 connect 这一帧的产出，不另起一套——两边各判一次迟早会说岔
    const contentRef = ref<HTMLElement | null>(null)
    let presence: PresenceHandle | null = null
    let presenceValue: string | null = null
    // 上报退场闸门的呈现事件：机器已启动就当场送，否则排到微任务再送
    const sendPresence = (event: MenubarSchema['event']): void => {
      // 微任务里再确认一次，机器仍未运行就丢弃
      const deliver = (): void => {
        // 机器仍在运行才送；已停机就丢弃
        if (ctx.service.getStatus() === 'Started')
          ctx.service.send(event)
      }
      // 机器已在运行：当场送；否则排到微任务
      if (ctx.service.getStatus() === 'Started')
        deliver()
      else
        queueMicrotask(deliver)
    }
    const visible = useOverlayExit({
      config: typeof document === 'undefined' ? null : createRuntimeConfig(),
      isOpen: () => (ctx.api.value.getContentProps(menu.value)).hidden !== true,
      contentRef,
      // 记下最近一次的呈现句柄与所属菜单，再按变化上报机器
      onPresence: (next) => {
        const previous = presence
        const previousValue = presenceValue
        presence = next
        presenceValue = next ? menu.value.value : null
        // 呈现中：登记当前菜单的句柄；呈现撤掉而之前登记过：按上一次的菜单 value 注销
        if (next)
          sendPresence({ type: 'PRESENCE.SET', value: presenceValue!, presence: next, connected: true })
        else if (previous && previousValue != null)
          sendPresence({ type: 'PRESENCE.SET', value: previousValue, presence: previous, connected: false })
      },
    })
    // 呈现与否同步写回外层 positioner：同一轮刷新里它就按新值建桥或撤桥
    if (inherited) {
      watch(visible, (next) => {
        inherited.visible.value = next
      }, { flush: 'sync', immediate: true })
      onBeforeUnmount(() => {
        inherited.visible.value = false
      })
    }
    return () => h('div', {
      ...ctx.api.value.getContentProps(menu.value),
      // 收起跟着闸门走：皮肤刻意没给 content 补 [hidden]{display:none}（补了退场就一帧都
      // 播不出来），所以真正的收起落成内联 display
      hidden: !visible.value || undefined,
      style: visible.value ? undefined : { display: 'none' },
      // 记下 content 节点并登记，同时回写给外层 positioner 配自绘条
      ref: (el: unknown) => {
        contentRef.value = el as HTMLElement | null
        setEl(el as HTMLElement | null)
        // 写回给外层 positioner：它按这个节点配自绘条
        if (inherited)
          inherited.contentRef.value = el as HTMLElement | null
      },
    }, slots.default?.())
  },
})

export const XhMenubarGroup = defineComponent({
  name: 'XhMenubarGroup',
  props: {
    value: { type: String, required: true },
  },
  // 把组标识放进上下文，渲染成分组容器
  setup(props, { slots }) {
    const ctx = useMenubarContext()
    const group = computed<MenubarGroupProps>(() => ({ value: props.value }))
    provideMenubarGroup({ group })
    return () => h('div', ctx.api.value.getGroupProps(group.value), slots.default?.())
  },
})

export const XhMenubarRadioGroup = defineComponent({
  name: 'XhMenubarRadioGroup',
  props: {
    value: { type: String, required: true },
  },
  // 把组标识放进上下文，渲染成单选分组容器（多带 data-value）
  setup(props, { slots }) {
    const ctx = useMenubarContext()
    const group = computed<MenubarGroupProps>(() => ({ value: props.value }))
    provideMenubarGroup({ group })
    return () => h('div', ctx.api.value.getRadioGroupProps(group.value), slots.default?.())
  },
})

export const XhMenubarGroupLabel = defineComponent({
  name: 'XhMenubarGroupLabel',
  // 取所属分组的标识，渲染成分组标题
  setup(_, { slots }) {
    const ctx = useMenubarContext()
    const { group } = useMenubarGroupContext()
    return () => h('span', ctx.api.value.getGroupLabelProps(group.value), slots.default?.())
  },
})

/** 普通、勾选与单选三种条目共用的 props。 */
const menubarItemProps = {
  value: { type: String, required: true },
  disabled: { type: Boolean, default: undefined },
  closeOnSelect: { type: Boolean, default: undefined },
} as const

/** 普通、勾选与单选三种条目共用的 setup，只在 kind 上不同。 */
function menubarItemSetup(kind: 'item' | 'checkbox' | 'radio'): (props: Readonly<ExtractPropTypes<typeof menubarItemProps>>, ctx: Pick<SetupContext, 'slots'>) => () => VNode {
  return (props, { slots }) => {
    const ctx = useMenubarContext()
    const radioGroup = kind === 'radio' ? useMenubarGroupContext() : null
    const item = computed<MenubarAnyItemProps>(() => kind === 'radio'
      ? { value: props.value, disabled: props.disabled, closeOnSelect: props.closeOnSelect, kind, group: radioGroup!.group.value.value }
      : kind === 'checkbox'
        ? { value: props.value, disabled: props.disabled, closeOnSelect: props.closeOnSelect, kind }
        : { value: props.value, disabled: props.disabled, kind })
    provideMenubarItem({ item })
    // 本条目持有焦点时，value 变更重报焦点条目，卸载时上报焦点丢失
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      // value 没变：不用重报
      if (next === prev)
        return
      const { service } = ctx
      // 根机器已停机：不再送事件
      if (service.getStatus() !== 'Started')
        return
      // 只有本节点此刻持有焦点才按新 value 重报，别的条目的焦点不受影响
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.FOCUS', value: next })
    })
    onBeforeUnmount(() => {
      const { service } = ctx
      // 整组一起卸载时根部件先停机，此刻送事件会在 dev 下抛
      if (service.getStatus() !== 'Started')
        return
      // 按「本节点当下正持有焦点」判定，不按 value 比对
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.LOST' })
    })
    return () => {
      const declaration = item.value
      const part = declaration.kind === 'checkbox'
        ? ctx.api.value.getCheckboxItemProps(declaration)
        : declaration.kind === 'radio'
          ? ctx.api.value.getRadioItemProps(declaration)
          : ctx.api.value.getItemProps(declaration)
      return h('div', { ...part, ref: itemEl }, slots.default?.())
    }
  }
}

export const XhMenubarItem = defineComponent({ name: 'XhMenubarItem', props: menubarItemProps, setup: menubarItemSetup('item') })
export const XhMenubarCheckboxItem = defineComponent({ name: 'XhMenubarCheckboxItem', props: menubarItemProps, setup: menubarItemSetup('checkbox') })
export const XhMenubarRadioItem = defineComponent({ name: 'XhMenubarRadioItem', props: menubarItemProps, setup: menubarItemSetup('radio') })

export const XhMenubarItemText = defineComponent({
  name: 'XhMenubarItemText',
  // 取所属条目的声明，渲染成条目文字格
  setup(_, { slots }) {
    const ctx = useMenubarContext()
    const { item } = useMenubarItemContext()
    return () => h('span', ctx.api.value.getItemTextProps(item.value), slots.default?.())
  },
})

export const XhMenubarItemIndicator = defineComponent({
  name: 'XhMenubarItemIndicator',
  // 取所属条目的声明，渲染成选中对号格
  setup(_, { slots }) {
    const ctx = useMenubarContext()
    const { item } = useMenubarItemContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(item.value), slots.default?.())
  },
})

/** 条目中的副文本，排在文字下一行 */
export const XhMenubarItemDescription = defineComponent({
  name: 'XhMenubarItemDescription',
  // 取所属条目的声明，渲染成说明格
  setup(_, { slots }) {
    const ctx = useMenubarContext()
    const { item } = useMenubarItemContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(item.value), slots.default?.())
  },
})

/** 条目文字之前的图标格；装饰态，读屏从条目文字取意 */
export const XhMenubarItemIcon = defineComponent({
  name: 'XhMenubarItemIcon',
  // 取所属条目的声明，渲染成行首图标格
  setup(_, { slots }) {
    const ctx = useMenubarContext()
    const { item } = useMenubarItemContext()
    return () => h('span', ctx.api.value.getItemIconProps(item.value), slots.default?.())
  },
})

/** 条目中的快捷键提示，贴行尾；纯装饰，读屏从条目文字取意 */
export const XhMenubarItemShortcut = defineComponent({
  name: 'XhMenubarItemShortcut',
  // 取所属条目的声明，渲染成快捷键提示格
  setup(_, { slots }) {
    const ctx = useMenubarContext()
    const { item } = useMenubarItemContext()
    return () => h('span', ctx.api.value.getItemShortcutProps(item.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标、次级图标）；家族只管落位，不规定字号与颜色 */
export const XhMenubarItemSuffix = defineComponent({
  name: 'XhMenubarItemSuffix',
  // 取所属条目的声明，渲染成行尾格
  setup(_, { slots }) {
    const ctx = useMenubarContext()
    const { item } = useMenubarItemContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(item.value), slots.default?.())
  },
})

/** 指向本菜单锚点的箭头，纯装饰；须写在同一菜单的 positioner 中 */
export const XhMenubarArrow = defineComponent({
  name: 'XhMenubarArrow',
  // 取外层 positioner 提供的所属菜单，渲染箭头
  setup() {
    const ctx = useMenubarContext()
    const menu = useMenubarMenuContext()
    // 不在 positioner 里：不知道指向哪张菜单，报错
    if (!menu)
      throw new Error('[xh] XhMenubarArrow 必须用在 XhMenubarPositioner 内')
    return () => h('div', ctx.api.value.getArrowProps(menu.menu.value))
  },
})

export const XhMenubarSeparator = defineComponent({
  name: 'XhMenubarSeparator',
  // 渲染分隔线
  setup() {
    const ctx = useMenubarContext()
    return () => h('div', ctx.api.value.getSeparatorProps())
  },
})

/** XhMenubarSub 默认插槽得到的载荷。 */
export interface MenubarSubSlotProps {
  open: boolean
  setOpen: (next: boolean) => void
}

export const XhMenubarSub = defineComponent({
  name: 'XhMenubarSub',
  // 本身不渲染节点，作为组合节点收到的 submenu 等标记无处可落
  inheritAttrs: false,
  props: {
    /** 它在所属菜单中的条目身份。 */
    value: { type: String, required: true },
    /** 按数据铺设时触发条目的文字；缺省取所属菜单 items 里这一条的 label。 */
    label: { type: String },
    /** 按数据铺设时触发条目的图标；缺省取所属菜单 items 里这一条的 icon。 */
    icon: { type: Object as PropType<IconRecord> },
    disabled: { type: Boolean, default: undefined },
    /** 子层的条目数据：显示文本与禁用的事实源，按数据铺子层时由默认树代填。 */
    collection: { type: Array as PropType<MenuNode[]> },
    checkboxValue: { type: Array as PropType<string[]> },
    defaultCheckboxValue: { type: Array as PropType<string[]> },
    radioValue: { type: Object as PropType<MenubarRadioValue> },
    defaultRadioValue: { type: Object as PropType<MenubarRadioValue> },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    loop: { type: Boolean, default: undefined },
    openOnHover: { type: Boolean, default: undefined },
    openDelay: { type: Number },
    closeDelay: { type: Number },
    /** 文字方向；默认继承父层。子层被迁移到浮层落点，无法继承父层的方向。 */
    dir: { type: String as PropType<Direction> },
    /** 语气；默认继承父层。子层是浮层落点下的同级节点，CSS 私有槽无法继承。 */
    tone: { type: String as PropType<Tone> },
    /** 尺寸；默认继承父层，理由同 tone。 */
    size: { type: String as PropType<Size> },
  },
  emits: {
    'checkbox-value-change': (_details: PayloadOf<MenuSchema['props'], 'onCheckboxValueChange'>) => true,
    'radio-value-change': (_details: PayloadOf<MenuSchema['props'], 'onRadioValueChange'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: MenubarSubSlotProps) => VNode[]
  }>,
  // 起一台子菜单模式的机器覆盖本子树的菜单上下文；所属菜单收起时本层跟着收；没写默认插槽就铺子层的标准结构
  setup(props, { slots, emit }) {
    const parent = useMenubarContext()
    const owner = useMenubarMenuContext()
    // 不在 positioner 里：不知道属于哪张菜单，报错
    if (!owner)
      throw new Error('[xh] MenubarSub 必须用在 XhMenubarPositioner 内')
    // 子层跑的是一台子菜单模式的 menu 机器：菜单栏那台是单机器单锚点，装不下第二层
    const sub = useMenuWithParent(
      // 子层的 props 按 getter 现取：宿主换数据（子层的 collection、勾选与单选值）时子机器跟着变
      liveProps(() => ({
        ...props,
        submenu: true,
        dir: props.dir ?? parent.service.prop('dir'),
        tone: props.tone ?? parent.service.prop('tone'),
        size: props.size ?? parent.service.prop('size'),
        // 菜单栏的子菜单与下拉同一种上限：只按可用高度封顶
        fitAvailableHeight: true,
      })),
      undefined,
      parent.tree,
      details => emit('checkbox-value-change', details),
      details => emit('radio-value-change', details),
    )
    // 子树内的 XhMenu 系部件都归子机器
    provideMenu(sub)
    provideMenubarSub({ parent, value: props.value, disabled: props.disabled })
    // 所属那张菜单收起时本层跟着收，层层传导
    watch(() => parent.api.value.isOpen(owner.menu.value.value), (open) => {
      // 所属那张菜单已经收起：把本层也收掉
      if (!open)
        sub.api.value.setOpen(false)
    })
    return () => slots.default
      ? slots.default({ open: sub.api.value.open, setOpen: sub.api.value.setOpen })
      : renderSubLayer(props.label ?? parent.api.value.collection.find(menu => menu.value === owner.menu.value.value)?.items.find(node => node.value === props.value)?.label ?? props.value, props.icon ?? parent.api.value.collection.find(menu => menu.value === owner.menu.value.value)?.items.find(node => node.value === props.value)?.icon ?? null)
  },
})

export const XhMenubarSubTrigger = defineComponent({
  name: 'XhMenubarSubTrigger',
  // 触发条目既是所属菜单里的一条，又是子层的触发器：两份属性按子先父后合并，并作为子菜单的定位锚点
  setup(_, { slots }) {
    const handle = useMenubarSubContext()
    const sub = useMenuContext()
    // 入口里的图标与文字部件归子菜单那台机器，身份是这一条
    provideMenuItem({ item: computed(() => ({ value: handle.value, disabled: handle.disabled })) })
    useSubTriggerRelease(handle.parent.service, () => handle.parent.service.context.get('focusedItem') === handle.value)
    return () => h('div', {
      // 合并序=子先父后：父层的 data-scope/data-part 胜出，菜单栏的方向键与选中照常认它。
      // 反过来写会让节点带上 data-scope="menu"，菜单栏按自己的 scope 查条目就一条都找不到
      // 子层的挂载类让给父层：节点只认父层那一个 scope，两个挂载类都挂着，菜单条目的皮肤也会落到它身上
      ...mergeProps(
        withoutScopeClass(sub.api.value.getSubmenuTriggerProps({ value: handle.value, disabled: handle.disabled })),
        // 父层没给的键不盖掉子层给的：子层的 data-state、aria-expanded 等照留
        withoutUndefined(handle.parent.api.value.getItemProps({ value: handle.value, disabled: handle.disabled })),
      ),
      // 子菜单的定位锚点就是这一条
      ref: (el: unknown) => {
        sub.triggerRef.value = el as HTMLElement
      },
    }, slots.default?.())
  },
})

/** 子菜单不写插槽时那一层：触发条目、定位层与按本层 collection 铺的条目；子层不经菜单栏上的条目插槽。 */
function renderSubLayer(label: string, icon: IconRecord | null): VNode[] {
  return [
    // 入口与普通条目一样：图标在 item-icon（写了才铺）、文字在 item-text
    h(XhMenubarSubTrigger, null, () => [
      ...(icon ? [h(XhMenuItemIcon, null, () => [h(XhIcon, { icon })])] : []),
      h(XhMenuItemText, null, () => [label]),
    ]),
    h(XhMenuPositioner, null, () => [h(XhMenuContent, null, () => [h(MenuDefaultNodes)])]),
  ]
}

/** 所属那张菜单里按数据铺的条目元信息。 */
function ownItems(ctx: ReturnType<typeof useMenubarContext>, owner: ReturnType<typeof useMenubarMenuContext>): readonly MenubarNodeMeta[] {
  const menu = owner?.menu.value.value
  return ctx.api.value.collection.find(node => node.value === menu)?.items ?? []
}

/** 按数据铺的条目：kind 取所属菜单 items 里这一条，勾选与单选条目各用自己的部件组件。 */
const MenubarStructureItem = /* @__PURE__ */ defineComponent({
  name: 'MenubarStructureItem',
  props: {
    value: { type: String, required: true },
  },
  // 按所属菜单里记的 kind 选勾选、单选或普通条目部件，并带上 closeOnSelect
  setup(props, { slots }) {
    const ctx = useMenubarContext()
    const owner = useMenubarMenuContext()
    return () => {
      const meta = ownItems(ctx, owner).find(node => node.value === props.value)
      const Item = meta?.kind === 'checkbox' ? XhMenubarCheckboxItem : meta?.kind === 'radio' ? XhMenubarRadioItem : XhMenubarItem
      return h(Item, { value: props.value, closeOnSelect: meta?.closeOnSelect }, slots)
    }
  },
})

/** 按数据铺的分组：组里有单选条目时是单选组。 */
const MenubarStructureGroup = /* @__PURE__ */ defineComponent({
  name: 'MenubarStructureGroup',
  props: {
    value: { type: String, required: true },
  },
  // 所属菜单里有单选条目就用单选分组，否则用普通分组
  setup(props, { slots }) {
    const ctx = useMenubarContext()
    const owner = useMenubarMenuContext()
    return () => {
      const radio = ownItems(ctx, owner).some(node => node.kind === 'radio' && node.group === props.value)
      return h(radio ? XhMenubarRadioGroup : XhMenubarGroup, { value: props.value }, slots)
    }
  },
})

/** 标准结构里各部件对应的组件。 */
const MENUBAR_PARTS = {
  'trigger': XhMenubarTrigger,
  'positioner': XhMenubarPositioner,
  'content': XhMenubarContent,
  'item': MenubarStructureItem,
  'item-icon': XhMenubarItemIcon,
  'item-text': XhMenubarItemText,
  'item-indicator': XhMenubarItemIndicator,
  'item-description': XhMenubarItemDescription,
  'item-shortcut': XhMenubarItemShortcut,
  'item-suffix': XhMenubarItemSuffix,
  'separator': XhMenubarSeparator,
  'group': MenubarStructureGroup,
  'group-label': XhMenubarGroupLabel,
}

/** 结构里组合进来的组件：带 children 的条目是嵌套的子菜单。 */
const MENUBAR_INSTANCES = { menu: XhMenubarSub, icon: XhIcon }

/**
 * 未写默认插槽时照 menubarStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 入口按钮的文字取入口的 label；条目文字、行首、行尾可由 item 系插槽逐槽接管，其余照数据铺。
 */
function renderDefaultStructure(api: MenubarApi, itemSlots: MenubarItemSlots): VNode[] {
  const nodes = menubarStructure(api, { slotted: name => itemSlots[name as keyof MenubarItemSlots] != null })
  return renderStructure(nodes, MENUBAR_PARTS, (node: StructureNode) => {
    const name = node.slot?.name
    // 不是三个可接管的槽名：交回默认铺法
    if (name !== 'item' && name !== 'item-prefix' && name !== 'item-suffix')
      return undefined
    const meta = node.data as MenubarNodeMeta | undefined
    return meta ? itemSlots[name]?.(meta) : undefined
  }, MENUBAR_INSTANCES)
}

// 各组件接受的 props，与 React 同名
export type XhMenubarArrowProps = PropsOf<typeof XhMenubarArrow>
export type XhMenubarCheckboxItemProps = PropsOf<typeof XhMenubarCheckboxItem>
export type XhMenubarContentProps = PropsOf<typeof XhMenubarContent>
export type XhMenubarGroupProps = PropsOf<typeof XhMenubarGroup>
export type XhMenubarGroupLabelProps = PropsOf<typeof XhMenubarGroupLabel>
export type XhMenubarItemProps = PropsOf<typeof XhMenubarItem>
export type XhMenubarItemDescriptionProps = PropsOf<typeof XhMenubarItemDescription>
export type XhMenubarItemIconProps = PropsOf<typeof XhMenubarItemIcon>
export type XhMenubarItemIndicatorProps = PropsOf<typeof XhMenubarItemIndicator>
export type XhMenubarItemShortcutProps = PropsOf<typeof XhMenubarItemShortcut>
export type XhMenubarItemSuffixProps = PropsOf<typeof XhMenubarItemSuffix>
export type XhMenubarItemTextProps = PropsOf<typeof XhMenubarItemText>
export type XhMenubarPositionerProps = PropsOf<typeof XhMenubarPositioner>
export type XhMenubarRadioGroupProps = PropsOf<typeof XhMenubarRadioGroup>
export type XhMenubarRadioItemProps = PropsOf<typeof XhMenubarRadioItem>
export type XhMenubarRootProps = PropsOf<typeof XhMenubarRoot>
export type XhMenubarSeparatorProps = PropsOf<typeof XhMenubarSeparator>
export type XhMenubarSubProps = PropsOf<typeof XhMenubarSub>
export type XhMenubarSubTriggerProps = PropsOf<typeof XhMenubarSubTrigger>
export type XhMenubarTriggerProps = PropsOf<typeof XhMenubarTrigger>
