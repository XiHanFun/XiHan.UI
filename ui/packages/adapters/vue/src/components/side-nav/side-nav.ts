/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Layer, Size, Tone } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { SideNavApi, SideNavFilter, SideNavNode, SideNavSchema, TooltipSchema } from '@xihan-ui/headless'
import type { FunctionalComponent, PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { createScope } from '@xihan-ui/core'
import { connectSideNav, findSideNavRowEl, sideNavStructure, sideNavTooltipProps, tooltipMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { mergePartProps } from '../../runtime/merge-props'
import { vueNormalize } from '../../runtime/normalize-props'
import { XhPortal } from '../../runtime/portal'
import { renderStructure } from '../../runtime/structure'
import { useMachine } from '../../runtime/use-machine'
import { useOverlayExit } from '../../runtime/use-overlay-exit'
import { createVueIdGenerator } from '../../runtime/vue-id'
import { XhIcon } from '../icon/icon'
import { useTooltipGroup } from '../tooltip/context'
import { provideSideNav, provideSideNavGroup, provideSideNavItem, provideSideNavNode, useSideNavContext, useSideNavGroupContext, useSideNavItemContext, useSideNavNodeContext } from './context'
import { useSideNav } from './use-side-nav'

type SideNavProps = SideNavSchema['props']

/** 默认插槽的载荷：选中项、展开集合、折叠与浮层状态、检索词与搜索状态、逐节点的状态判定，以及选中、展开、折叠、弹出、改写检索词等命令。 */
export type SideNavRootSlotProps = Pick<
  SideNavApi,
  | 'value'
  | 'expandedValue'
  | 'collapsed'
  | 'popoutValue'
  | 'isSelected'
  | 'isExpanded'
  | 'isActiveBranch'
  | 'select'
  | 'setValue'
  | 'setExpandedValue'
  | 'expand'
  | 'collapse'
  | 'openPopout'
  | 'closePopout'
  | 'inputValue'
  | 'setInputValue'
  | 'searching'
>

export const XhSideNavRoot = defineComponent({
  name: 'XhSideNavRoot',
  // 缺省值由 connect 与机器给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    collection: { type: Array as PropType<SideNavNode[]> },
    value: { type: String as PropType<string | null> },
    defaultValue: { type: String as PropType<string | null> },
    expandedValue: { type: Array as PropType<string[]> },
    defaultExpandedValue: { type: Array as PropType<string[]> },
    accordion: Boolean,
    collapsed: { type: Boolean, default: undefined },
    collapsedPopout: { type: Boolean, default: undefined },
    disabled: Boolean,
    loop: { type: Boolean, default: undefined },
    dir: { type: String as PropType<SideNavProps['dir']> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    /** 搜索框的匹配规则；缺省为标签（缺省退回 value）大小写不敏感包含。 */
    filter: { type: Function as PropType<SideNavFilter> },
    translations: { type: Object as PropType<SideNavProps['translations']> },
  },
  // *-change 携带 details 对象，update:* 携带裸值，支持 v-model:value 与 v-model:expanded-value
  emits: {
    'value-change': (_details: PayloadOf<SideNavProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<SideNavProps, 'onValueChange'>['value']) => true,
    'expanded-value-change': (_details: PayloadOf<SideNavProps, 'onExpandedValueChange'>) => true,
    'update:expandedValue': (_value: PayloadOf<SideNavProps, 'onExpandedValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: SideNavRootSlotProps) => VNode[]
  }>,
  // 按顺序：确认所属字段集的禁用 → 建上下文并转发事件 → 提供给子部件 → 渲染（有默认插槽用它，没有就铺标准结构）
  setup(props, { slots, emit }) {
    useFieldsetDisabled()
    const ctx = useSideNav(withXhConfig('side-nav', props) as SideNavProps, {
      onValueChange: (details) => {
        emit('value-change', details)
        emit('update:value', details.value)
      },
      onExpandedValueChange: (details) => {
        emit('expanded-value-change', details)
        emit('update:expandedValue', details.value)
      },
    })
    provideSideNav(ctx)
    // 经插槽暴露状态与命令，供折叠开关这类外部控件使用；没写默认插槽时照标准结构铺
    return () => h('nav', ctx.api.value.getRootProps(), slots.default
      ? slots.default({
          value: ctx.api.value.value,
          expandedValue: ctx.api.value.expandedValue,
          collapsed: ctx.api.value.collapsed,
          popoutValue: ctx.api.value.popoutValue,
          isSelected: ctx.api.value.isSelected,
          isExpanded: ctx.api.value.isExpanded,
          isActiveBranch: ctx.api.value.isActiveBranch,
          select: ctx.api.value.select,
          setValue: ctx.api.value.setValue,
          setExpandedValue: ctx.api.value.setExpandedValue,
          expand: ctx.api.value.expand,
          collapse: ctx.api.value.collapse,
          openPopout: ctx.api.value.openPopout,
          closePopout: ctx.api.value.closePopout,
          inputValue: ctx.api.value.inputValue,
          setInputValue: ctx.api.value.setInputValue,
          searching: ctx.api.value.searching,
        })
      : renderDefaultStructure(ctx.api.value))
  },
})

export const XhSideNavList = defineComponent({
  name: 'XhSideNavList',
  // 导航列表容器
  setup(_, { slots }) {
    const ctx = useSideNavContext()
    return () => h('ul', ctx.api.value.getListProps(), slots.default?.())
  },
})

/** 搜索框：放在 list 之前，输入即按标签过滤导航树。 */
export const XhSideNavInput = defineComponent({
  name: 'XhSideNavInput',
  // 搜索框
  setup() {
    const ctx = useSideNavContext()
    return () => h('input', ctx.api.value.getInputProps())
  },
})

/** 搜索一条都没命中时露面的占位；没写内容时显示 translations.noMatch。 */
export const XhSideNavEmpty = defineComponent({
  name: 'XhSideNavEmpty',
  // 搜索无命中时的占位，没写内容显示 translations.noMatch
  setup(_, { slots }) {
    const ctx = useSideNavContext()
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.() ?? ctx.api.value.translations.noMatch)
  },
})

/** 把一个值登记进所在分组，值变了换一条，卸下时撤销。登记写的是分组的成员表，回调不追踪它，免得自己触发自己。 */
function joinGroup(value: () => string): void {
  const group = useSideNavGroupContext()
  // 不在分组里：无需登记
  if (!group)
    return
  watch(value, (next, _, onCleanup) => onCleanup(group.join(next)), { immediate: true })
}

// 叶子行的列表项：列表容器是 ul，链接得裹在 li 里才是它合法的直接子节点。
// 身份取它包着的那条链接报上来的值：搜索时没命中就整行收起
export const XhSideNavItem = defineComponent({
  name: 'XhSideNavItem',
  // 提供身份登记函数，其内的链接把自己的 value 报上来；搜索无命中时整行收起
  setup(_, { slots }) {
    const ctx = useSideNavContext()
    const linkValue = shallowRef<string | null>(null)
    provideSideNavItem((value) => {
      linkValue.value = value
    })
    return () => h('li', ctx.api.value.getItemProps({ value: linkValue.value ?? undefined }), slots.default?.())
  },
})

// 分组是上一层列表里的一条（li）：里面放 group-label 与 group-list，组内的行挂在 group-list 里
export const XhSideNavGroup = defineComponent({
  name: 'XhSideNavGroup',
  props: {
    /** 分组身份，group-label 与 group-list 依靠它配对。 */
    value: { type: String, required: true },
  },
  // 提供分组身份与成员登记，成员表交给连接层判断整组要不要收起
  setup(props, { slots }) {
    const ctx = useSideNavContext()
    // 成员由组里的链接与分支挂上时登记：搜索时一个成员都没命中就整组收起
    const members = shallowRef<readonly string[]>([])
    provideSideNavGroup({
      // 分组身份跟着 props 走
      get value() {
        return props.value
      },
      // 登记成员；返回的函数用来撤销这次登记
      join: (value) => {
        members.value = [...members.value, value]
        return () => {
          const at = members.value.indexOf(value)
          // 登记过才撤，避免误删
          if (at !== -1)
            members.value = members.value.filter((_, i) => i !== at)
        }
      },
    })
    return () => h('li', ctx.api.value.getGroupProps({ value: props.value, members: members.value }), slots.default?.())
  },
})

export const XhSideNavGroupLabel = defineComponent({
  name: 'XhSideNavGroupLabel',
  props: {
    value: { type: String, required: true },
  },
  // 分组标题
  setup(props, { slots }) {
    const ctx = useSideNavContext()
    return () => h('div', ctx.api.value.getGroupLabelProps({ value: props.value }), slots.default?.())
  },
})

/** 分组里的列表：组内的 item 与 branch 挂在这里，以组标题命名；分组身份取自所在的 XhSideNavGroup。 */
export const XhSideNavGroupList = defineComponent({
  name: 'XhSideNavGroupList',
  // 分组里的列表
  setup(_, { slots }) {
    const ctx = useSideNavContext()
    const group = useSideNavGroupContext()
    // 不在分组里：直接报错提示用法
    if (!group)
      throw new Error('[xh] XhSideNavGroupList 必须用在 XhSideNavGroup 内')
    return () => h('ul', ctx.api.value.getGroupListProps({ value: group.value }), slots.default?.())
  },
})

export const XhSideNavBranch = defineComponent({
  name: 'XhSideNavBranch',
  props: {
    value: { type: String, required: true },
  },
  // 提供分支身份，登记进所在分组，渲染分支项
  setup(props, { slots }) {
    const ctx = useSideNavContext()
    provideSideNavNode(props)
    joinGroup(() => props.value)
    return () => h('li', ctx.api.value.getBranchProps({ value: props.value }), slots.default?.())
  },
})

export const XhSideNavBranchTrigger = defineComponent({
  name: 'XhSideNavBranchTrigger',
  // 分支入口按钮
  setup(_, { slots }) {
    const ctx = useSideNavContext()
    const node = useSideNavNodeContext()
    return () => h('button', ctx.api.value.getBranchTriggerProps({ value: node.value }), slots.default?.())
  },
})

export const XhSideNavBranchText = defineComponent({
  name: 'XhSideNavBranchText',
  // 分支文字
  setup(_, { slots }) {
    const ctx = useSideNavContext()
    return () => h('span', ctx.api.value.getBranchTextProps(), slots.default?.())
  },
})

export const XhSideNavBranchIndicator = defineComponent({
  name: 'XhSideNavBranchIndicator',
  // 分支的展开指示符
  setup(_, { slots }) {
    const ctx = useSideNavContext()
    const node = useSideNavNodeContext()
    return () => h('span', ctx.api.value.getBranchIndicatorProps({ value: node.value }), slots.default?.())
  },
})

export const XhSideNavBranchContent = defineComponent({
  name: 'XhSideNavBranchContent',
  props: {
    /** 本分支弹层的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 分支内容：展开态原地渲染；折叠成图标栏后以弹出面板形式搬到浮层落点，并接上退场闸门
  setup(props, { slots }) {
    const ctx = useSideNavContext()
    const node = useSideNavNodeContext()
    // 一个弹出面板一份退场闸门：退场动画挂在面板上，从它身上探测。
    // 开合判据直接取 connect 这一帧的产出，不另起一套
    const panelRef = ref<HTMLElement | null>(null)
    let presence: PresenceHandle | null = null
    const visible = useOverlayExit({
      config: ctx.config,
      isOpen: () => (ctx.api.value.getPopoutPositionerProps({ value: node.value })).hidden !== true,
      contentRef: panelRef,
      // 闸门的接入状态变了：next 有值是面板接入，为空是面板离场
      onPresence: (next) => {
        const previous = presence
        presence = next
        // 机器还没启动或已停机：不上报
        if (ctx.service.getStatus() !== 'Started')
          return
        // 面板接入：向机器登记
        if (next)
          ctx.service.send({ type: 'PRESENCE.SET', value: node.value, presence: next, connected: true })
        else if (previous)
          // 面板离场：用此前登记的那份闸门通知机器撤销
          ctx.service.send({ type: 'PRESENCE.SET', value: node.value, presence: previous, connected: false })
      },
    })
    onMounted(() => {
      void nextTick(() => {
        // 挂载后补报一次：闸门可能早于机器就绪而没报上
        if (presence && ctx.service.getStatus() === 'Started')
          ctx.service.send({ type: 'PRESENCE.SET', value: node.value, presence, connected: true })
      })
    })
    return () => {
      // 平铺分支：没有定位层，原地渲染
      if (!ctx.api.value.isPopoutPanel(node.value)) {
        // 平铺分支没有定位层，原地渲染
        return h('ul', ctx.api.value.getBranchContentProps({ value: node.value }), slots.default?.())
      }
      // 折叠态的弹出面板：定位层搬到浮层落点，逃开祖先的层叠上下文。
      // 收起跟着退场闸门走：定位层与面板的 hidden 都押后到退场动画播完
      const hidden = !visible.value || undefined
      const content = h('ul', {
        ...ctx.api.value.getBranchContentProps({ value: node.value }),
        hidden,
        ref: (el: unknown) => { panelRef.value = el as HTMLElement | null },
      }, slots.default?.())
      // 关着的弹出面板不建视觉桥：折叠态下每个分支各有一个定位层
      return h(XhPortal, { to: props.container ?? ctx.portalTarget.value, present: visible.value }, () => [
        h('div', {
          ...ctx.api.value.getPopoutPositionerProps({ value: node.value }),
          hidden,
        }, [content]),
      ])
    }
  },
})

/**
 * 图标栏的名称提示：落成图标栏后，只剩图标的行悬停或聚焦时在行尾一侧显示行的标签。
 * 本体是一台内嵌的 Tooltip 机器（延时、接替窗口、提示组与定位全随 Tooltip），开合受控于侧栏；
 * 放一个即可，定位层搬到浮层落点，文字取 collection 里的标签，对读屏隐藏。
 */
export const XhSideNavTooltip = defineComponent({
  name: 'XhSideNavTooltip',
  props: {
    /** 名称提示的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 名称提示：建内嵌的提示机器，接上定位、层登记、提示组与退场闸门，再渲染到浮层落点
  setup(props) {
    const ctx = useSideNavContext()
    const positionerRef = ref<HTMLElement | null>(null)
    const contentRef = ref<HTMLElement | null>(null)
    const hint = useMachine<TooltipSchema>(tooltipMachine, () => sideNavTooltipProps(ctx.service), createScope(null, createVueIdGenerator()))
    // 锚点是提示此刻对着的那一行，现查
    const anchor = (): HTMLElement | null => findSideNavRowEl(ctx.service, ctx.service.context.get('tooltipValue'))
    const config = ctx.config
    if (config) {
      // 提示只参与 Escape 仲裁与栈顶判定：不陷焦点、不锁滚动、没有遮罩；对着的那一行记为本层分支
      hint.refs.set('config', config)
      hint.refs.set('registerLayer', (): { layer: Layer, dispose: Cleanup } => config.layerRegistry.register({
        kind: 'inline',
        node: () => contentRef.value,
        branches: () => [anchor()].filter(Boolean) as Element[],
        isModal: () => false,
        surfaces: () => [],
      }))
      hint.refs.set('position', createDeferredPositionEngine())
    }
    hint.refs.set('getAnchorEl', anchor)
    hint.refs.set('getFloatingEl', () => positionerRef.value)
    // 放在 XhTooltipProvider 里就归它那一组，与页面上其余提示共用接替窗口
    hint.refs.set('group', useTooltipGroup())
    const visible = useOverlayExit({
      config,
      isOpen: () => hint.state.matches('visible'),
      contentRef,
      onPresence: presence => hint.refs.set('presence', presence),
    })
    // 交给根：行上的指针与焦点经根的连接层转给这台机器
    ctx.tooltip.value = hint
    onBeforeUnmount(() => {
      // 只撤掉自己登记的那台，避免误清别的提示
      if (ctx.tooltip.value === hint)
        ctx.tooltip.value = null
    })
    const api = computed(() => connectSideNav(ctx.service, vueNormalize, hint))
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, present: visible.value }, () => [
      h('div', {
        ...api.value.getTooltipPositionerProps(),
        ref: (el: unknown) => { positionerRef.value = el as HTMLElement | null },
      }, [
        h('div', {
          ...api.value.getTooltipContentProps(),
          // 收起跟着退场闸门走：皮肤给 content 声明了 display，真正的收起落成内联 display
          hidden: !visible.value || undefined,
          style: visible.value ? undefined : { display: 'none' },
          ref: (el: unknown) => { contentRef.value = el as HTMLElement | null },
        }, api.value.tooltipText),
      ]),
    ])
  },
})

export const XhSideNavLinkText = defineComponent({
  name: 'XhSideNavLinkText',
  // 链接文字
  setup(_, { slots }) {
    const ctx = useSideNavContext()
    return () => h('span', ctx.api.value.getLinkTextProps(), slots.default?.())
  },
})

export const XhSideNavLink = defineComponent({
  name: 'XhSideNavLink',
  // 直通属性自己合：作者的处理器排在部件前面，asChild 时连同部件属性一起落到作者的链接上
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    /** 借用作者的子节点（如路由链接）作为链接，不再渲染自己的 `<a>`；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 报身份、登记进所在分组，渲染链接
  setup(props, { slots, attrs }) {
    const ctx = useSideNavContext()
    // 身份报给外面的列表项与分组：搜索时它们据此决定整行、整组收不收
    const reportItem = useSideNavItemContext()
    // 外面有列表项：把自己的 value 报上去，卸载时撤回
    if (reportItem) {
      watch(() => props.value, next => reportItem(next), { immediate: true })
      onBeforeUnmount(() => reportItem(null))
    }
    joinGroup(() => props.value)
    return () => {
      const part = mergePartProps(ctx.api.value.getLinkProps({ value: props.value }), attrs)
      const children = slots.default?.()
      // asChild：借用作者的子节点当链接
      if (props.asChild)
        return mergeIntoChild(children, part, 'side-nav', { applyAnatomy: true })
      return h('a', part, children)
    }
  },
})

/**
 * 结构里折叠态弹出面板的定位层：XhSideNavBranchContent 在弹出态自己渲出定位层并搬到浮层落点，
 * 这一层只把子层原样交下去，不另出节点。
 */
const SideNavStructurePositioner: FunctionalComponent = (_, { slots }) => slots.default?.()

/** 标准结构里各部件对应的组件。 */
const SIDE_NAV_PARTS = {
  'list': XhSideNavList,
  'item': XhSideNavItem,
  'link': XhSideNavLink,
  'link-text': XhSideNavLinkText,
  'branch': XhSideNavBranch,
  'branch-trigger': XhSideNavBranchTrigger,
  'branch-text': XhSideNavBranchText,
  'branch-indicator': XhSideNavBranchIndicator,
  'positioner': SideNavStructurePositioner,
  'branch-content': XhSideNavBranchContent,
}

/** 标准结构里组合进来的组件：数据里给了图标的入口，图标是一枚 XhIcon。 */
const SIDE_NAV_INSTANCES = { icon: XhIcon }

/**
 * 未写默认插槽时照 sideNavStructure 铺开的整棵导航树，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 搜索框、空态、分组与图标栏名称提示不在其中，要用时手写结构。
 */
function renderDefaultStructure(api: SideNavApi): VNode[] {
  return renderStructure(sideNavStructure(api), SIDE_NAV_PARTS, undefined, SIDE_NAV_INSTANCES)
}

// 各组件接受的 props，与 React 同名
export type XhSideNavBranchProps = PropsOf<typeof XhSideNavBranch>
export type XhSideNavBranchContentProps = PropsOf<typeof XhSideNavBranchContent>
export type XhSideNavBranchIndicatorProps = PropsOf<typeof XhSideNavBranchIndicator>
export type XhSideNavBranchTextProps = PropsOf<typeof XhSideNavBranchText>
export type XhSideNavBranchTriggerProps = PropsOf<typeof XhSideNavBranchTrigger>
export type XhSideNavEmptyProps = PropsOf<typeof XhSideNavEmpty>
export type XhSideNavGroupProps = PropsOf<typeof XhSideNavGroup>
export type XhSideNavGroupLabelProps = PropsOf<typeof XhSideNavGroupLabel>
export type XhSideNavGroupListProps = PropsOf<typeof XhSideNavGroupList>
export type XhSideNavInputProps = PropsOf<typeof XhSideNavInput>
export type XhSideNavItemProps = PropsOf<typeof XhSideNavItem>
export type XhSideNavLinkProps = PropsOf<typeof XhSideNavLink>
export type XhSideNavLinkTextProps = PropsOf<typeof XhSideNavLinkText>
export type XhSideNavListProps = PropsOf<typeof XhSideNavList>
export type XhSideNavRootProps = PropsOf<typeof XhSideNavRoot>
export type XhSideNavTooltipProps = PropsOf<typeof XhSideNavTooltip>
