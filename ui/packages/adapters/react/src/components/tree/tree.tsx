/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CascadeStrategy, ControlVariant, Direction, Orientation, Service, Size } from '@xihan-ui/core'
import type { CollectionVirtualizer, TreeApi, TreeNode, TreeSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode, RefObject } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { treeStructure } from '@xihan-ui/headless'
import { useEffect, useMemo, useRef } from 'react'
import { withXhConfig } from '../../config/config'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { machineHostRef } from '../../runtime/use-machine'
import { TreeNodeProvider, TreeProvider, useTreeContext, useTreeNodeContext } from './context'
import { useTree } from './use-tree'

type TreeProps = TreeSchema['props']

/** 服务端没有提交这一步，layout effect 替换为永不执行的 useEffect，避开 React 的警告。 */

/** 函数式 children 的载荷：可见行序列与展开、选中、焦点状态，以及按值判定与展开、收起、选中的动作。 */
export type TreeRootSlotProps = Pick<
  TreeApi,
  | 'visibleNodes'
  | 'searching'
  | 'expandedValue'
  | 'selection'
  | 'checked'
  | 'focusedValue'
  | 'isExpanded'
  | 'isSelected'
  | 'isChecked'
  | 'isIndeterminate'
  | 'expand'
  | 'collapse'
  | 'expandAll'
  | 'collapseAll'
  | 'select'
  | 'toggleChecked'
>

/** 本节点持有焦点时，value 变更重新报告焦点节点，卸载时上报整树失焦。 */
function useNodeFocusReport(
  service: Service<TreeSchema>,
  el: RefObject<HTMLElement | null>,
  value: string,
): void {
  const previous = useRef(value)
  useEffect(() => {
    const prev = previous.current
    previous.current = value
    // value 没变：不用重报
    if (prev === value)
      return
    // 机器已停机（整棵树卸载中）：不再送事件
    if (service.getStatus() !== 'Started')
      return
    // 本节点此刻持有焦点：把焦点锚点改报成新 value
    if (el.current && service.scope.getActiveElement() === el.current)
      service.send({ type: 'NODE.FOCUS', value })
  }, [service, el, value])

  // 按「本节点当下正持有焦点」判定，不按 value 比对。
  // 用 layout effect：节点从文档里摘掉之前它的清理就跑完了，此刻焦点还在它身上；
  // 排到 passive 那一档就晚了，那时节点已经离场、焦点早掉回 body
  useIsomorphicLayoutEffect(() => () => {
    // 整棵树一起卸载时根部件先停机，此刻送事件会在 dev 下抛
    if (service.getStatus() !== 'Started')
      return
    // 虚拟化时节点会被回收复用，离场不代表焦点离开：不上报
    if (service.prop('virtualizer'))
      return
    if (el.current && service.scope.getActiveElement() === el.current)
      service.send({ type: 'TREE.BLUR' })
  }, [service, el])
}

