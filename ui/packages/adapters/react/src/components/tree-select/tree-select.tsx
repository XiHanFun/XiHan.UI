/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Service, Size, Tone } from '@xihan-ui/core'
import type { CollectionVirtualizer, TreeSelectApi, TreeSelectNode, TreeSelectSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode, RefObject } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { treeSelectStructure } from '@xihan-ui/headless'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { withXhConfig } from '../../config/config'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { renderSlot, slotIsPlainText } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { TreeSelectContentProvider, TreeSelectNodeProvider, TreeSelectProvider, TreeSelectTagProvider, useTreeSelectContentContext, useTreeSelectContext, useTreeSelectNodeContext, useTreeSelectTagContext } from './context'
import { useTreeSelect } from './use-tree-select'

type TreeSelectProps = TreeSelectSchema['props']

/** 函数式 children 的载荷：展开与选中状态、可见行序列、搜索视图、多选的可见标签与折起的个数、节点状态判定与写值方法。 */
export type TreeSelectRootSlotProps = Pick<
  TreeSelectApi,
  | 'open'
  | 'searching'
  | 'inputValue'
  | 'value'
  | 'expandedValue'
  | 'visibleNodes'
  | 'focusedValue'
  | 'empty'
  | 'loading'
  | 'displayText'
  | 'canClear'
  | 'tags'
  | 'overflowCount'
  | 'overflowText'
  | 'isSelected'
  | 'isIndeterminate'
  | 'isExpanded'
  | 'branchLoadState'
  | 'setOpen'
  | 'setValue'
  | 'setExpandedValue'
  | 'setInputValue'
  | 'expand'
  | 'collapse'
  | 'expandAll'
  | 'collapseAll'
  | 'retryBranch'
  | 'select'
  | 'clear'
  | 'deselect'
>

/** 本节点持有焦点时，value 变更重新报告焦点节点，卸载时上报焦点丢失；挂载与卸载经根上的登记表计数。 */
function useNodeFocusReport(
  service: Service<TreeSelectSchema>,
  registerNode: (value: string) => () => void,
  el: RefObject<HTMLElement | null>,
  value: string,
): void {
  const previous = useRef(value)
  useEffect(() => {
    const prev = previous.current
    previous.current = value
    // 值没变：不用重新上报
    if (prev === value)
      return
    // 机器还没启动或已停机：此刻送事件会出错，先不报
    if (service.getStatus() !== 'Started')
      return
    // 值变了而且本节点正持有焦点：把焦点节点改报成新值
    if (el.current && service.scope.getActiveElement() === el.current)
      service.send({ type: 'NODE.FOCUS', value })
  }, [service, el, value])

  // 按「本节点当下正持有焦点」判定，不按 value 比对
  useIsomorphicLayoutEffect(() => () => {
    // 机器已停机（整组一起卸载，根部件先停）：不再送事件
    if (service.getStatus() !== 'Started')
      return
    // 卸载时本节点正持有焦点：上报焦点丢失
    if (el.current && service.scope.getActiveElement() === el.current)
      service.send({ type: 'NODE.LOST' })
  }, [service, el])

  useIsomorphicLayoutEffect(() => registerNode(value), [registerNode, value])
}

