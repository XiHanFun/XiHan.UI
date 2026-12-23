/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { TabsActivationMode, TabsApi, TabsNode, TabsNodeMeta, TabsSchema, TabsStructureOptions, TabsVariant } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { tabsOverflowMenuProps, tabsStructure } from '@xihan-ui/headless'
import { useEffect, useRef } from 'react'
import { withXhConfig } from '../../config/config'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergePartProps, mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { XhIcon } from '../icon/icon'
import { XhMenuRoot } from '../menu/menu'
import { TabsProvider, useTabsContext } from './context'
import { useTabs } from './use-tabs'

type TabsProps = TabsSchema['props']

/** 根上自有的取值；defaultValue 与 dir 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue' | 'dir'>

export interface XhTabsRootProps extends RootElementProps {
  collection?: TabsNode[]
  value?: string | null
  defaultValue?: string | null
  orientation?: Orientation
  /** 标签带落在面板的哪一侧：start 在前、end 在后，轴向仍由 orientation 定。 */
  placement?: TabsProps['placement']
  /** 横排的标签按标签带的宽度平分。 */
  fullWidth?: boolean
  dir?: Direction
  /** automatic：方向键移动到哪个标签即选中哪个；manual：方向键只移动焦点，Enter / Space 才选中。 */
  activationMode?: TabsActivationMode
  loop?: boolean
  variant?: TabsVariant
  tone?: Tone
  size?: Size
  /** 标签可以拖动换位。整个标签都是拖动源，不另设把手。 */
  reorderable?: boolean
  /** 标签可关闭：点 close-trigger，或焦点落在标签上按 Delete / Backspace，即触发 tab-close。 */
  closable?: boolean
  /** 标签带之后露出新增钮：点 add-trigger 即触发 tab-add。 */
  addable?: boolean
  /** 面板内容等到对应标签第一次被选中才渲染。 */
  lazyMount?: boolean
  /** 标签被选走后卸掉面板内容。 */
  unmountOnExit?: boolean
  translations?: TabsProps['translations']
  onValueChange?: TabsProps['onValueChange']
  /** 换位是通知，标签序的真源在使用者的数据中。 */
  onTabMove?: TabsProps['onTabMove']
  /** 关闭同理：库不持有标签序，只发出意图。 */
  onTabClose?: TabsProps['onTabClose']
  /** 新增同理：库不建标签，只发出意图。 */
  onTabAdd?: TabsProps['onTabAdd']
  /** 每块面板的内容；未提供时为空面板。 */
  renderPanel?: (node: TabsNodeMeta) => ReactNode
  children?: ReactNode
}

/** 标签页根部件：合并全局配置后创建状态机并经上下文分发；没写子节点时按 collection 铺出标准结构。 */
export function XhTabsRoot({
  collection,
  value,
  defaultValue,
  orientation,
  placement,
  fullWidth,
  dir,
  activationMode,
  loop,
  variant,
  tone,
  size,
  reorderable,
  closable,
  addable,
  lazyMount,
  unmountOnExit,
  translations,
  onValueChange,
  onTabMove,
  onTabClose,
  onTabAdd,
  renderPanel,
  children,
  ...rest
}: XhTabsRootProps): ReactNode {
  const ctx = useTabs(withXhConfig('tabs', {
    collection,
    value,
    defaultValue,
    orientation,
    placement,
    fullWidth,
    dir,
    activationMode,
    loop,
    variant,
    tone,
    size,
    reorderable,
    closable,
    addable,
    lazyMount,
    unmountOnExit,
    translations,
    onValueChange,
    onTabMove,
    onTabClose,
    onTabAdd,
  }) as TabsProps)
  // children 里有真会画出东西的节点就照旧交给作者；只剩空白时当没写，照标准结构按数据铺开
  const body = slotPaints(children)
    ? children
    : renderDefaultStructure(ctx.api, { closable, addable }, renderPanel)
  return (
    <TabsProvider value={ctx}>
      <div {...mergeReactProps(ctx.api.getRootProps(), rest)}>{body}</div>
    </TabsProvider>
  )
}

XhTabsRoot.xhEvents = ['value-change', 'tab-move', 'tab-close', 'tab-add'] as const

export interface XhTabsListProps extends ComponentPropsWithRef<'div'> {}
/** 标签带：接上列表属性，焦点与滚轮装成原生监听，并把节点登记给机器去量指示条与溢出。 */
export function XhTabsList({ children, ...rest }: XhTabsListProps): ReactNode {
  const ctx = useTabsContext()
  // 容器的 onFocus 是 DOM 的 focus（不冒泡，只在容器自己得焦时接管）。React 的同名合成事件
  // 挂的是冒泡的 focusin，标签得焦也会把它叫起来，那一下会把焦点从标签抢回锚点上——
  // 装成原生监听器，到达路径才与另外两家一致。onFocusout 归到的 onBlur 本就是冒泡的 focusout，不动它。
  // onWheel 同样装成原生监听器：React 把 wheel 委派在根容器上且登记为被动监听器，
  // 标签带挪不动时要 preventDefault 拦住页面横向滚动，被动路径上那一下是空操作
  const bind = useNativeEvents(ctx.api.getListProps(), ['onFocus', 'onWheel'])
  return (
    <div
      {...mergeReactProps(
        bind.attrs,
        { ref: bind.ref },
        rest,
        { ref: (el: HTMLDivElement | null) => { ctx.listRef.current = el } },
      )}
    >
      {children}
    </div>
  )
}