export interface XhTreeRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultChecked'> {
  collection?: TreeNode[]
  /** 标题：不写 children 时铺进标准结构的 label；手写结构时用 XhTreeLabel。 */
  label?: ReactNode
  /** 取回 `hasChildren: true` 分支的直接子项；首次展开自动调用，失败后显式重试。 */
  loadChildren?: TreeProps['loadChildren']
  virtualizer?: CollectionVirtualizer
  /** 外框形态：outline 带描边与底色（默认），subtle 淡底无描边，ghost 去掉描边与底色只保留行。 */
  variant?: ControlVariant
  /** 尺寸：sm / md / lg，默认 md。行高、行内内衬、字号、指示符盒与层级缩进随档。 */
  size?: Size
  expandedValue?: string[]
  defaultExpandedValue?: string[]
  /** 初始展开全部已有子项的分支；数据晚到时等第一份非空的 collection。给了 defaultExpandedValue 时以它为准，受控时无效。 */
  defaultExpandAll?: boolean
  selection?: string[]
  defaultSelection?: string[]
  /** 选择模式，默认 single：multiple 点击切换；extended 点击换选、Ctrl/Cmd 点击加选、Shift 点击连选。 */
  selectionMode?: TreeSchema['props']['selectionMode']
  /** 可勾选：行首勾选框与选中分开。点行与确认键选中（看详情），只有点勾选框与空格改勾选集合。 */
  checkable?: boolean
  /** 勾选集合，checkable 下生效；提供即受控。 */
  checked?: string[]
  defaultChecked?: string[]
  /** 末端层的排布方式，默认 vertical；horizontal 使子节点全为叶子的层并排铺开。 */
  leafOrientation?: Orientation
  cascade?: boolean
  checkedStrategy?: CascadeStrategy
  expandOnClick?: boolean
  disabled?: boolean
  loading?: boolean
  /** 正在取子节点的分支：在其中的分支报告 aria-busy，展开箭头换成转圈。 */
  loadingValue?: string[]
  /** 连接线：父节点展开箭头的中线向下引一道竖线，每个子节点横出一段接到行首，最后一个子节点止于行中线。 */
  lines?: boolean
  loop?: boolean
  typeahead?: boolean
  dir?: Direction
  /** 节点可以拖动移动。整个节点都是拖动源，不另设把手。 */
  nodeReorderable?: boolean
  /** 本次移动是否允许。收到的是折算后的落点（移动到哪个父节点下的第几位）。未提供时全部允许。 */
  allowNodeDrop?: TreeProps['allowNodeDrop']
  /** 检索词：非空即按 filter 把树裁到只剩命中的那几枝，祖先保留并自动展开；搜索视图的展开单独记，清空即回到原来的展开态。树自己不带输入框。 */
  filterText?: string
  /** 自定义匹配规则；缺省为标签大小写不敏感包含。 */
  filter?: TreeProps['filter']
  translations?: TreeProps['translations']
  onExpandedValueChange?: TreeProps['onExpandedValueChange']
  onSelectionChange?: TreeProps['onSelectionChange']
  onCheckedChange?: TreeProps['onCheckedChange']
  /** 移动是通知，节点顺序的真源在使用者的数据中。 */
  onNodeMove?: TreeProps['onNodeMove']
  onBranchLoadStart?: TreeProps['onBranchLoadStart']
  onBranchLoad?: TreeProps['onBranchLoad']
  onBranchLoadError?: TreeProps['onBranchLoadError']
  children?: SlotChildren<TreeRootSlotProps>
}

/** 树根部件：建出机器并经上下文分给各子部件；没写 children 时铺标准结构，写了就把状态与方法交给 children 函数。 */
export function XhTreeRoot({
  collection,
  label,
  loadChildren,
  virtualizer,
  variant,
  size,
  expandedValue,
  defaultExpandedValue,
  defaultExpandAll,
  selection,
  defaultSelection,
  selectionMode,
  checkable,
  checked,
  defaultChecked,
  leafOrientation,
  cascade,
  checkedStrategy,
  expandOnClick,
  disabled,
  loading,
  loadingValue,
  lines,
  loop,
  typeahead,
  dir,
  nodeReorderable,
  allowNodeDrop,
  filterText,
  filter,
  translations,
  onExpandedValueChange,
  onSelectionChange,
  onCheckedChange,
  onNodeMove,
  onBranchLoadStart,
  onBranchLoad,
  onBranchLoadError,
  children,
  ...rest
}: XhTreeRootProps): ReactNode {
  // 叠上全局配置缺省，建出树机器
  const ctx = useTree(withXhConfig('tree', {
    collection,
    loadChildren,
    virtualizer,
    variant,
    size,
    expandedValue,
    defaultExpandedValue,
    defaultExpandAll,
    selection,
    defaultSelection,
    selectionMode,
    checkable,
    checked,
    defaultChecked,
    leafOrientation,
    cascade,
    checkedStrategy,
    expandOnClick,
    disabled,
    loading,
    loadingValue,
    lines,
    loop,
    typeahead,
    dir,
    nodeReorderable,
    allowNodeDrop,
    filterText,
    filter,
    translations,
    onExpandedValueChange,
    onSelectionChange,
    onCheckedChange,
    onNodeMove,
    onBranchLoadStart,
    onBranchLoad,
    onBranchLoadError,
  }) as TreeProps)
  const api = ctx.api
  // 根节点接上机器宿主 ref（用来识别外层禁用的 fieldset）；没写 children 就铺标准结构
  return (
    <TreeProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {/* 没写 children 时铺标准结构 */}
        {children === undefined
          ? renderDefaultStructure(api, label)
          : renderSlot(children, {
              visibleNodes: api.visibleNodes,
              searching: api.searching,
              expandedValue: api.expandedValue,
              selection: api.selection,
              checked: api.checked,
              focusedValue: api.focusedValue,
              isExpanded: api.isExpanded,
              isSelected: api.isSelected,
              isChecked: api.isChecked,
              isIndeterminate: api.isIndeterminate,
              expand: api.expand,
              collapse: api.collapse,
              expandAll: api.expandAll,
              collapseAll: api.collapseAll,
              select: api.select,
              toggleChecked: api.toggleChecked,
            })}
      </div>
    </TreeProvider>
  )
}