export interface XhTreeSelectRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  collection?: TreeSelectNode[]
  /** 完整 collection 与 Virtualizer 的焦点桥；count 必须等于当前 visibleNodes.length。 */
  virtualizer?: CollectionVirtualizer
  loadChildren?: TreeSelectProps['loadChildren']
  /** 标题文字。提供后不必再写 label 部件。 */
  label?: ReactNode
  /** 自动渲染树中是否带清空按钮；手写部件不使用它，写了节点即可清空。 */
  clearable?: boolean
  value?: string | string[]
  defaultValue?: string | string[]
  expandedValue?: string[]
  defaultExpandedValue?: string[]
  /** 初始展开全部已有子项的分支；数据晚到时等第一份非空的 collection。给了 defaultExpandedValue 时以它为准，受控时无效。 */
  defaultExpandAll?: boolean
  open?: boolean
  defaultOpen?: boolean
  multiple?: boolean
  /** 多选标签最多显示的数量，其余折进 +N；默认 3。 */
  maxTagCount?: number
  /** 多选下最多选几项，只在不开 cascade 时生效：选满后没选中的节点选不进去（仍可落焦、分支照常展开），已选的照旧可以去掉；只拦用户这一路的加选。小于 1 时不设上限，单选下不生效。 */
  maxSelected?: number
  /** 浮层内搜索：展开时焦点先落在搜索框上，输入即把树裁到只剩命中的那几枝。 */
  searchable?: boolean
  /** 自定义匹配规则；缺省为标签大小写不敏感包含。 */
  filter?: TreeSelectProps['filter']
  cascade?: boolean
  checkedStrategy?: TreeSelectProps['checkedStrategy']
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  /** 必填：trigger 报告 aria-required，没选值时补一份带原生 required 的占位影子。 */
  required?: boolean
  loading?: boolean
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  placeholder?: string
  translations?: TreeSelectProps['translations']
  placement?: Placement
  offset?: number
  loop?: boolean
  /** 第一次展开时才挂载 content 里的树与搜索框，默认 false。 */
  lazyMount?: boolean
  /** 收起动画播完后卸载 content 里的树与搜索框，默认 false；下次展开重新挂载。 */
  unmountOnExit?: boolean
  dir?: Direction
  name?: string
  /** 显式关联的原生表单 ID。 */
  form?: string
  onValueChange?: TreeSelectProps['onValueChange']
  /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
  onClear?: () => void
  onExpandedValueChange?: TreeSelectProps['onExpandedValueChange']
  onOpenChange?: TreeSelectProps['onOpenChange']
  onBranchLoadStart?: TreeSelectProps['onBranchLoadStart']
  onBranchLoad?: TreeSelectProps['onBranchLoad']
  onBranchLoadError?: TreeSelectProps['onBranchLoadError']
  children?: SlotChildren<TreeSelectRootSlotProps>
}

/** 树选择根部件：建好机器与上下文；没写子节点时按数据铺标准结构，写了就把状态交给 children 自己排。 */
export function XhTreeSelectRoot({
  ariaLabel,
  collection,
  virtualizer,
  loadChildren,
  label,
  clearable,
  value,
  defaultValue,
  expandedValue,
  defaultExpandedValue,
  defaultExpandAll,
  open,
  defaultOpen,
  multiple,
  maxTagCount,
  maxSelected,
  searchable,
  filter,
  cascade,
  checkedStrategy,
  disabled,
  readOnly,
  invalid,
  required,
  loading,
  variant,
  tone,
  size,
  placeholder,
  translations,
  placement,
  offset,
  loop,
  lazyMount,
  unmountOnExit,
  dir,
  name,
  form,
  onValueChange,
  onClear,
  onExpandedValueChange,
  onOpenChange,
  onBranchLoadStart,
  onBranchLoad,
  onBranchLoadError,
  children,
  ...rest
}: XhTreeSelectRootProps): ReactNode {
  const ctx = useTreeSelect(withXhConfig('tree-select', useFormControlProps({
    ariaLabel,
    collection,
    virtualizer,
    loadChildren,
    clearable,
    value,
    defaultValue,
    expandedValue,
    defaultExpandedValue,
    defaultExpandAll,
    open,
    defaultOpen,
    multiple,
    maxTagCount,
    maxSelected,
    searchable,
    filter,
    cascade,
    checkedStrategy,
    disabled,
    readOnly,
    invalid,
    required,
    loading,
    variant,
    tone,
    size,
    placeholder,
    translations,
    placement,
    offset,
    loop,
    lazyMount,
    unmountOnExit,
    dir,
    name,
    form,
    onValueChange,
    onClear,
    onExpandedValueChange,
    onOpenChange,
    onBranchLoadStart,
    onBranchLoad,
    onBranchLoadError,
  })) as TreeSelectProps)
  const api = ctx.api

  const body = children != null
    ? renderSlot(children, {
        open: api.open,
        searching: api.searching,
        inputValue: api.inputValue,
        value: api.value,
        expandedValue: api.expandedValue,
        visibleNodes: api.visibleNodes,
        focusedValue: api.focusedValue,
        empty: api.empty,
        loading: api.loading,
        displayText: api.displayText,
        canClear: api.canClear,
        tags: api.tags,
        overflowCount: api.overflowCount,
        overflowText: api.overflowText,
        isSelected: api.isSelected,
        isIndeterminate: api.isIndeterminate,
        isExpanded: api.isExpanded,
        branchLoadState: api.branchLoadState,
        setOpen: api.setOpen,
        setValue: api.setValue,
        setExpandedValue: api.setExpandedValue,
        setInputValue: api.setInputValue,
        expand: api.expand,
        collapse: api.collapse,
        expandAll: api.expandAll,
        collapseAll: api.collapseAll,
        retryBranch: api.retryBranch,
        select: api.select,
        clear: api.clear,
        deselect: api.deselect,
      })
    : renderDefaultStructure(api, label, !!clearable, !!searchable)

  return (
    <TreeSelectProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {body}
      </div>
    </TreeSelectProvider>
  )
}

