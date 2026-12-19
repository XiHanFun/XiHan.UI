/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, IconRecord, Placement, Size, Tone } from '@xihan-ui/core'
import type { ContextMenuAnyItemProps, ContextMenuApi, ContextMenuGroupProps, ContextMenuNode, ContextMenuNodeMeta, ContextMenuRadioValue, ContextMenuSchema, MenuApi, MenuNode, MenuSchema, StructureNode } from '@xihan-ui/headless'
import type { ExtractPropTypes, PropType, SetupContext, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { mergeProps, withoutUndefined } from '@xihan-ui/core'
import { contextMenuStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps as mergeVueProps, onBeforeUnmount, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { liveProps } from '../../runtime/live-props'
import { mergePartProps, withoutScopeClass } from '../../runtime/merge-props'
import { XhPortal } from '../../runtime/portal'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { XhIcon } from '../icon/icon'
import { provideMenu, provideMenuItem, useMenuContext } from '../menu/context'
import { MenuDefaultNodes, XhMenuContent, XhMenuItemIcon, XhMenuItemText, XhMenuPositioner } from '../menu/menu'
import { useMenuWithParent, useSubTriggerRelease } from '../menu/use-menu'
import {
  provideContextMenu,
  provideContextMenuGroup,
  provideContextMenuItem,
  provideContextMenuSub,
  useContextMenuContext,
  useContextMenuGroupContext,
  useContextMenuItemContext,
  useContextMenuSubContext,
} from './context'
import { useContextMenu } from './use-context-menu'

type ContextMenuProps = ContextMenuSchema['props']

/** 默认插槽的载荷：上下文菜单的展开态与锚点坐标，以及开合、按坐标展开的命令。 */
export type ContextMenuRootSlotProps = Pick<ContextMenuApi, 'open' | 'point' | 'setOpen' | 'openAt' | 'checkboxValue' | 'radioValue' | 'setCheckboxValue' | 'setRadioValue'>

/** 子菜单默认插槽的载荷：该层子菜单自己的展开态与开合命令。 */
export type ContextMenuSubSlotProps = Pick<MenuApi, 'open' | 'setOpen'>

/** 代铺条目时可逐槽接管的三个插槽；三个都不写即完全按数据铺。 */
export interface ContextMenuItemSlots {
  /** 只填条目的文字槽，其余槽照旧由数据铺。 */
  item?: (node: ContextMenuNodeMeta) => VNode[]
  /** 只接管行首那一格，其余槽照旧由数据铺。 */
  ['item-prefix']?: (node: ContextMenuNodeMeta) => VNode[]
  /** 只接管行尾那一格（计数、徽标、次级图标），其余槽照旧由数据铺。 */
  ['item-suffix']?: (node: ContextMenuNodeMeta) => VNode[]
}

export const XhContextMenuRoot = defineComponent({
  name: 'XhContextMenuRoot',
  // 缺省值由 connect 与机器给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    collection: { type: Array as PropType<ContextMenuNode[]> },
    checkboxValue: { type: Array as PropType<string[]> },
    defaultCheckboxValue: { type: Array as PropType<string[]> },
    radioValue: { type: Object as PropType<ContextMenuRadioValue> },
    defaultRadioValue: { type: Object as PropType<ContextMenuRadioValue> },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    loop: { type: Boolean, default: undefined },
    typeahead: { type: Boolean, default: undefined },
    /** 第一次展开时才挂载 content 里的条目，默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的条目，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<ContextMenuProps['translations']> },
    dir: { type: String as PropType<Direction> },
    longPressDelay: { type: Number },
    /** 整张菜单禁用：不再展开，浏览器自己的右键菜单照常出现。 */
    disabled: { type: Boolean, default: undefined },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
  },
  // open-change 携带 { open }、select 携带 { value }，update:open 携带裸布尔
  emits: {
    'open-change': (_details: PayloadOf<ContextMenuProps, 'onOpenChange'>) => true,
    'item-select': (_details: PayloadOf<ContextMenuProps, 'onItemSelect'>) => true,
    'checkbox-value-change': (_details: PayloadOf<ContextMenuProps, 'onCheckboxValueChange'>) => true,
    'radio-value-change': (_details: PayloadOf<ContextMenuProps, 'onRadioValueChange'>) => true,
    'update:open': (_open: PayloadOf<ContextMenuProps, 'onOpenChange'>['open']) => true,
  },
  slots: Object as SlotsType<{
    'default'?: (props: ContextMenuRootSlotProps) => VNode[]
    'trigger'?: () => VNode[]
    /** 只填条目的文字槽，标记位、副文本与快捷键照旧由数据铺 */
    'item'?: (node: ContextMenuNodeMeta) => VNode[]
    /** 只接管行首那一格，其余槽照旧由数据铺 */
    'item-prefix'?: (node: ContextMenuNodeMeta) => VNode[]
    /** 只接管行尾那一格（计数、徽标、次级图标），其余槽照旧由数据铺 */
    'item-suffix'?: (node: ContextMenuNodeMeta) => VNode[]
  }>,
  // 按顺序：把机器事件转成 Vue 事件、跟随 fieldset 禁用、启动机器并提供上下文、暴露命令式句柄，最后返回渲染函数
  setup(props, { slots, emit, expose }) {
    // 同时发 open-change（带详情）与 update:open（裸布尔，供 v-model:open）
    const notifyOpen: ContextMenuProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    const notifyItemSelect: ContextMenuProps['onItemSelect'] = details => emit('item-select', details)
    useFieldsetDisabled()
    const ctx = useContextMenu(
      withXhConfig('context-menu', props) as ContextMenuProps,
      notifyOpen,
      notifyItemSelect,
      details => emit('checkbox-value-change', details),
      details => emit('radio-value-change', details),
    )
    provideContextMenu(ctx)
    // 菜单钉在坐标上，坐标只能由 openAt 交进来。默认插槽那条路从载荷里拿，
    // 只交 collection 的那条路没有载荷，所以同一组命令也从实例上暴露一份。
    expose({
      openAt: (x: number, y: number) => ctx.api.value.openAt(x, y),
      setOpen: (open: boolean) => ctx.api.value.setOpen(open),
      // 实例上读当前是否展开
      get open() {
        return ctx.api.value.open
      },
      // 实例上读最近一次右键的光标坐标
      get point() {
        return ctx.api.value.point
      },
    })
    // 作者写了默认插槽就交出状态与命令；没写则按标准结构铺
    return () => h(
      'div',
      ctx.api.value.getRootProps(),
      slots.default
        ? slots.default({
            open: ctx.api.value.open,
            point: ctx.api.value.point,
            setOpen: ctx.api.value.setOpen,
            openAt: ctx.api.value.openAt,
            checkboxValue: ctx.api.value.checkboxValue,
            radioValue: ctx.api.value.radioValue,
            setCheckboxValue: ctx.api.value.setCheckboxValue,
            setRadioValue: ctx.api.value.setRadioValue,
          })
        : renderDefaultStructure(ctx.api.value, slots.trigger, { 'item': slots.item, 'item-prefix': slots['item-prefix'], 'item-suffix': slots['item-suffix'] }),
    )
  },
})

export const XhContextMenuTrigger = defineComponent({
  name: 'XhContextMenuTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    /** 借用作者的子节点作为触发器，不再渲染自己的包裹元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 触发区：属性来自 connect，作者的直通属性合并在后
  setup(props, { slots, attrs }) {
    const ctx = useContextMenuContext()
    // 触发区渲染为 div，语义由 connect 打上的 ARIA 属性给出
    return () => {
      const part = mergePartProps({
        ...ctx.api.value.getTriggerProps(),
        ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
      }, attrs)
      const children = slots.default?.()
      // asChild：把触发器属性合到作者的节点上，不再自己渲染包裹元素
      if (props.asChild)
        return mergeIntoChild(children, part, 'context-menu')
      return h('div', part, children)
    }
  },
})

export const XhContextMenuPositioner = defineComponent({
  name: 'XhContextMenuPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 把定位层搬到 portal 落点渲染，并接上条目列表的自绘滚动条
  setup(props, { slots, attrs }) {
    const ctx = useContextMenuContext()
    // 条目列表的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner
    // 浮层里的条子走 4px 档
    const bars = useOverlayScrollbars({ present: () => ctx.visible.value, scrollable: () => ctx.contentRef.value, props: { size: 'sm' } })
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.triggerRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeVueProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

export const XhContextMenuContent = defineComponent({
  name: 'XhContextMenuContent',
  // 菜单内容面：收起时隐藏节点但不卸载，条目挂不挂载由 headless 判
  setup(_, { slots }) {
    const ctx = useContextMenuContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
      // content 节点常驻；里面的条目挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处
    }, ctx.api.value.isContentMounted(ctx.visible.value) ? slots.default?.() : undefined)
  },
})

export const XhContextMenuGroup = defineComponent({
  name: 'XhContextMenuGroup',
  props: {
    value: { type: String, required: true },
  },
  // 渲染普通分组容器，并把分组声明提供给组内标题
  setup(props, { slots }) {
    const ctx = useContextMenuContext()
    const group = computed<ContextMenuGroupProps>(() => ({ value: props.value }))
    provideContextMenuGroup({ group })
    return () => h('div', ctx.api.value.getGroupProps(group.value), slots.default?.())
  },
})

export const XhContextMenuRadioGroup = defineComponent({
  name: 'XhContextMenuRadioGroup',
  props: {
    value: { type: String, required: true },
  },
  // 渲染单选分组容器：属性里带分组 value，组内单选条目靠它判断归属
  setup(props, { slots }) {
    const ctx = useContextMenuContext()
    const group = computed<ContextMenuGroupProps>(() => ({ value: props.value }))
    provideContextMenuGroup({ group })
    return () => h('div', ctx.api.value.getRadioGroupProps(group.value), slots.default?.())
  },
})

export const XhContextMenuGroupLabel = defineComponent({
  name: 'XhContextMenuGroupLabel',
  // 渲染分组标题，id 被所在分组的 aria-labelledby 引用
  setup(_, { slots }) {
    const ctx = useContextMenuContext()
    const { group } = useContextMenuGroupContext()
    return () => h('span', ctx.api.value.getGroupLabelProps(group.value), slots.default?.())
  },
})

/** 普通、勾选与单选三种条目共用的 props。 */
const contextMenuItemProps = {
  value: { type: String, required: true },
  disabled: { type: Boolean, default: undefined },
  closeOnSelect: { type: Boolean, default: undefined },
} as const

/** 普通、勾选与单选三种条目共用的 setup，只在 kind 上不同。 */
function contextMenuItemSetup(kind: 'item' | 'checkbox' | 'radio'): (props: Readonly<ExtractPropTypes<typeof contextMenuItemProps>>, ctx: Pick<SetupContext, 'slots'>) => () => VNode {
  return (props, { slots }) => {
    const ctx = useContextMenuContext()
    const radioGroup = kind === 'radio' ? useContextMenuGroupContext() : null
    // 只有单选条目需要所在分组的声明
    const item = computed<ContextMenuAnyItemProps>(() => kind === 'radio'
      ? { value: props.value, disabled: props.disabled, closeOnSelect: props.closeOnSelect, kind, group: radioGroup!.group.value.value }
      : kind === 'checkbox'
        ? { value: props.value, disabled: props.disabled, closeOnSelect: props.closeOnSelect, kind }
        : { value: props.value, disabled: props.disabled, kind })
    provideContextMenuItem({ item })
    // 本条目持有焦点时，value 变更按新值重报焦点条目，卸载时上报焦点丢失
    const itemEl = ref<HTMLElement | null>(null)
    watch(() => props.value, (next, prev) => {
      // value 没变：不用重报
      if (next === prev)
        return
      const { service } = ctx
      // 机器已停机：不再送事件
      if (service.getStatus() !== 'Started')
        return
      // 只有本条目正持有焦点才重报，否则会抢走别的条目的锚点
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.FOCUS', value: next })
    })
    onBeforeUnmount(() => {
      const { service } = ctx
      // 根已停机时不再送事件
      if (service.getStatus() !== 'Started')
        return
      // 按「本节点当下正持有焦点」判定，不按 value 比对
      if (itemEl.value && service.scope.getActiveElement() === itemEl.value)
        service.send({ type: 'ITEM.LOST' })
    })
    // 按条目种类取对应的属性字典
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

export const XhContextMenuItem = defineComponent({ name: 'XhContextMenuItem', props: contextMenuItemProps, setup: contextMenuItemSetup('item') })
export const XhContextMenuCheckboxItem = defineComponent({ name: 'XhContextMenuCheckboxItem', props: contextMenuItemProps, setup: contextMenuItemSetup('checkbox') })
export const XhContextMenuRadioItem = defineComponent({ name: 'XhContextMenuRadioItem', props: contextMenuItemProps, setup: contextMenuItemSetup('radio') })

/**
 * 上下文菜单中的子菜单：子层运行一台 submenu 模式的 menu 状态机，触发条目由
 * XhContextMenuSubTrigger 渲染为父层条目与子层触发器的双重身份。
 * 子层内部使用 XhMenu 系部件（再往深嵌套即 menu 嵌套 menu）。本身不渲染节点。
 */
export const XhContextMenuSub = defineComponent({
  name: 'XhContextMenuSub',
  // 本身不渲染节点，作为组合节点收到的 submenu 等标记无处可落
  inheritAttrs: false,
  props: {
    /** 它在父上下文菜单中的条目身份。 */
    value: { type: String, required: true },
    /** 按数据铺设时触发条目的文字；缺省取父层 collection 里这一条的 label。 */
    label: { type: String },
    /** 按数据铺设时触发条目的图标；缺省取父层 collection 里这一条的 icon。 */
    icon: { type: Object as PropType<IconRecord> },
    disabled: { type: Boolean, default: undefined },
    /** 子层的条目数据：显示文本与禁用的事实源，按数据铺子层时由默认树代填。 */
    collection: { type: Array as PropType<MenuNode[]> },
    checkboxValue: { type: Array as PropType<string[]> },
    defaultCheckboxValue: { type: Array as PropType<string[]> },
    radioValue: { type: Object as PropType<ContextMenuRadioValue> },
    defaultRadioValue: { type: Object as PropType<ContextMenuRadioValue> },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    loop: { type: Boolean, default: undefined },
    openOnHover: { type: Boolean, default: undefined },
    openDelay: { type: Number },
    /** 文字方向；默认继承父层。子层被迁移到浮层落点，无法继承父层的方向。 */
    dir: { type: String as PropType<Direction> },
    /** 语气；默认继承父层。子层是浮层落点下的同级节点，CSS 私有槽无法继承。 */
    tone: { type: String as PropType<Tone> },
    /** 尺寸；默认继承父层，理由同 tone。 */
    size: { type: String as PropType<Size> },
    closeDelay: { type: Number },
  },
  emits: {
    'checkbox-value-change': (_details: PayloadOf<MenuSchema['props'], 'onCheckboxValueChange'>) => true,
    'radio-value-change': (_details: PayloadOf<MenuSchema['props'], 'onRadioValueChange'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ContextMenuSubSlotProps) => VNode[]
  }>,
  // 建子层 menu 机器：继承父层的方向、语气、尺寸，并挂到父层菜单树上
  setup(props, { slots, emit }) {
    const parent = useContextMenuContext()
    const sub = useMenuWithParent(
      // 子层的 props 按 getter 现取：宿主换数据（子层的 collection、勾选与单选值）时子机器跟着变
      liveProps(() => ({
        ...props,
        submenu: true,
        dir: props.dir ?? parent.service.prop('dir'),
        tone: props.tone ?? parent.service.prop('tone'),
        size: props.size ?? parent.service.prop('size'),
      })),
      undefined,
      parent.tree,
      details => emit('checkbox-value-change', details),
      details => emit('radio-value-change', details),
    )
    // 子树内的 XhMenu 系部件都归子机器
    provideMenu(sub)
    provideContextMenuSub({ parent, value: props.value, disabled: props.disabled })
    // 父层收起（Escape、外点、选中）时本层跟着收，层层传导
    watch(() => parent.api.value.open, (open) => {
      // 父层已收起：子层也收起
      if (!open)
        sub.api.value.setOpen(false)
    })
    return () => slots.default
      ? slots.default({ open: sub.api.value.open, setOpen: sub.api.value.setOpen })
      // 作者写了默认插槽就交给作者；没写则铺标准子层
      : renderSubLayer(props.label ?? parent.api.value.collection.find(node => node.value === props.value)?.label ?? props.value, props.icon ?? parent.api.value.collection.find(node => node.value === props.value)?.icon ?? null)
  },
})

export const XhContextMenuSubTrigger = defineComponent({
  name: 'XhContextMenuSubTrigger',
  // 同一个节点兼作父层条目与子层触发器：子层属性与父层条目属性合并，并充当子菜单的定位锚点
  setup(_, { slots }) {
    const handle = useContextMenuSubContext()
    const sub = useMenuContext()
    // 入口里的图标与文字部件归子菜单那台机器，身份是这一条
    provideMenuItem({ item: computed(() => ({ value: handle.value, disabled: handle.disabled })) })
    useSubTriggerRelease(handle.parent.service, () => handle.parent.service.context.get('focusedValue') === handle.value)
    return () => h('div', {
      // 合并序=子先父后：父层的 data-scope/data-part 胜出，父层的方向键与选中照常认它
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

export const XhContextMenuItemText = defineComponent({
  name: 'XhContextMenuItemText',
  // 条目文字
  setup(_, { slots }) {
    const ctx = useContextMenuContext()
    const { item } = useContextMenuItemContext()
    return () => h('span', ctx.api.value.getItemTextProps(item.value), slots.default?.())
  },
})

export const XhContextMenuItemIndicator = defineComponent({
  name: 'XhContextMenuItemIndicator',
  // 条目的对号标记位
  setup(_, { slots }) {
    const ctx = useContextMenuContext()
    const { item } = useContextMenuItemContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(item.value), slots.default?.())
  },
})

/** 条目中的副文本，排在文字下一行 */
export const XhContextMenuItemDescription = defineComponent({
  name: 'XhContextMenuItemDescription',
  // 条目的副文本
  setup(_, { slots }) {
    const ctx = useContextMenuContext()
    const { item } = useContextMenuItemContext()
    return () => h('span', ctx.api.value.getItemDescriptionProps(item.value), slots.default?.())
  },
})

/** 条目文字之前的图标格；装饰态，读屏从条目文字取意 */
export const XhContextMenuItemIcon = defineComponent({
  name: 'XhContextMenuItemIcon',
  // 条目的行首图标格
  setup(_, { slots }) {
    const ctx = useContextMenuContext()
    const { item } = useContextMenuItemContext()
    return () => h('span', ctx.api.value.getItemIconProps(item.value), slots.default?.())
  },
})

/** 条目中的快捷键提示，贴行尾；纯装饰，读屏从条目文字取意 */
export const XhContextMenuItemShortcut = defineComponent({
  name: 'XhContextMenuItemShortcut',
  // 条目的快捷键提示
  setup(_, { slots }) {
    const ctx = useContextMenuContext()
    const { item } = useContextMenuItemContext()
    return () => h('span', ctx.api.value.getItemShortcutProps(item.value), slots.default?.())
  },
})

/** 条目行尾的作者内容（计数、徽标、次级图标）；家族只管落位，不规定字号与颜色 */
export const XhContextMenuItemSuffix = defineComponent({
  name: 'XhContextMenuItemSuffix',
  // 条目的行尾作者内容
  setup(_, { slots }) {
    const ctx = useContextMenuContext()
    const { item } = useContextMenuItemContext()
    return () => h('span', ctx.api.value.getItemSuffixProps(item.value), slots.default?.())
  },
})

export const XhContextMenuSeparator = defineComponent({
  name: 'XhContextMenuSeparator',
  // 分隔线
  setup() {
    const ctx = useContextMenuContext()
    return () => h('div', ctx.api.value.getSeparatorProps())
  },
})

export const XhContextMenuArrow = defineComponent({
  name: 'XhContextMenuArrow',
  // 菜单箭头
  setup() {
    const ctx = useContextMenuContext()
    return () => h('div', ctx.api.value.getArrowProps())
  },
})

/** 子菜单不写插槽时那一层：触发条目、定位层与按本层 collection 铺的条目；子层不经根上的条目插槽。 */
function renderSubLayer(label: string, icon: IconRecord | null): VNode[] {
  return [
    // 入口与普通条目一样：图标在 item-icon（写了才铺）、文字在 item-text
    h(XhContextMenuSubTrigger, null, () => [
      ...(icon ? [h(XhMenuItemIcon, null, () => [h(XhIcon, { icon })])] : []),
      h(XhMenuItemText, null, () => [label]),
    ]),
    h(XhMenuPositioner, null, () => [h(XhMenuContent, null, () => [h(MenuDefaultNodes)])]),
  ]
}

/** 按数据铺的条目：kind 取 collection 里这一条，勾选与单选条目各用自己的部件组件。 */
const ContextMenuStructureItem = /* @__PURE__ */ defineComponent({
  name: 'ContextMenuStructureItem',
  props: {
    value: { type: String, required: true },
  },
  // 按数据铺的条目：按 collection 里这一条的 kind 选部件
  setup(props, { slots }) {
    const ctx = useContextMenuContext()
    return () => {
      const meta = ctx.api.value.collection.find(node => node.value === props.value)
      const Item = meta?.kind === 'checkbox' ? XhContextMenuCheckboxItem : meta?.kind === 'radio' ? XhContextMenuRadioItem : XhContextMenuItem
      return h(Item, { value: props.value, closeOnSelect: meta?.closeOnSelect }, slots)
    }
  },
})

/** 按数据铺的分组：组里有单选条目时是单选组。 */
const ContextMenuStructureGroup = /* @__PURE__ */ defineComponent({
  name: 'ContextMenuStructureGroup',
  props: {
    value: { type: String, required: true },
  },
  // 按数据铺的分组：组里有单选条目就铺成单选组
  setup(props, { slots }) {
    const ctx = useContextMenuContext()
    return () => {
      const radio = ctx.api.value.collection.some(node => node.kind === 'radio' && node.group === props.value)
      return h(radio ? XhContextMenuRadioGroup : XhContextMenuGroup, { value: props.value }, slots)
    }
  },
})

/** 标准结构里各部件对应的组件。 */
const CONTEXT_MENU_PARTS = {
  'trigger': XhContextMenuTrigger,
  'positioner': XhContextMenuPositioner,
  'content': XhContextMenuContent,
  'item': ContextMenuStructureItem,
  'item-icon': XhContextMenuItemIcon,
  'item-text': XhContextMenuItemText,
  'item-indicator': XhContextMenuItemIndicator,
  'item-description': XhContextMenuItemDescription,
  'item-shortcut': XhContextMenuItemShortcut,
  'item-suffix': XhContextMenuItemSuffix,
  'separator': XhContextMenuSeparator,
  'group': ContextMenuStructureGroup,
  'group-label': XhContextMenuGroupLabel,
}

/** 结构里组合进来的组件：带 children 的条目是嵌套的子菜单。 */
const CONTEXT_MENU_INSTANCES = { menu: XhContextMenuSub, icon: XhIcon }

/**
 * 未写默认插槽时照 contextMenuStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 触发区的内容归作者（trigger 插槽）；条目文字、行首、行尾可由 item 系插槽逐槽接管，其余照数据铺。
 */
function renderDefaultStructure(api: ContextMenuApi, trigger: (() => VNode[]) | undefined, itemSlots: ContextMenuItemSlots): VNode[] {
  const nodes = contextMenuStructure(api, {
    // 作者接管了的槽：结构函数据此不再铺缺省内容
    slotted: name => name === 'trigger' ? trigger != null : itemSlots[name as keyof ContextMenuItemSlots] != null,
  })
  return renderStructure(nodes, CONTEXT_MENU_PARTS, (node: StructureNode) => {
    const name = node.slot?.name
    // 触发区的内容整个归作者
    if (name === 'trigger')
      return trigger?.()
    // 不是三个条目槽之一：交回 undefined，结构照缺省内容铺
    if (name !== 'item' && name !== 'item-prefix' && name !== 'item-suffix')
      return undefined
    // 条目数据优先取节点自带的，缺了再按槽的 key 回 collection 查
    const meta = (node.data as ContextMenuNodeMeta | undefined) ?? api.collection.find(item => item.value === node.slot!.key)
    return meta ? itemSlots[name]?.(meta) : undefined
  }, CONTEXT_MENU_INSTANCES)
}

// 各组件接受的 props，与 React 同名
export type XhContextMenuArrowProps = PropsOf<typeof XhContextMenuArrow>
export type XhContextMenuCheckboxItemProps = PropsOf<typeof XhContextMenuCheckboxItem>
export type XhContextMenuContentProps = PropsOf<typeof XhContextMenuContent>
export type XhContextMenuGroupProps = PropsOf<typeof XhContextMenuGroup>
export type XhContextMenuGroupLabelProps = PropsOf<typeof XhContextMenuGroupLabel>
export type XhContextMenuItemProps = PropsOf<typeof XhContextMenuItem>
export type XhContextMenuItemDescriptionProps = PropsOf<typeof XhContextMenuItemDescription>
export type XhContextMenuItemIconProps = PropsOf<typeof XhContextMenuItemIcon>
export type XhContextMenuItemIndicatorProps = PropsOf<typeof XhContextMenuItemIndicator>
export type XhContextMenuItemShortcutProps = PropsOf<typeof XhContextMenuItemShortcut>
export type XhContextMenuItemSuffixProps = PropsOf<typeof XhContextMenuItemSuffix>
export type XhContextMenuItemTextProps = PropsOf<typeof XhContextMenuItemText>
export type XhContextMenuPositionerProps = PropsOf<typeof XhContextMenuPositioner>
export type XhContextMenuRadioGroupProps = PropsOf<typeof XhContextMenuRadioGroup>
export type XhContextMenuRadioItemProps = PropsOf<typeof XhContextMenuRadioItem>
export type XhContextMenuRootProps = PropsOf<typeof XhContextMenuRoot>
export type XhContextMenuSeparatorProps = PropsOf<typeof XhContextMenuSeparator>
export type XhContextMenuSubProps = PropsOf<typeof XhContextMenuSub>
export type XhContextMenuSubTriggerProps = PropsOf<typeof XhContextMenuSubTrigger>
export type XhContextMenuTriggerProps = PropsOf<typeof XhContextMenuTrigger>