XhTreeRoot.xhEvents = ['expanded-value-change', 'selection-change', 'checked-change', 'node-move', 'branch-load-start', 'branch-load', 'branch-load-error'] as const

export interface XhTreeLabelProps extends ComponentPropsWithRef<'span'> {}
/** 标题：渲染后向树登记，可聚焦部件的 aria-labelledby 才会指过来。 */
export function XhTreeLabel({ children, ...rest }: XhTreeLabelProps): ReactNode {
  const ctx = useTreeContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return <span {...mergeReactProps(ctx.api.getLabelProps(), rest)}>{children}</span>
}

export interface XhTreeTreeProps extends ComponentPropsWithRef<'div'> {}
/** 树容器（role=tree）：键盘与焦点转投都收口在这里。 */
export function XhTreeTree({ children, ...rest }: XhTreeTreeProps): ReactNode {
  const ctx = useTreeContext()
  // 容器的 onFocus 是 DOM 的 focus（不冒泡，只在容器自己得焦时接管）。React 的同名合成事件
  // 挂的是冒泡的 focusin，节点得焦也会把它叫起来，那一下会把焦点从节点抢回锚点上
  const bind = useNativeEvents(ctx.api.getTreeProps(), ['onFocus'])
  return (
    <div {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
      {children}
    </div>
  )
}

export interface XhTreeEmptyProps extends ComponentPropsWithRef<'div'> {}
/** 空态占位：写在 root 中、tree 的兄弟，不进入 role=tree 的拥有关系。 */
export function XhTreeEmpty({ children, ...rest }: XhTreeEmptyProps): ReactNode {
  const ctx = useTreeContext()
  return <div {...mergeReactProps(ctx.api.getEmptyProps(), rest)}>{children}</div>
}

export interface XhTreeLoadingProps extends ComponentPropsWithRef<'div'> {}
/** 在途占位：与空态占位同一个位置，取数期间显示。 */
export function XhTreeLoading({ children, ...rest }: XhTreeLoadingProps): ReactNode {
  const ctx = useTreeContext()
  return <div {...mergeReactProps(ctx.api.getLoadingProps(), rest)}>{children}</div>
}

export interface XhTreeLiveRegionProps extends ComponentPropsWithRef<'div'> {}
/**
 * 拖动过程的读屏播报区，视觉上不可见。
 *
 * 放在 root 中、与 tree 部件平级。它必须在拖动开始之前就在 DOM 上：
 * 读屏不播报后插入的节点，等到拾起才渲染等于没有。
 */
export function XhTreeLiveRegion({ children, ...rest }: XhTreeLiveRegionProps): ReactNode {
  const ctx = useTreeContext()
  return (
    <div {...mergeReactProps(ctx.api.getLiveRegionProps(), rest)}>
      {children ?? ctx.api.announcement}
    </div>
  )
}

export interface XhTreeItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
}
/** 叶子节点：按 value 定身份，聚焦上报改装成原生监听器，并在 value 变更与卸载时向机器报告焦点。 */
export function XhTreeItem({ value, children, ...rest }: XhTreeItemProps): ReactNode {
  const ctx = useTreeContext()
  const node = useMemo(() => ({ value }), [value])
  const el = useRef<HTMLElement | null>(null)
  // 节点的聚焦上报不冒泡，改装成原生监听器
  const bind = useNativeEvents(ctx.api.getItemProps(node), ['onFocus'])
  useNodeFocusReport(ctx.service, el, value)
  return (
    <TreeNodeProvider value={node}>
      <div
        {...mergeReactProps(
          bind.attrs,
          rest,
          { ref: bind.ref },
          { ref: (n: HTMLDivElement | null) => { el.current = n } },
        )}
      >
        {children}
      </div>
    </TreeNodeProvider>
  )
}

