/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Service, Size, Tone } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { SideNavApi, SideNavFilter, SideNavNode, SideNavSchema, SideNavTranslations, TooltipSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { AsChildProps } from '../../runtime/as-child'
import type { SlotChildren } from '../../runtime/slot-content'
import { connectSideNav, findSideNavRowEl, sideNavStructure, sideNavTooltipProps, tooltipMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { withXhConfig } from '../../config/config'
import { renderAsChild } from '../../runtime/as-child'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergePartProps, mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { reactNormalize } from '../../runtime/normalize-props'
import { XhPortal } from '../../runtime/portal'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { renderSlot } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { machineHostRef, useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'
import { useOverlayExit } from '../../runtime/use-overlay-exit'
import { XhIcon } from '../icon/icon'
import { TooltipGroupContext } from '../tooltip/context'
import { SideNavGroupProvider, SideNavItemProvider, SideNavNodeProvider, SideNavProvider, useSideNavContext, useSideNavGroupContext, useSideNavItemContext, useSideNavNodeContext } from './context'
import { useSideNav } from './use-side-nav'

type SideNavProps = SideNavSchema['props']

/** 函数式 children 的载荷：选中项、展开集合、折叠与浮层状态、检索词与搜索状态、逐节点的状态判定，以及选中、展开、折叠、弹出、改写检索词等命令。 */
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

/** 根上自有的取值；defaultValue 与 dir 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'nav'>, 'children' | 'defaultValue' | 'dir'>

export interface XhSideNavRootProps extends RootElementProps {
  collection?: SideNavNode[]
  value?: string | null
  defaultValue?: string | null
  expandedValue?: string[]
  defaultExpandedValue?: string[]
  accordion?: boolean
  collapsed?: boolean
  collapsedPopout?: boolean
  disabled?: boolean
  loop?: boolean
  dir?: Direction
  tone?: Tone
  size?: Size
  /** 搜索框的匹配规则；缺省为标签（缺省退回 value）大小写不敏感包含。 */
  filter?: SideNavFilter
  translations?: Partial<SideNavTranslations>
  onValueChange?: SideNavProps['onValueChange']
  onExpandedValueChange?: SideNavProps['onExpandedValueChange']
  children?: SlotChildren<SideNavRootSlotProps>
}

/**
 * 侧栏导航根：建机器与 api；作者没写 children 就按数据铺标准结构，
 * 写了就把状态与命令作为载荷交给 children，供折叠开关这类外部控件使用。
 */
export function XhSideNavRoot({
  collection,
  value,
  defaultValue,
  expandedValue,
  defaultExpandedValue,
  accordion,
  collapsed,
  collapsedPopout,
  disabled,
  loop,
  dir,
  tone,
  size,
  filter,
  translations,
  onValueChange,
  onExpandedValueChange,
  children,
  ...rest
}: XhSideNavRootProps): ReactNode {
  const ctx = useSideNav(withXhConfig('side-nav', {
    collection,
    value,
    defaultValue,
    expandedValue,
    defaultExpandedValue,
    accordion,
    collapsed,
    collapsedPopout,
    disabled,
    loop,
    dir,
    tone,
    size,
    filter,
    translations,
    onValueChange,
    onExpandedValueChange,
  }) as SideNavProps)
  const api = ctx.api
  // 经 children 载荷交出状态与命令，供折叠开关这类外部控件使用；没给 children 时照标准结构铺
  return (
    <SideNavProvider value={ctx}>
      <nav {...mergeReactProps(api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {children === undefined
          ? renderDefaultStructure(api)
          : renderSlot(children, {
              value: api.value,
              expandedValue: api.expandedValue,
              collapsed: api.collapsed,
              popoutValue: api.popoutValue,
              isSelected: api.isSelected,
              isExpanded: api.isExpanded,
              isActiveBranch: api.isActiveBranch,
              select: api.select,
              setValue: api.setValue,
              setExpandedValue: api.setExpandedValue,
              expand: api.expand,
              collapse: api.collapse,
              openPopout: api.openPopout,
              closePopout: api.closePopout,
              inputValue: api.inputValue,
              setInputValue: api.setInputValue,
              searching: api.searching,
            })}
      </nav>
    </SideNavProvider>
  )
}

XhSideNavRoot.xhEvents = ['value-change', 'expanded-value-change'] as const

export interface XhSideNavListProps extends ComponentPropsWithRef<'ul'> {}
/** 导航列表容器 */
export function XhSideNavList({ children, ...rest }: XhSideNavListProps): ReactNode {
  const ctx = useSideNavContext()
  return <ul {...mergeReactProps(ctx.api.getListProps(), rest)}>{children}</ul>
}

export interface XhSideNavInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'children'> {}
/** 搜索框：放在 list 之前，输入即按标签过滤导航树。 */
export function XhSideNavInput(rest: XhSideNavInputProps): ReactNode {
  const ctx = useSideNavContext()
  return <input {...mergeReactProps(ctx.api.getInputProps(), rest)} />
}

export interface XhSideNavEmptyProps extends ComponentPropsWithRef<'div'> {}
/** 搜索一条都没命中时露面的占位；没写内容时显示 translations.noMatch。 */
export function XhSideNavEmpty({ children, ...rest }: XhSideNavEmptyProps): ReactNode {
  const ctx = useSideNavContext()
  return (
    <div {...mergeReactProps(ctx.api.getEmptyProps(), rest)}>
      {children ?? ctx.api.translations.noMatch}
    </div>
  )
}

/** 把一个值登记进所在分组，值变了换一条，卸下时撤销。 */
function useJoinGroup(value: string): void {
  const join = useSideNavGroupContext()?.join
  useIsomorphicLayoutEffect(() => join?.(value), [join, value])
}

export interface XhSideNavItemProps extends ComponentPropsWithRef<'li'> {}
// 叶子行的列表项：列表容器是 ul，链接得裹在 li 里才是它合法的直接子节点。
// 身份取它包着的那条链接报上来的值：搜索时没命中就整行收起
export function XhSideNavItem({ children, ...rest }: XhSideNavItemProps): ReactNode {
  const ctx = useSideNavContext()
  const [linkValue, setLinkValue] = useState<string | null>(null)
  return (
    <SideNavItemProvider value={setLinkValue}>
      <li {...mergeReactProps(ctx.api.getItemProps({ value: linkValue ?? undefined }), rest)}>{children}</li>
    </SideNavItemProvider>
  )
}

export interface XhSideNavGroupProps extends Omit<ComponentPropsWithRef<'li'>, 'value'> {
  /** 分组身份，group-label 与 group-list 依靠它配对。 */
  value: string
}
// 分组是上一层列表里的一条（li）：里面放 group-label 与 group-list，组内的行挂在 group-list 里
export function XhSideNavGroup({ value, children, ...rest }: XhSideNavGroupProps): ReactNode {
  const ctx = useSideNavContext()
  // 成员由组里的链接与分支挂上时登记：搜索时一个成员都没命中就整组收起
  const [members, setMembers] = useState<readonly string[]>([])
  const join = useCallback((member: string) => {
    setMembers(current => [...current, member])
    return () => setMembers((current) => {
      const at = current.indexOf(member)
      return at === -1 ? current : current.filter((_, i) => i !== at)
    })
  }, [])
  const group = useMemo(() => ({ value, join }), [value, join])
  return (
    <SideNavGroupProvider value={group}>
      <li {...mergeReactProps(ctx.api.getGroupProps({ value, members }), rest)}>{children}</li>
    </SideNavGroupProvider>
  )
}

export interface XhSideNavGroupLabelProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
}
/** 分组标题，身份由 value 指定 */
export function XhSideNavGroupLabel({ value, children, ...rest }: XhSideNavGroupLabelProps): ReactNode {
  const ctx = useSideNavContext()
  return <div {...mergeReactProps(ctx.api.getGroupLabelProps({ value }), rest)}>{children}</div>
}

export interface XhSideNavGroupListProps extends ComponentPropsWithRef<'ul'> {}
/** 分组里的列表：组内的 item 与 branch 挂在这里，以组标题命名；分组身份取自所在的 XhSideNavGroup。 */
export function XhSideNavGroupList({ children, ...rest }: XhSideNavGroupListProps): ReactNode {
  const ctx = useSideNavContext()
  const group = useSideNavGroupContext()
  // 不在分组里：直接报错提示用法
  if (!group)
    throw new Error('[xh] XhSideNavGroupList 要放在 XhSideNavGroup 里')
  return <ul {...mergeReactProps(ctx.api.getGroupListProps({ value: group.value }), rest)}>{children}</ul>
}

export interface XhSideNavBranchProps extends Omit<ComponentPropsWithRef<'li'>, 'value'> {
  value: string
}
/** 可展开的分支：提供分支身份给内部部件，并把自己登记进所在分组 */
export function XhSideNavBranch({ value, children, ...rest }: XhSideNavBranchProps): ReactNode {
  const ctx = useSideNavContext()
  const node = useMemo(() => ({ value }), [value])
  useJoinGroup(value)
  return (
    <SideNavNodeProvider value={node}>
      <li {...mergeReactProps(ctx.api.getBranchProps({ value }), rest)}>{children}</li>
    </SideNavNodeProvider>
  )
}

export interface XhSideNavBranchTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 分支入口按钮：焦点与指针进出会触发弹出面板与名称提示，因此改用原生监听 */
export function XhSideNavBranchTrigger({ children, ...rest }: XhSideNavBranchTriggerProps): ReactNode {
  const ctx = useSideNavContext()
  const node = useSideNavNodeContext()
  // 分支入口的聚焦上报与指针进出都不冒泡，改装成原生监听器
  const bind = useNativeEvents(
    ctx.api.getBranchTriggerProps({ value: node.value }),
    ['onFocus', 'onPointerEnter', 'onPointerLeave'],
  )
  return (
    <button {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>{children}</button>
  )
}

export interface XhSideNavBranchTextProps extends ComponentPropsWithRef<'span'> {}
/** 分支文字 */
export function XhSideNavBranchText({ children, ...rest }: XhSideNavBranchTextProps): ReactNode {
  const ctx = useSideNavContext()
  return <span {...mergeReactProps(ctx.api.getBranchTextProps(), rest)}>{children}</span>
}

export interface XhSideNavBranchIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 分支的展开指示符 */
export function XhSideNavBranchIndicator({ children, ...rest }: XhSideNavBranchIndicatorProps): ReactNode {
  const ctx = useSideNavContext()
  const node = useSideNavNodeContext()
  return (
    <span {...mergeReactProps(ctx.api.getBranchIndicatorProps({ value: node.value }), rest)}>
      {children}
    </span>
  )
}

export interface XhSideNavBranchContentProps extends ComponentPropsWithRef<'ul'> {
  /** 本分支弹层的 Portal 容器；优先于应用级配置。 */
  container?: () => Element | null
}
/**
 * 分支内容：展开态原地渲染子列表；折叠成图标栏后以弹出面板形式搬到浮层落点，
 * 并为这个面板接上退场闸门，把面板的接入与离场报给机器。
 */
export function XhSideNavBranchContent({ children, container, ...rest }: XhSideNavBranchContentProps): ReactNode {
  const ctx = useSideNavContext()
  const node = useSideNavNodeContext()
  const value = node.value
  // 一个弹出面板一份退场闸门：退场动画挂在面板上，从它身上探测。
  // 开合判据直接取 connect 这一帧的产出，不另起一套
  const panelRef = useRef<HTMLElement | null>(null)
  const presenceRef = useRef<PresenceHandle | null>(null)
  const visible = useOverlayExit({
    config: ctx.config,
    isOpen: () => (ctx.api.getPopoutPositionerProps({ value })).hidden !== true,
    contentRef: panelRef,
    // 闸门的接入状态变了：next 有值是面板接入，为空是面板离场
    onPresence: (next) => {
      const previous = presenceRef.current
      presenceRef.current = next
      // 机器还没启动或已停机：不上报
      if (ctx.service.getStatus() !== 'Started')
        return
      // 面板接入：向机器登记
      if (next)
        ctx.service.send({ type: 'PRESENCE.SET', value, presence: next, connected: true })
      else if (previous)
        // 面板离场：用此前登记的那份闸门通知机器撤销
        ctx.service.send({ type: 'PRESENCE.SET', value, presence: previous, connected: false })
    },
  })
  useEffect(() => {
    const presence = presenceRef.current
    // 闸门还没接入或机器不在运行：不登记
    if (!presence || ctx.service.getStatus() !== 'Started')
      return
    ctx.service.send({ type: 'PRESENCE.SET', value, presence, connected: true })
    return () => {
      // 卸载或身份变化时撤销登记；机器已停机就不用再报
      if (ctx.service.getStatus() === 'Started')
        ctx.service.send({ type: 'PRESENCE.SET', value, presence, connected: false })
    }
  }, [ctx.service, value])

  const contentProps = ctx.api.getBranchContentProps({ value })
  // 平铺分支：没有定位层，原地渲染
  if (!ctx.api.isPopoutPanel(value)) {
    // 平铺分支没有定位层，原地渲染
    return <ul {...mergeReactProps(contentProps, rest)}>{children}</ul>
  }

  // 折叠态的弹出面板：定位层搬到浮层落点，逃开祖先的层叠上下文。
  // 收起跟着退场闸门走：定位层与面板的 hidden 都押后到退场动画播完
  const hidden = !visible || undefined
  // 关着的弹出面板不建视觉桥：折叠态下每个分支各有一个定位层
  return (
    <XhPortal container={container ?? ctx.portalContainer} present={visible}>
      <div {...ctx.api.getPopoutPositionerProps({ value })} hidden={hidden}>
        <ul
          {...mergeReactProps(
            contentProps,
            rest,
            { hidden, ref: (el: HTMLUListElement | null) => { panelRef.current = el } },
          )}
        >
          {children}
        </ul>
      </div>
    </XhPortal>
  )
}

export interface XhSideNavTooltipProps {
  /** 名称提示的 Portal 容器；优先于应用级配置。 */
  container?: () => Element | null
}
/**
 * 图标栏的名称提示：落成图标栏后，只剩图标的行悬停或聚焦时在行尾一侧显示行的标签。
 * 本体是一台内嵌的 Tooltip 机器（延时、接替窗口、提示组与定位全随 Tooltip），开合受控于侧栏；
 * 放一个即可，定位层搬到浮层落点，文字取 collection 里的标签，对读屏隐藏。
 */
export function XhSideNavTooltip({ container }: XhSideNavTooltipProps): ReactNode {
  const ctx = useSideNavContext()
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const positionerRef = useRef<HTMLElement | null>(null)
  const contentRef = useRef<HTMLElement | null>(null)
  const serviceRef = useRef<Service<TooltipSchema> | null>(null)
  // 放在 XhTooltipProvider 里就归它那一组，与页面上其余提示共用接替窗口
  const group = useContext(TooltipGroupContext)
  // 锚点是提示此刻对着的那一行，现查
  const nav = ctx.service
  const anchor = useCallback(() => findSideNavRowEl(nav, nav.context.get('tooltipValue')), [nav])

  const overlay = useOverlay({
    scope,
    idGenerator,
    initialOpen: false,
    isOpen: () => serviceRef.current?.state.matches('visible') ?? false,
    // 提示只参与 Escape 仲裁与栈顶判定：不陷焦点、不锁滚动、没有遮罩；对着的那一行记为本层分支
    layer: () => ({ kind: 'inline', branches: () => [anchor()].filter(Boolean) as Element[], isModal: () => false }),
    node: () => contentRef.current,
    // 给内嵌的提示机器注入定位引擎、锚点（当前对着的那一行）、浮层元素与提示组
    refs: (service) => {
      service.refs.set('position', createDeferredPositionEngine())
      service.refs.set('getAnchorEl', anchor)
      service.refs.set('getFloatingEl', () => positionerRef.current)
      service.refs.set('group', group)
    },
  })
  const hint = useMachine<TooltipSchema>(tooltipMachine, () => sideNavTooltipProps(nav), {
    scope,
    onCreate: overlay.onCreate as never,
  })
  serviceRef.current = hint

  // 交给根：行上的指针与焦点经根的连接层转给这台机器
  const { setTooltip } = ctx
  useIsomorphicLayoutEffect(() => {
    setTooltip(hint)
    return () => setTooltip(null)
  }, [setTooltip, hint])

  const api = connectSideNav(nav, reactNormalize, hint)
  // 指针进出装成原生监听器：移入提示要能撤销收起等待
  const bind = useNativeEvents(api.getTooltipContentProps())
  return (
    <XhPortal container={container ?? ctx.portalContainer} present={overlay.rendered}>
      <div
        {...mergeReactProps(
          api.getTooltipPositionerProps(),
          { ref: (el: HTMLDivElement | null) => { positionerRef.current = el } },
        )}
      >
        <div
          {...mergeReactProps(
            bind.attrs,
            { ref: bind.ref },
            {
              // 收起跟着退场闸门走：皮肤给 content 声明了 display，真正的收起落成内联 display
              hidden: !overlay.rendered || undefined,
              style: overlay.rendered ? undefined : { display: 'none' },
              ref: (el: HTMLDivElement | null) => { contentRef.current = el },
            },
          )}
        >
          {api.tooltipText}
        </div>
      </div>
    </XhPortal>
  )
}

export interface XhSideNavLinkTextProps extends ComponentPropsWithRef<'span'> {}
/** 链接文字 */
export function XhSideNavLinkText({ children, ...rest }: XhSideNavLinkTextProps): ReactNode {
  const ctx = useSideNavContext()
  return <span {...mergeReactProps(ctx.api.getLinkTextProps(), rest)}>{children}</span>
}

export interface XhSideNavLinkProps extends Omit<ComponentPropsWithRef<'a'>, 'value'>, AsChildProps {
  value: string
}
/** 导航链接。asChild 借用作者的子节点（如路由链接）作为链接，不再渲染自己的 `<a>`。 */
export function XhSideNavLink({ value, asChild, children, ...rest }: XhSideNavLinkProps): ReactNode {
  const ctx = useSideNavContext()
  // 身份报给外面的列表项与分组：搜索时它们据此决定整行、整组收不收
  const reportItem = useSideNavItemContext()
  useIsomorphicLayoutEffect(() => {
    // 外面没有列表项或分组需要知道身份：不上报
    if (!reportItem)
      return
    reportItem(value)
    return () => reportItem(null)
  }, [reportItem, value])
  useJoinGroup(value)
  // 链接的聚焦上报与指针进出（图标栏的名称提示）都不冒泡，改装成原生监听器
  const bind = useNativeEvents(
    ctx.api.getLinkProps({ value }),
    ['onFocus', 'onPointerEnter', 'onPointerLeave'],
  )
  const props = mergePartProps(mergeReactProps(bind.attrs, { ref: bind.ref }), rest)
  return renderAsChild(asChild, children, props, 'side-nav', (p, kids) => <a {...p}>{kids}</a>, { applyAnatomy: true })
}

/**
 * 结构里折叠态弹出面板的定位层：XhSideNavBranchContent 在弹出态自己渲出定位层并搬到浮层落点，
 * 这一层只把子层原样交下去，不另出节点。
 */
function SideNavStructurePositioner({ children }: { children?: ReactNode }): ReactNode {
  return children
}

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
 * 未给 children 时照 sideNavStructure 铺开的整棵导航树，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 搜索框、空态、分组与图标栏名称提示不在其中，要用时手写结构。
 */
function renderDefaultStructure(api: SideNavApi): ReactNode[] {
  return renderStructure(sideNavStructure(api), SIDE_NAV_PARTS, undefined, SIDE_NAV_INSTANCES)
}