XhTreeSelectRoot.xhEvents = ['clear', 'value-change', 'expanded-value-change', 'open-change', 'branch-load-start', 'branch-load', 'branch-load-error'] as const

export interface XhTreeSelectLabelProps extends ComponentPropsWithRef<'span'> {}
/** 标签部件：渲出来就登记，让可聚焦部件的 aria-labelledby 指向它。 */
export function XhTreeSelectLabel({ children, ...rest }: XhTreeSelectLabelProps): ReactNode {
  const ctx = useTreeSelectContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return <span {...mergeReactProps(ctx.api.getLabelProps(), rest)}>{children}</span>
}

export interface XhTreeSelectControlProps extends ComponentPropsWithRef<'div'> {}
/** 描边、底色与聚焦环所在的层，触发按钮与尾部动作按钮在其中并排。 */
export function XhTreeSelectControl({ children, ...rest }: XhTreeSelectControlProps): ReactNode {
  const ctx = useTreeSelectContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getControlProps(),
        rest,
        { ref: (el: HTMLDivElement | null) => { ctx.controlRef.current = el } },
      )}
    >
      {children}
    </div>
  )
}

export interface XhTreeSelectTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 触发按钮：并入字段的说明、校验与标签接线，并把 DOM 节点交给上下文作定位锚点的兜底。 */
export function XhTreeSelectTrigger({ children, ...rest }: XhTreeSelectTriggerProps): ReactNode {
  const ctx = useTreeSelectContext()
  // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
  const fieldWiring = useFieldStateWiring()
  // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
  const fieldLabel = useFieldLabelWiring()
  return (
    <button
      {...mergeReactProps(
        fieldLabel({ ...fieldWiring, ...ctx.api.getTriggerProps() }),
        rest,
        { ref: (el: HTMLButtonElement | null) => { ctx.triggerRef.current = el } },
      )}
    >
      {children}
    </button>
  )
}

export interface XhTreeSelectValueTextProps extends ComponentPropsWithRef<'span'> {}
/** 有内容时使用内容，否则显示选中项文本或 placeholder。 */
export function XhTreeSelectValueText({ children, ...rest }: XhTreeSelectValueTextProps): ReactNode {
  const ctx = useTreeSelectContext()
  return (
    <span {...mergeReactProps(ctx.api.getValueTextProps(), rest)}>
      {children ?? ctx.api.displayText}
    </span>
  )
}

export interface XhTreeSelectTagListProps extends ComponentPropsWithRef<'span'> {}
/** 标签行：可见标签与 +N 标签在其中并排；无选中时连接层写 hidden，value-text 恢复显示占位文字。 */
export function XhTreeSelectTagList({ children, ...rest }: XhTreeSelectTagListProps): ReactNode {
  const ctx = useTreeSelectContext()
  return <span {...mergeReactProps(ctx.api.getTagListProps(), rest)}>{children}</span>
}