export interface XhTabsIndicatorProps extends ComponentPropsWithRef<'div'> {}
/** 选中标签下的滑条：位置由状态机测量后写入内联样式；位于 list 中，以 list 为定位参照系。 */
export function XhTabsIndicator({ children, ...rest }: XhTabsIndicatorProps): ReactNode {
  const ctx = useTabsContext()
  return <div {...mergeReactProps(ctx.api.getIndicatorProps(), rest)}>{children}</div>
}

export interface XhTabsSeparatorProps extends ComponentPropsWithRef<'div'> {}
/** 标签之间的细分隔线，纯装饰。 */
export function XhTabsSeparator({ children, ...rest }: XhTabsSeparatorProps): ReactNode {
  const ctx = useTabsContext()
  return <div {...mergeReactProps(ctx.api.getSeparatorProps(), rest)}>{children}</div>
}

export interface XhTabsPrevTriggerProps extends ComponentPropsWithRef<'button'> {}
/**
 * 标签带的往前翻页钮：标签带放不下时露面，贴在起始端；没塞内容时由皮肤画一枚 chevron。
 * 放在 list 里、与标签平级；对读屏隐藏、不占 Tab 位——键盘用方向键在标签间移动即可。
 */
export function XhTabsPrevTrigger({ children, ...rest }: XhTabsPrevTriggerProps): ReactNode {
  const ctx = useTabsContext()
  return <button {...mergeReactProps(ctx.api.getPrevTriggerProps(), rest)}>{children}</button>
}

export interface XhTabsNextTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 标签带的往后翻页钮：与 XhTabsPrevTrigger 成对，贴在结束端。 */
export function XhTabsNextTrigger({ children, ...rest }: XhTabsNextTriggerProps): ReactNode {
  const ctx = useTabsContext()
  return <button {...mergeReactProps(ctx.api.getNextTriggerProps(), rest)}>{children}</button>
}

export interface XhTabsOverflowTriggerProps extends ComponentPropsWithRef<'button'> {}
/**
 * 标签带之后的「更多」钮：标签带放不下时露面，弹出的下拉列出此刻没有整个露在可见区里的标签，
 * 选中一项即选中那个标签并把它挪进可见区；放得下时收着。放在 root 里、紧跟 XhTabsList 之后（不放进 list：
 * tablist 只收 tab），自占一个 Tab 位。它同时是一张 Menu 的触发器——下拉的条目与落位由标签页的机器现给
 * （tabsOverflowMenuProps），钮按 asChild 接菜单的开合接线，自己的解剖不让位。不写内容时由皮肤画一枚横排三点。
 */
export function XhTabsOverflowTrigger({ children, ...rest }: XhTabsOverflowTriggerProps): ReactNode {
  const ctx = useTabsContext()
  // 登记在场：根据此换成网格
  usePartRegistration(ctx.registerTrailing)
  const trigger = (
    <button {...mergePartProps(ctx.api.getOverflowTriggerProps(), rest)}>
      {children}
    </button>
  )
  return <XhMenuRoot {...tabsOverflowMenuProps(ctx.service)} triggerAsChild trigger={trigger} />
}

export interface XhTabsAddTriggerProps extends ComponentPropsWithRef<'button'> {}
/**
 * 标签带之后的新增钮：addable 时露面，点按（键盘 Enter / Space 走原生按钮的激活）触发 tab-add，焦点留在钮上。
 * 放在 root 里、排在 XhTabsList 之后（不放进 list：tablist 只收 tab），自占一个 Tab 位；与 XhTabsOverflowTrigger
 * 并用时一般排在它之后。不写内容时由皮肤画一枚加号。
 */
export function XhTabsAddTrigger({ children, ...rest }: XhTabsAddTriggerProps): ReactNode {
  const ctx = useTabsContext()
  // 登记在场：根据此换成网格
  usePartRegistration(ctx.registerTrailing)
  return <button {...mergeReactProps(ctx.api.getAddTriggerProps(), rest)}>{children}</button>
}

export interface XhTabsLiveRegionProps extends ComponentPropsWithRef<'div'> {}
/**
 * 拖动过程的读屏播报区，视觉上不可见。
 *
 * 放在 root 中、与 list 部件平级。它必须在拖动开始之前就在 DOM 上：
 * 读屏不播报后插入的节点，等到拖起才渲染等于没有。
 */
export function XhTabsLiveRegion({ ...rest }: XhTabsLiveRegionProps): ReactNode {
  const ctx = useTabsContext()
  return (
    <div {...mergeReactProps(ctx.api.getLiveRegionProps(), rest)}>
      {ctx.api.announcement}
    </div>
  )
}