export interface XhTreeItemTextProps extends ComponentPropsWithRef<'span'> {}
/** 叶子文字：取本节点的文字属性。 */
export function XhTreeItemText({ children, ...rest }: XhTreeItemTextProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getItemTextProps(node), rest)}>{children}</span>
}

/** 条目的第 2 行副文本，跨文字槽、走 muted 档。 */
export interface XhTreeItemDescriptionProps extends ComponentPropsWithRef<'span'> {}
/** 叶子副文本：第二行说明。 */
export function XhTreeItemDescription({ children, ...rest }: XhTreeItemDescriptionProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getItemDescriptionProps(node), rest)}>{children}</span>
}

/** 条目行尾的作者内容（计数、徽标）。 */
export interface XhTreeItemSuffixProps extends ComponentPropsWithRef<'span'> {}
/** 叶子行尾内容：计数、徽标之类由作者给的部分。 */
export function XhTreeItemSuffix({ children, ...rest }: XhTreeItemSuffixProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getItemSuffixProps(node), rest)}>{children}</span>
}

export interface XhTreeNodeDragTriggerProps extends ComponentPropsWithRef<'span'> {}
/**
 * 节点拖拽把手。放在节点中，自带 touch-action: none，按下即拖动，不等待激活距离。
 * 对读屏隐藏、也不占 Tab 位；键盘移动由树上的 Alt + 方向键承担。
 * 整个节点拖动的路径照常可用，把手是叠加的第二个入口。
 */
export function XhTreeNodeDragTrigger({ children, ...rest }: XhTreeNodeDragTriggerProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getNodeDragTriggerProps(node), rest)}>{children}</span>
}

export interface XhTreeItemIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 叶子行尾的选中标记（对号或勾选方框）。 */
export function XhTreeItemIndicator({ children, ...rest }: XhTreeItemIndicatorProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getItemIndicatorProps(node), rest)}>{children}</span>
}

export interface XhTreeBranchProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
}
/** 分支自身也是 treeitem，供其子部件读取；子节点各自再挂一层。 */
export function XhTreeBranch({ value, children, ...rest }: XhTreeBranchProps): ReactNode {
  const ctx = useTreeContext()
  const node = useMemo(() => ({ value }), [value])
  const el = useRef<HTMLElement | null>(null)
  // 节点的聚焦上报不冒泡，改装成原生监听器
  const bind = useNativeEvents(ctx.api.getBranchProps(node), ['onFocus'])
  useNodeFocusReport(ctx.service, el, value)
  return (
    <TreeNodeProvider value={node}>
      <div
        {...mergeReactProps(
          bind.attrs,
          rest,
          { ref: bind.ref },
          { ref: (n: HTMLDivElement | null) => { el.current = n } },
        )}
      >
        {children}
        <TreeBranchFeedback />
      </div>
    </TreeNodeProvider>
  )
}

export interface XhTreeBranchControlProps extends ComponentPropsWithRef<'div'> {}
/** 分支控制行：分支自己这一行（箭头、文字、标记），点击选中并可切换展开。 */
export function XhTreeBranchControl({ children, ...rest }: XhTreeBranchControlProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchControlProps(node), rest)}>{children}</div>
}

export interface XhTreeBranchTriggerProps extends ComponentPropsWithRef<'span'> {}
/** 展开箭头的触发区：点击只切换展开，不选中。 */
export function XhTreeBranchTrigger({ children, ...rest }: XhTreeBranchTriggerProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getBranchTriggerProps(node), rest)}>{children}</span>
}

export interface XhTreeBranchIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 展开箭头图标：只是视觉部件，随展开态旋转。 */
export function XhTreeBranchIndicator({ children, ...rest }: XhTreeBranchIndicatorProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getBranchIndicatorProps(node), rest)}>{children}</span>
}