export interface XhTreeSelectTagLabelProps extends ComponentPropsWithRef<'span'> {}
/** 标签文字所在的块（tag 的 label）：截断规则挂在这一层。 */
export function XhTreeSelectTagLabel({ children, ...rest }: XhTreeSelectTagLabelProps): ReactNode {
  const ctx = useTreeSelectContext()
  return <span {...mergeReactProps(ctx.api.getTagLabelProps(), rest)}>{children}</span>
}

/**
 * 标签内容：只有文字时替它包一层 label：截断规则挂在 label 上，直接展开在 root 上的文字过长会把
 * 删除按钮挤出；作者自己写了节点则原样放行。与 XhTagRoot 同一规则。
 * 库自身填入的文字（+N，没有折叠时是空串）恒包 label，三个适配器渲染出同一棵树。
 */
function tagChildren(children: ReactNode): ReactNode {
  return typeof children === 'string' || slotIsPlainText(children) ? <XhTreeSelectTagLabel>{children}</XhTreeSelectTagLabel> : children
}

export interface XhTreeSelectTagProps extends ComponentPropsWithRef<'span'> {
  /** 它代表哪个选中值。 */
  value: string
}
/** 一个选中值一个标签，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从树选择传下，形态按控件的面派生；触发器内纯展示，触发器外配合 XhTreeSelectItemDeleteTrigger 可删除。 */
export function XhTreeSelectTag({ value, children, ...rest }: XhTreeSelectTagProps): ReactNode {
  const ctx = useTreeSelectContext()
  return (
    <TreeSelectTagProvider value={value}>
      <span {...mergeReactProps(ctx.api.getTagProps({ value }), rest)}>{tagChildren(children)}</span>
    </TreeSelectTagProvider>
  )
}

export interface XhTreeSelectOverflowTagProps extends ComponentPropsWithRef<'span'> {}
/** 折叠的标签合成的一个标签：同样是 tag 的 root；有内容时使用内容，否则显示 +N。没有折叠的标签时连接层写 hidden。 */
export function XhTreeSelectOverflowTag({ children, ...rest }: XhTreeSelectOverflowTagProps): ReactNode {
  const ctx = useTreeSelectContext()
  return (
    <span {...mergeReactProps(ctx.api.getOverflowTagProps(), rest)}>
      {tagChildren(children ?? ctx.api.overflowText)}
    </span>
  )
}

export interface XhTreeSelectItemDeleteTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 标签中的删除按钮：即所在标签那份 tag 的 close-trigger（data-scope="tag"），可及名使用 translations.deleteItem；点按移除所在标签的选中值。 */
export function XhTreeSelectItemDeleteTrigger({ children, ...rest }: XhTreeSelectItemDeleteTriggerProps): ReactNode {
  const ctx = useTreeSelectContext()
  const value = useTreeSelectTagContext()
  return <button {...mergeReactProps(ctx.api.getItemDeleteTriggerProps({ value }), rest)}>{children}</button>
}

export interface XhTreeSelectIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 展开指示图标。 */
export function XhTreeSelectIndicator({ children, ...rest }: XhTreeSelectIndicatorProps): ReactNode {
  const ctx = useTreeSelectContext()
  return <span {...mergeReactProps(ctx.api.getIndicatorProps(), rest)}>{children}</span>
}

export interface XhTreeSelectClearTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 清空按钮：没有值可清时由连接层负责隐藏与禁用。 */
export function XhTreeSelectClearTrigger({ children, ...rest }: XhTreeSelectClearTriggerProps): ReactNode {
  const ctx = useTreeSelectContext()
  return <button {...mergeReactProps(ctx.api.getClearTriggerProps(), rest)}>{children}</button>
}