export interface XhTabsTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'value'> {
  value: string
  /** 默认交给 connect 查询 collection，写死 false 会覆盖数据中的禁用。 */
  disabled?: boolean
}
/** 单个标签：接上标签属性，焦点监听走原生，并在 value 变化或卸载时向机器同步焦点归属。 */
export function XhTabsTrigger({ value, disabled, children, ...rest }: XhTabsTriggerProps): ReactNode {
  const ctx = useTabsContext()
  const itemEl = useRef<HTMLElement | null>(null)
  const previous = useRef(value)

  // 本节点持有焦点时，value 变更重报焦点标签
  useEffect(() => {
    const prev = previous.current
    previous.current = value
    // value 没变：不用重报
    if (prev === value)
      return
    const svc = ctx.service
    // 机器还没启动或已停机：不发事件
    if (svc.getStatus() !== 'Started')
      return
    // 只有本标签正持有焦点才重报，免得把焦点标签错记成别的
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      svc.send({ type: 'TRIGGER.FOCUS', value })
  }, [ctx.service, value])

  // 卸载时上报列表失焦：按「本节点当下正持有焦点」判定，不按 value 比对
  useIsomorphicLayoutEffect(() => () => {
    const svc = ctx.service
    // 机器还没启动或已停机：不发事件
    if (svc.getStatus() !== 'Started')
      return
    // 被卸掉的标签正持有焦点：通知列表失焦，免得 focusedValue 指向已不存在的节点
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      svc.send({ type: 'LIST.BLUR' })
  }, [ctx.service])

  // 标签自己的 onFocus 同样是不冒泡的 DOM focus：改装成原生监听器，与另外两家同一条到达路径
  const bind = useNativeEvents(
    ctx.api.getTriggerProps({ value, disabled }),
    ['onFocus'],
  )

  return (
    <button
      {...mergeReactProps(
        bind.attrs,
        { ref: bind.ref },
        rest,
        { ref: (el: HTMLButtonElement | null) => { itemEl.current = el } },
      )}
    >
      {children}
    </button>
  )
}

export interface XhTabsCloseTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'value'> {
  /** 所属标签的 value。 */
  value: string
  /** 默认交给 connect 查询 collection，与所属标签同一条来路。 */
  disabled?: boolean
}
/**
 * 标签的关闭钮：紧跟在所属 XhTabsTrigger 之后、与它平级，写同一个 value；没塞内容时由皮肤画一枚叉。
 * 对读屏隐藏、不占 Tab 位——键盘用标签上的 Delete / Backspace。closable 关闭时收起。
 */
export function XhTabsCloseTrigger({ value, disabled, children, ...rest }: XhTabsCloseTriggerProps): ReactNode {
  const ctx = useTabsContext()
  return (
    <button
      {...mergeReactProps(
        ctx.api.getCloseTriggerProps({ value, disabled }),
        rest,
      )}
    >
      {children}
    </button>
  )
}

export interface XhTabsTabDragTriggerProps extends Omit<ComponentPropsWithRef<'span'>, 'value'> {
  /** 所属标签的 value。 */
  value: string
}
/**
 * 标签拖拽把手。放在标签中，自带 touch-action: none，按下即拖动，不等待激活距离。
 * 对读屏隐藏、也不占 Tab 位；键盘换位由标签上的 Alt + 方向键承担。
 * 整个标签拖动的路径照常可用，把手是叠加的第二个入口。
 */
export function XhTabsTabDragTrigger({ value, children, ...rest }: XhTabsTabDragTriggerProps): ReactNode {
  const ctx = useTabsContext()
  return (
    <span
      {...mergeReactProps(
        ctx.api.getTabDragTriggerProps({ value }),
        rest,
      )}
    >
      {children}
    </span>
  )
}

export interface XhTabsContentProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
}
/** 标签对应的面板：节点常在，内容渲不渲染由 connect 按 lazyMount / unmountOnExit 判定。 */
export function XhTabsContent({ value, children, ...rest }: XhTabsContentProps): ReactNode {
  const ctx = useTabsContext()
  // 面板节点常在；里面的内容按 lazyMount / unmountOnExit 由 connect 判定渲不渲染
  return (
    <div {...mergeReactProps(ctx.api.getContentProps({ value }), rest)}>
      {ctx.api.isContentMounted(value) ? children : null}
    </div>
  )
}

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
 * 未写 children 时照 tabsStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 面板内容经 renderPanel，未给时为空面板。能关的标签后面跟一枚关闭钮，addable 时标签带之后跟一颗新增钮。
 */
function renderDefaultStructure(api: TabsApi, options: Pick<TabsStructureOptions, 'closable' | 'addable'>, renderPanel?: (node: TabsNodeMeta) => ReactNode): ReactNode[] {
  const nodes = tabsStructure(api, { ...options, slotted: name => name === 'panel' && renderPanel != null })
  return renderStructure(nodes, TABS_PARTS, node =>
    node.slot?.name === 'panel' ? renderPanel?.(node.data as TabsNodeMeta) : undefined, TABS_INSTANCES)
}