export interface XhTreeBranchDescriptionProps extends ComponentPropsWithRef<'span'> {}
/** 分支行的第 2 行副文本，与叶子的说明同一档 */
export function XhTreeBranchDescription({ children, ...rest }: XhTreeBranchDescriptionProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getBranchDescriptionProps(node), rest)}>{children}</span>
}

export interface XhTreeBranchTextProps extends ComponentPropsWithRef<'span'> {}
/** 分支文字：取本分支的文字属性。 */
export function XhTreeBranchText({ children, ...rest }: XhTreeBranchTextProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <span {...mergeReactProps(ctx.api.getBranchTextProps(node), rest)}>{children}</span>
}

export interface XhTreeBranchContentProps extends ComponentPropsWithRef<'div'> {}
/** 收起只加 hidden，不卸载子树节点。 */
export function XhTreeBranchContent({ children, ...rest }: XhTreeBranchContentProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchContentProps(node), rest)}>{children}</div>
}

export interface XhTreeBranchLoadingProps extends ComponentPropsWithRef<'div'> {}
/** 懒分支取数中的提示：取数相位为 loading 时才露面。 */
export function XhTreeBranchLoading({ children, ...rest }: XhTreeBranchLoadingProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchLoadingProps(node), rest)}>{children ?? ctx.api.translations.loading}</div>
}

export interface XhTreeBranchErrorProps extends ComponentPropsWithRef<'div'> {}
/** 懒分支取数失败的提示：相位为 error 时才露面。 */
export function XhTreeBranchError({ children, ...rest }: XhTreeBranchErrorProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchErrorProps(node), rest)}>{children ?? ctx.api.translations.branchError}</div>
}

export interface XhTreeBranchRetryTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 重试按钮：取数失败时露面，点击重新取数。 */
export function XhTreeBranchRetryTrigger({ children, ...rest }: XhTreeBranchRetryTriggerProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <button {...mergeReactProps(ctx.api.getBranchRetryTriggerProps(node), rest)}>{children ?? ctx.api.translations.retry}</button>
}

export interface XhTreeBranchEmptyProps extends ComponentPropsWithRef<'div'> {}
/** 懒分支取回后没有子项的提示：相位为 loaded 且为空时才露面。 */
export function XhTreeBranchEmpty({ children, ...rest }: XhTreeBranchEmptyProps): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchEmptyProps(node), rest)}>{children ?? ctx.api.translations.branchEmpty}</div>
}

/** 懒分支的四种取数反馈：分支自己补在控制行与子层之后，手写结构与标准结构都一样；不是懒分支时不补。 */
function TreeBranchFeedback(): ReactNode {
  const ctx = useTreeContext()
  const node = useTreeNodeContext()
  // 不是懒分支：不补取数反馈
  if (ctx.api.branchLoadState(node.value) == null)
    return null
  return (
    <>
      <XhTreeBranchLoading />
      <XhTreeBranchError />
      <XhTreeBranchRetryTrigger />
      <XhTreeBranchEmpty />
    </>
  )
}

/** 标准结构里各部件对应的组件。 */
const TREE_PARTS = {
  'label': XhTreeLabel,
  'tree': XhTreeTree,
  'item': XhTreeItem,
  'item-text': XhTreeItemText,
  'item-description': XhTreeItemDescription,
  'item-indicator': XhTreeItemIndicator,
  'branch': XhTreeBranch,
  'branch-control': XhTreeBranchControl,
  'branch-trigger': XhTreeBranchTrigger,
  'branch-text': XhTreeBranchText,
  'branch-description': XhTreeBranchDescription,
  'branch-content': XhTreeBranchContent,
}

/**
 * 未写 children 时照 treeStructure 铺开的整套结构：标题与整棵树，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 标题是字符串时铺成 label 的文字，是别的节点时作为 label 的内容；没给时不铺标题。
 */
function renderDefaultStructure(api: TreeApi, label: ReactNode): ReactNode[] {
  const nodes = treeStructure(api, {
    label: typeof label === 'string' ? label : undefined,
    slotted: name => name === 'label' && label != null && typeof label !== 'string',
  })
  return renderStructure(nodes, TREE_PARTS, node => node.slot?.name === 'label' ? label : undefined)
}