export interface XhTreeSelectPositionerProps extends ComponentPropsWithRef<'div'> {
  /** 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 */
  container?: () => Element | null
}
/** 迁移到浮层落点：留在原地时，宿主祖先只要建立了层叠上下文就能遮住浮层。 */
export function XhTreeSelectPositioner({ children, container, ...rest }: XhTreeSelectPositionerProps): ReactNode {
  const ctx = useTreeSelectContext()
  // 树的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner。
  // 两条轴都摆：深层节点靠缩进往行末推，横向溢出与纵向一样是常态。
  // 横条的正负按排版方向算，而组件不读计算样式，把 positioner 上那份显式交过去
  const bars = useOverlayScrollbars({
    present: () => ctx.rendered,
    // 虚拟窗口的滚动层是 Virtualizer 的视口，条子跟着它走
    scrollable: () => ctx.service.prop('virtualizer')?.getViewportElement() ?? ctx.treeRef.current,
    axes: ['vertical', 'horizontal'],
    // 条子走浮层 4px 档
    props: () => ({ dir: (ctx.api.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
  })
  return (
    <XhPortal container={container ?? ctx.portalContainer} source={ctx.triggerRef} present={ctx.rendered}>
      <div
        {...mergeReactProps(
          ctx.api.getPositionerProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.positionerRef.current = el } },
        )}
      >
        {children}
        {bars.render()}
      </div>
    </XhPortal>
  )
}

export interface XhTreeSelectContentProps extends ComponentPropsWithRef<'div'> {}

/** 没有节点时的自动空态：作者自己写了空态部件就让位。 */
function TreeSelectAutoEmpty({ content }: { content: ReturnType<typeof useTreeSelectContentContext> }): ReactNode {
  const ctx = useTreeSelectContext()
  // 作者已手写空态（渲染期登记或挂载后登记）：不再补自动空态
  if (content.renderRegistration.authoredEmpty || content.authoredEmptyCount > 0)
    return null
  return <div {...ctx.api.getEmptyProps()} data-xh-tree-select-auto-empty="">{ctx.api.searching ? ctx.api.translations.noMatch : ctx.api.translations.empty}</div>
}

/** 数据在途的自动占位：作者自己写了加载部件就让位。 */
function TreeSelectAutoLoading({ content }: { content: ReturnType<typeof useTreeSelectContentContext> }): ReactNode {
  const ctx = useTreeSelectContext()
  // 作者已手写加载占位：不再补自动占位
  if (content.renderRegistration.authoredLoading || content.authoredLoadingCount > 0)
    return null
  return <div {...ctx.api.getLoadingProps()} data-xh-tree-select-auto-loading="">{ctx.api.translations.loading}</div>
}

/** 浮层内容：统计作者手写的空态与加载占位，据此决定要不要补自动版本。收起时只隐藏不卸载。 */
export function XhTreeSelectContent({ children, ...rest }: XhTreeSelectContentProps): ReactNode {
  const ctx = useTreeSelectContext()
  const [authoredEmptyCount, setAuthoredEmptyCount] = useState(0)
  const [authoredLoadingCount, setAuthoredLoadingCount] = useState(0)
  const register = useCallback((setCount: (update: (count: number) => number) => void) => {
    let active = true
    setCount(count => count + 1)
    return () => {
      // 已经注销过：不再重复减计数
      if (!active)
        return
      active = false
      setCount(count => count - 1)
    }
  }, [])
  const registerEmpty = useCallback(() => register(setAuthoredEmptyCount), [register])
  const registerLoading = useCallback(() => register(setAuthoredLoadingCount), [register])
  const content = {
    renderRegistration: { authoredEmpty: false, authoredLoading: false },
    authoredEmptyCount,
    authoredLoadingCount,
    registerEmpty,
    registerLoading,
  }
  return (
    <TreeSelectContentProvider value={content}>
      <div
        {...mergeReactProps(
          ctx.api.getContentProps(),
          rest,
          {
            // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
            // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
            hidden: !ctx.rendered || undefined,
            style: ctx.rendered ? undefined : { display: 'none' },
            ref: (el: HTMLDivElement | null) => { ctx.contentRef.current = el },
          },
        )}
      >
        {/* 树与搜索框挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处；空态与在途占位常挂 */}
        {ctx.api.isContentMounted(ctx.rendered) ? children : null}
        <TreeSelectAutoEmpty content={content} />
        <TreeSelectAutoLoading content={content} />
      </div>
    </TreeSelectContentProvider>
  )
}

export interface XhTreeSelectInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue'> {}
/** 浮层内搜索框：放在 content 中、tree 之前；没开 searchable 时带 hidden。 */
export function XhTreeSelectInput({ ...rest }: XhTreeSelectInputProps): ReactNode {
  const ctx = useTreeSelectContext()
  return <input {...mergeReactProps(ctx.api.getInputProps(), rest)} />
}

export interface XhTreeSelectTreeProps extends ComponentPropsWithRef<'div'> {}
/** 树容器（role=tree），把 DOM 节点交给上下文供滚动与虚拟化使用。 */
export function XhTreeSelectTree({ children, ...rest }: XhTreeSelectTreeProps): ReactNode {
  const ctx = useTreeSelectContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getTreeProps(),
        rest,
        { ref: (el: HTMLDivElement | null) => { ctx.treeRef.current = el } },
      )}
    >
      {children}
    </div>
  )
}

export interface XhTreeSelectItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
}
/** 叶子条目：同时登记挂载，并把焦点上报接成原生监听（节点的 focus 不冒泡）。 */
export function XhTreeSelectItem({ value, children, ...rest }: XhTreeSelectItemProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useMemo(() => ({ value }), [value])
  const el = useRef<HTMLElement | null>(null)
  // 节点的聚焦上报不冒泡，改装成原生监听器
  const bind = useNativeEvents(ctx.api.getItemProps(node), ['onFocus'])
  useNodeFocusReport(ctx.service, ctx.registerNode, el, value)
  return (
    <TreeSelectNodeProvider value={node}>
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
    </TreeSelectNodeProvider>
  )
}

export interface XhTreeSelectItemTextProps extends ComponentPropsWithRef<'span'> {}
/** 条目文字。 */
export function XhTreeSelectItemText({ children, ...rest }: XhTreeSelectItemTextProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <span {...mergeReactProps(ctx.api.getItemTextProps(node), rest)}>{children}</span>
}

/** 条目的第 2 行副文本，跨文字槽、走 muted 档。 */
export interface XhTreeSelectItemDescriptionProps extends ComponentPropsWithRef<'span'> {}
/** 条目第二行说明文字。 */
export function XhTreeSelectItemDescription({ children, ...rest }: XhTreeSelectItemDescriptionProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <span {...mergeReactProps(ctx.api.getItemDescriptionProps(node), rest)}>{children}</span>
}

/** 条目行尾的作者内容（计数、徽标）。 */
export interface XhTreeSelectItemSuffixProps extends ComponentPropsWithRef<'span'> {}
/** 条目行尾的作者内容（计数、徽标等）。 */
export function XhTreeSelectItemSuffix({ children, ...rest }: XhTreeSelectItemSuffixProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <span {...mergeReactProps(ctx.api.getItemSuffixProps(node), rest)}>{children}</span>
}

export interface XhTreeSelectItemIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 条目选中指示。 */
export function XhTreeSelectItemIndicator({ children, ...rest }: XhTreeSelectItemIndicatorProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <span {...mergeReactProps(ctx.api.getItemIndicatorProps(node), rest)}>{children}</span>
}

export interface XhTreeSelectBranchProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
}
/** 分支自身也是 treeitem，供其子部件读取；子节点各自再挂一层。 */
export function XhTreeSelectBranch({ value, children, ...rest }: XhTreeSelectBranchProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useMemo(() => ({ value }), [value])
  const el = useRef<HTMLElement | null>(null)
  // 节点的聚焦上报不冒泡，改装成原生监听器
  const bind = useNativeEvents(ctx.api.getBranchProps(node), ['onFocus'])
  useNodeFocusReport(ctx.service, ctx.registerNode, el, value)
  return (
    <TreeSelectNodeProvider value={node}>
      <div
        {...mergeReactProps(
          bind.attrs,
          rest,
          { ref: bind.ref },
          { ref: (n: HTMLDivElement | null) => { el.current = n } },
        )}
      >
        {children}
        <TreeSelectBranchFeedback />
      </div>
    </TreeSelectNodeProvider>
  )
}

export interface XhTreeSelectBranchControlProps extends ComponentPropsWithRef<'div'> {}
/** 分支的控制行：承载展开箭头、文字与点选区。 */
export function XhTreeSelectBranchControl({ children, ...rest }: XhTreeSelectBranchControlProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchControlProps(node), rest)}>{children}</div>
}

export interface XhTreeSelectBranchTriggerProps extends ComponentPropsWithRef<'span'> {}
/** 分支的展开 / 收起触发区。 */
export function XhTreeSelectBranchTrigger({ children, ...rest }: XhTreeSelectBranchTriggerProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <span {...mergeReactProps(ctx.api.getBranchTriggerProps(node), rest)}>{children}</span>
}

export interface XhTreeSelectBranchIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 分支展开箭头。 */
export function XhTreeSelectBranchIndicator({ children, ...rest }: XhTreeSelectBranchIndicatorProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <span {...mergeReactProps(ctx.api.getBranchIndicatorProps(node), rest)}>{children}</span>
}

export interface XhTreeSelectBranchTextProps extends ComponentPropsWithRef<'span'> {}
/** 分支文字。 */
export function XhTreeSelectBranchText({ children, ...rest }: XhTreeSelectBranchTextProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <span {...mergeReactProps(ctx.api.getBranchTextProps(node), rest)}>{children}</span>
}

export interface XhTreeSelectBranchContentProps extends ComponentPropsWithRef<'div'> {}
/** 收起只加 hidden，不卸载子树节点。 */
export function XhTreeSelectBranchContent({ children, ...rest }: XhTreeSelectBranchContentProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchContentProps(node), rest)}>{children}</div>
}

export interface XhTreeSelectBranchLoadingProps extends ComponentPropsWithRef<'div'> {}
/** 分支子节点正在加载时的占位，没写内容就用内置文案。 */
export function XhTreeSelectBranchLoading({ children, ...rest }: XhTreeSelectBranchLoadingProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchLoadingProps(node), rest)}>{children ?? ctx.api.translations.loading}</div>
}

export interface XhTreeSelectBranchErrorProps extends ComponentPropsWithRef<'div'> {}
/** 分支子节点加载失败时的提示，没写内容就用内置文案。 */
export function XhTreeSelectBranchError({ children, ...rest }: XhTreeSelectBranchErrorProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchErrorProps(node), rest)}>{children ?? ctx.api.translations.branchError}</div>
}

export interface XhTreeSelectBranchRetryTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 分支加载失败后的重试按钮。 */
export function XhTreeSelectBranchRetryTrigger({ children, ...rest }: XhTreeSelectBranchRetryTriggerProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <button {...mergeReactProps(ctx.api.getBranchRetryTriggerProps(node), rest)}>{children ?? ctx.api.translations.retry}</button>
}

export interface XhTreeSelectBranchEmptyProps extends ComponentPropsWithRef<'div'> {}
/** 分支加载完却没有子节点时的提示。 */
export function XhTreeSelectBranchEmpty({ children, ...rest }: XhTreeSelectBranchEmptyProps): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  return <div {...mergeReactProps(ctx.api.getBranchEmptyProps(node), rest)}>{children ?? ctx.api.translations.branchEmpty}</div>
}

/** 分支的加载反馈整组：只有该分支发起过加载（有加载状态）才渲出来。 */
function TreeSelectBranchFeedback(): ReactNode {
  const ctx = useTreeSelectContext()
  const node = useTreeSelectNodeContext()
  // 该分支没发起过按需加载：不出任何加载反馈
  if (ctx.api.branchLoadState(node.value) == null)
    return null
  return (
    <>
      <XhTreeSelectBranchLoading />
      <XhTreeSelectBranchError />
      <XhTreeSelectBranchRetryTrigger />
      <XhTreeSelectBranchEmpty />
    </>
  )
}

export interface XhTreeSelectEmptyProps extends ComponentPropsWithRef<'div'> {}
/** 空态占位：写在 content 中、tree 的兄弟，不进入 role=tree 的拥有关系。 */
export function XhTreeSelectEmpty({ children, ...rest }: XhTreeSelectEmptyProps): ReactNode {
  const ctx = useTreeSelectContext()
  const content = useTreeSelectContentContext()
  content.renderRegistration.authoredEmpty = true
  useIsomorphicLayoutEffect(() => content.registerEmpty(), [content.registerEmpty])
  return <div {...mergeReactProps(ctx.api.getEmptyProps(), rest)}>{children ?? (ctx.api.searching ? ctx.api.translations.noMatch : ctx.api.translations.empty)}</div>
}

export interface XhTreeSelectLoadingProps extends ComponentPropsWithRef<'div'> {}
/** 在途占位：与空态占位同一个位置，取数期间显示。 */
export function XhTreeSelectLoading({ children, ...rest }: XhTreeSelectLoadingProps): ReactNode {
  const ctx = useTreeSelectContext()
  const content = useTreeSelectContentContext()
  content.renderRegistration.authoredLoading = true
  useIsomorphicLayoutEffect(() => content.registerLoading(), [content.registerLoading])
  return <div {...mergeReactProps(ctx.api.getLoadingProps(), rest)}>{children ?? ctx.api.translations.loading}</div>
}

export interface XhTreeSelectFooterProps extends ComponentPropsWithRef<'div'> {}
/** 浮层底部的操作区：写在 content 中、tree 的兄弟，不参与方向键与连打检索。 */
export function XhTreeSelectFooter({ children, ...rest }: XhTreeSelectFooterProps): ReactNode {
  const ctx = useTreeSelectContext()
  return <div {...mergeReactProps(ctx.api.getFooterProps(), rest)}>{children}</div>
}

export interface XhTreeSelectHiddenInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 表单出口，未写该部件即不参与表单提交。 */
export function XhTreeSelectHiddenInput({ ...rest }: XhTreeSelectHiddenInputProps): ReactNode {
  const ctx = useTreeSelectContext()
  // 必填且没选值：补一份空值占位，原生 required 才拦得住空表单
  const inputs: Array<{ value: string } | undefined> = ctx.api.value.length === 0 && ctx.api.required
    ? [undefined]
    : ctx.api.value.map(value => ({ value }))
  return inputs.map(input => (
    <input
      key={input?.value ?? 'required'}
      {...mergeReactProps(
        ctx.api.getHiddenInputProps(input),
        // 值攥在机器里，这份影子输入没有自己的变更出口。React 要求带 value 的输入
        // 交出一个出口，否则在开发构建里逐帧告警；这个出口不会被调用
        { onChange: noop },
        rest,
      )}
    />
  ))
}

/** 空函数：做占位回调用。 */
function noop(): void {}

/** 标准结构里各部件对应的组件。 */
const TREE_SELECT_PARTS = {
  'label': XhTreeSelectLabel,
  'control': XhTreeSelectControl,
  'trigger': XhTreeSelectTrigger,
  'value-text': XhTreeSelectValueText,
  'tag-list': XhTreeSelectTagList,
  'tag/tag': XhTreeSelectTag,
  'tag/overflow-tag': XhTreeSelectOverflowTag,
  'indicator': XhTreeSelectIndicator,
  'clear-trigger': XhTreeSelectClearTrigger,
  'positioner': XhTreeSelectPositioner,
  'content': XhTreeSelectContent,
  'input': XhTreeSelectInput,
  'tree': XhTreeSelectTree,
  'item': XhTreeSelectItem,
  'item-text': XhTreeSelectItemText,
  'item-indicator': XhTreeSelectItemIndicator,
  'branch': XhTreeSelectBranch,
  'branch-control': XhTreeSelectBranchControl,
  'branch-trigger': XhTreeSelectBranchTrigger,
  'branch-text': XhTreeSelectBranchText,
  'branch-content': XhTreeSelectBranchContent,
}

/**
 * 未写 children 时照 treeSelectStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 标题是文字时照结构铺，是别的节点时由它接管。
 */
function renderDefaultStructure(api: TreeSelectApi, label: ReactNode, clearable: boolean, searchable: boolean): ReactNode[] {
  const nodes = treeSelectStructure(api, {
    label: typeof label === 'string' ? label : undefined,
    clearable,
    searchable,
    slotted: name => name === 'label' && label != null && typeof label !== 'string',
  })
  return renderStructure(nodes, TREE_SELECT_PARTS, node => node.slot?.name === 'label' ? label : undefined)
}
