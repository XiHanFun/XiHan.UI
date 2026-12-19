/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Placement, Size, Tone } from '@xihan-ui/core'
import type {
  CascaderApi,
  CascaderNode,
  CascaderSchema,
  CascaderSearchResult,
  CascaderValue,
  StructureChild,
} from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { cascaderStructure } from '@xihan-ui/headless'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { withXhConfig } from '../../config/config'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { XhPortal } from '../../runtime/portal'
import { renderSlot, slotIsPlainText } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useLatest } from '../../runtime/use-latest'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import {
  CascaderContentProvider,
  CascaderGroupProvider,
  CascaderItemProvider,
  CascaderProvider,
  CascaderTagProvider,
  useCascaderContentContext,
  useCascaderContext,
  useCascaderGroupContext,
  useCascaderItemContext,
  useCascaderTagContext,
} from './context'
import { useCascader } from './use-cascader'

type CascaderProps = CascaderSchema['props']

/** 函数式 children 的载荷：级联的展开态、选中态与列数据、多选的可见标签与折起的个数，以及修改它们的方法。 */
export type CascaderRootSlotProps = Pick<
  CascaderApi,
  | 'open'
  | 'levels'
  | 'columns'
  | 'value'
  | 'valuePath'
  | 'activePath'
  | 'focusedPath'
  | 'displayText'
  | 'canClear'
  | 'tags'
  | 'overflowCount'
  | 'overflowText'
  | 'isSelected'
  | 'isIndeterminate'
  | 'isActive'
  | 'isVisible'
  | 'setOpen'
  | 'setValue'
  | 'setActivePath'
  | 'select'
  | 'clear'
  | 'deselect'
>

/** 根上自有的取值；dir 与 defaultValue 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue' | 'dir'>

export interface XhCascaderRootProps extends RootElementProps {
  /** 标题。不给 children 时铺 label 部件。 */
  label?: ReactNode
  /** 不给 children 时盒里带清空按钮；给了 children 时放 clear-trigger 部件即可清空。 */
  clearable?: boolean
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  collection?: CascaderNode[]
  /** 取回懒分支（hasChildren 且没给 children）的直接子项；展开路径走到它时自动调用。 */
  loadChildren?: CascaderProps['loadChildren']
  value?: CascaderValue
  defaultValue?: CascaderValue
  name?: string
  form?: string
  open?: boolean
  defaultOpen?: boolean
  expandOnHover?: boolean
  changeOnSelect?: boolean
  multiple?: boolean
  /** 多选标签最多显示的数量，其余折进 +N；默认 3。 */
  maxTagCount?: number
  /** 多选下最多选几项，只在不开 cascade 时生效：选满后没选中的条目选不进去（仍可落焦、分支照常展开），已选的照旧可以去掉；只拦用户这一路的加选。小于 1 时不设上限，单选下不生效。 */
  maxSelected?: number
  searchable?: boolean
  /** 自定义搜索匹配；缺省为整条路径的显示名连缀后大小写不敏感包含。 */
  filter?: CascaderProps['filter']
  cascade?: boolean
  checkedStrategy?: CascaderProps['checkedStrategy']
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  /** 必填：trigger 报告 aria-required，没选值时补一份带原生 required 的占位影子。 */
  required?: boolean
  loading?: boolean
  translations?: CascaderProps['translations']
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  placeholder?: string
  separator?: string
  placement?: Placement
  offset?: number
  loop?: boolean
  /** 第一次展开时才挂载 content 里的各列与搜索框，默认 false。 */
  lazyMount?: boolean
  /** 收起动画播完后卸载 content 里的各列与搜索框，默认 false；下次展开重新挂载。 */
  unmountOnExit?: boolean
  dir?: Direction
  onValueChange?: CascaderProps['onValueChange']
  /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
  onClear?: () => void
  onOpenChange?: CascaderProps['onOpenChange']
  onBranchLoadStart?: CascaderProps['onBranchLoadStart']
  onBranchLoad?: CascaderProps['onBranchLoad']
  onBranchLoadError?: CascaderProps['onBranchLoadError']
  children?: SlotChildren<CascaderRootSlotProps>
}

/**
 * 根部件：先把表单字段接线与组件级缺省并进 props，再交给 useCascader 起机器；
 * 没写 children 时铺标准结构，写了就把当前状态与操作交给作者自己渲；
 * 根下另按选中路径渲表单提交用的隐藏输入。
 */
export function XhCascaderRoot({
  label,
  clearable,
  ariaLabel,
  collection,
  loadChildren,
  value,
  defaultValue,
  name,
  form,
  open,
  defaultOpen,
  expandOnHover,
  changeOnSelect,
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
  translations,
  variant,
  tone,
  size,
  placeholder,
  separator,
  placement,
  offset,
  loop,
  lazyMount,
  unmountOnExit,
  dir,
  onValueChange,
  onClear,
  onOpenChange,
  onBranchLoadStart,
  onBranchLoad,
  onBranchLoadError,
  children,
  ...rest
}: XhCascaderRootProps): ReactNode {
  // 并入表单字段接线与组件级缺省，再起机器
  const ctx = useCascader(withXhConfig('cascader', useFormControlProps({
    ariaLabel,
    collection,
    loadChildren,
    value,
    defaultValue,
    name,
    form,
    open,
    defaultOpen,
    expandOnHover,
    changeOnSelect,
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
    translations,
    variant,
    tone,
    size,
    placeholder,
    separator,
    placement,
    offset,
    loop,
    lazyMount,
    unmountOnExit,
    dir,
    onValueChange,
    onClear,
    onOpenChange,
    onBranchLoadStart,
    onBranchLoad,
    onBranchLoadError,
  })) as CascaderProps)
  // 没写 children 铺标准结构；写了就把状态交给作者，作者可据此自绘各列
  const api = ctx.api
  return (
    <CascaderProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest, { ref: ctx.rootRef })}>
        {children == null
          ? renderDefaultStructure(api, label, { clearable, searchable })
          : renderSlot(children, {
              open: api.open,
              // levels 每层一列、层内节点各一条目，供作者渲染；columns 只读当前展开的列
              levels: api.levels,
              columns: api.columns,
              value: api.value,
              valuePath: api.valuePath,
              activePath: api.activePath,
              focusedPath: api.focusedPath,
              displayText: api.displayText,
              canClear: api.canClear,
              tags: api.tags,
              overflowCount: api.overflowCount,
              overflowText: api.overflowText,
              isSelected: api.isSelected,
              isIndeterminate: api.isIndeterminate,
              isActive: api.isActive,
              isVisible: api.isVisible,
              setOpen: api.setOpen,
              setValue: api.setValue,
              setActivePath: api.setActivePath,
              select: api.select,
              clear: api.clear,
              deselect: api.deselect,
            })}
        {api.value.map(path => <input key={JSON.stringify(path)} {...api.getHiddenInputProps({ path })} />)}
        {/* 必填且没选值：补一份空值占位，原生 required 才拦得住空表单。它是带 value 的文本输入，
            交一个不会被调用的 onChange，免得 React 在开发构建里报受控输入告警 */}
        {api.value.length === 0 && api.required && <input {...mergeReactProps(api.getHiddenInputProps(), { onChange: noop })} />}
      </div>
    </CascaderProvider>
  )
}

/** 空回调：给必填空值占位输入补一个 onChange，免得 React 对受控输入报告警。 */
function noop(): void {}

XhCascaderRoot.xhEvents = ['clear', 'value-change', 'open-change', 'branch-load-start', 'branch-load', 'branch-load-error'] as const

export interface XhCascaderLabelProps extends ComponentPropsWithRef<'span'> {}
/** 标题部件：渲出来时向根登记，触发器的名字链才会指向它。 */
export function XhCascaderLabel({ children, ...rest }: XhCascaderLabelProps): ReactNode {
  const ctx = useCascaderContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return <span {...mergeReactProps(ctx.api.getLabelProps(), rest)}>{children}</span>
}

export interface XhCascaderControlProps extends ComponentPropsWithRef<'div'> {}
/** 描边、底色与聚焦环所在的层，触发按钮与尾部动作按钮在其中并排。 */
export function XhCascaderControl({ children, ...rest }: XhCascaderControlProps): ReactNode {
  const ctx = useCascaderContext()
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

export interface XhCascaderTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 触发按钮：并入字段的说明、校验与标签接线，并登记节点，供定位与焦点归还使用。 */
export function XhCascaderTrigger({ children, ...rest }: XhCascaderTriggerProps): ReactNode {
  const ctx = useCascaderContext()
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

export interface XhCascaderValueTextProps extends ComponentPropsWithRef<'span'> {}
/** 有内容时使用内容，否则显示整条路径或 placeholder。 */
export function XhCascaderValueText({ children, ...rest }: XhCascaderValueTextProps): ReactNode {
  const ctx = useCascaderContext()
  return (
    <span {...mergeReactProps(ctx.api.getValueTextProps(), rest)}>
      {children ?? ctx.api.displayText}
    </span>
  )
}

export interface XhCascaderTagListProps extends ComponentPropsWithRef<'span'> {}
/** 标签行：可见标签与 +N 标签在其中并排；无选中时连接层写 hidden，value-text 恢复显示占位文字。 */
export function XhCascaderTagList({ children, ...rest }: XhCascaderTagListProps): ReactNode {
  const ctx = useCascaderContext()
  return <span {...mergeReactProps(ctx.api.getTagListProps(), rest)}>{children}</span>
}

export interface XhCascaderTagLabelProps extends ComponentPropsWithRef<'span'> {}
/** 标签文字所在的块（tag 的 label）：截断规则挂在这一层。 */
export function XhCascaderTagLabel({ children, ...rest }: XhCascaderTagLabelProps): ReactNode {
  const ctx = useCascaderContext()
  return <span {...mergeReactProps(ctx.api.getTagLabelProps(), rest)}>{children}</span>
}

/**
 * 标签内容：只有文字时替它包一层 label：截断规则挂在 label 上，直接展开在 root 上的文字过长会把
 * 删除按钮挤出；作者自己写了节点则原样放行。与 XhTagRoot 同一规则。
 * 库自身填入的文字（+N，没有折叠时是空串）恒包 label，三个适配器渲染出同一棵树。
 */
function tagChildren(children: ReactNode): ReactNode {
  return typeof children === 'string' || slotIsPlainText(children) ? <XhCascaderTagLabel>{children}</XhCascaderTagLabel> : children
}

export interface XhCascaderTagProps extends ComponentPropsWithRef<'span'> {
  /** 它代表哪条选中路径：写路径的比较键，即 tags 里的 key。 */
  value: string
}
/** 一条选中路径一个标签，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从级联传下，形态按控件的面派生；触发器内纯展示，触发器外配合 XhCascaderItemDeleteTrigger 可删除。 */
export function XhCascaderTag({ value, children, ...rest }: XhCascaderTagProps): ReactNode {
  const ctx = useCascaderContext()
  return (
    <CascaderTagProvider value={value}>
      <span {...mergeReactProps(ctx.api.getTagProps({ value }), rest)}>{tagChildren(children)}</span>
    </CascaderTagProvider>
  )
}

export interface XhCascaderOverflowTagProps extends ComponentPropsWithRef<'span'> {}
/** 折叠的标签合成的一个标签：同样是 tag 的 root；有内容时使用内容，否则显示 +N。没有折叠的标签时连接层写 hidden。 */
export function XhCascaderOverflowTag({ children, ...rest }: XhCascaderOverflowTagProps): ReactNode {
  const ctx = useCascaderContext()
  return (
    <span {...mergeReactProps(ctx.api.getOverflowTagProps(), rest)}>
      {tagChildren(children ?? ctx.api.overflowText)}
    </span>
  )
}

export interface XhCascaderItemDeleteTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 标签中的删除按钮：即所在标签那份 tag 的 close-trigger（data-scope="tag"），可及名使用 translations.deleteItem；点按移除所在标签的选中路径。 */
export function XhCascaderItemDeleteTrigger({ children, ...rest }: XhCascaderItemDeleteTriggerProps): ReactNode {
  const ctx = useCascaderContext()
  const value = useCascaderTagContext()
  return <button {...mergeReactProps(ctx.api.getItemDeleteTriggerProps({ value }), rest)}>{children}</button>
}

export interface XhCascaderIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 展开箭头：渲出指示器，状态属性由 connect 给。 */
export function XhCascaderIndicator({ children, ...rest }: XhCascaderIndicatorProps): ReactNode {
  const ctx = useCascaderContext()
  return <span {...mergeReactProps(ctx.api.getIndicatorProps(), rest)}>{children}</span>
}

export interface XhCascaderClearTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 清空按钮：渲出按钮，显隐、禁用与点按行为由 connect 给。 */
export function XhCascaderClearTrigger({ children, ...rest }: XhCascaderClearTriggerProps): ReactNode {
  const ctx = useCascaderContext()
  return <button {...mergeReactProps(ctx.api.getClearTriggerProps(), rest)}>{children}</button>
}

export interface XhCascaderPositionerProps extends ComponentPropsWithRef<'div'> {
  /** 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 */
  container?: () => Element | null
}
/** 迁移到浮层落点：留在原地时，宿主祖先只要建立了层叠上下文就能遮住浮层。 */
export function XhCascaderPositioner({ children, container, ...rest }: XhCascaderPositionerProps): ReactNode {
  const ctx = useCascaderContext()
  // 列区的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner。
  // 只摆横的：列多到放不下时整体横向滚动，纵向溢出归每一列自己。
  // 横条的正负按排版方向算，而组件不读计算样式，把 positioner 上那份显式交过去
  const bars = useOverlayScrollbars({
    present: () => ctx.rendered,
    scrollable: () => ctx.contentRef.current,
    axes: ['horizontal'],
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

export interface XhCascaderContentProps extends ComponentPropsWithRef<'div'> {
  /** 空态占位的内容；未提供时按视图取无匹配或无数据文案。 */
  empty?: ReactNode
}

/** 放在作者 children 之后渲染；作者 Loading 即使隔着业务组件，也已用同一 Content 令牌登记。 */
function CascaderAutoLoading(): ReactNode {
  const ctx = useCascaderContext()
  const content = useCascaderContentContext()
  // 作者已经渲了 Loading 部件：不再补自动占位，保证在途占位只有一个
  if (content.authoredLoadingCount > 0 || content.renderRegistration.authoredLoading)
    return null
  return (
    <div {...ctx.api.getLoadingProps()} data-xh-cascader-auto-loading="">
      {ctx.api.translations.loading}
    </div>
  )
}

/** 收起时只隐藏不卸载；跨列的键盘导航也在这一层处理。 */
export function XhCascaderContent({ children, empty, ...rest }: XhCascaderContentProps): ReactNode {
  const ctx = useCascaderContext()
  const api = ctx.api
  const [authoredLoadingCount, setAuthoredLoadingCount] = useState(0)
  const registerLoading = useCallback(() => {
    let active = true
    setAuthoredLoadingCount(count => count + 1)
    return () => {
      // 这一份登记已经注销过：清理函数被重复调用时不再多减一次
      if (!active)
        return
      active = false
      setAuthoredLoadingCount(count => count - 1)
    }
  }, [])
  // 每轮各用自己的对象；并发或被中断的树只改自己，不能污染另一轮的判断。
  const renderRegistration = { authoredLoading: false }
  const contentContext = {
    renderRegistration,
    authoredLoadingCount,
    registerLoading,
  }
  return (
    <CascaderContentProvider value={contentContext}>
      <div
        {...mergeReactProps(
          api.getContentProps(),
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
        {/* 各列与搜索框挂不挂由 headless 按 lazyMount / unmountOnExit 判，手写与按数据铺的都走这一处；空态与在途占位常挂 */}
        {api.isContentMounted(ctx.rendered) ? children : null}
        {/* 空态占位常挂在列后，露不露面归连接层 */}
        <div {...api.getEmptyProps()}>
          {empty ?? (api.searching ? api.translations.noMatch : api.translations.empty)}
        </div>
        <CascaderAutoLoading />
      </div>
    </CascaderContentProvider>
  )
}

export interface XhCascaderLoadingProps extends ComponentPropsWithRef<'div'> {}
/** 在途占位：当前视图无候选时显示；无 children 则读取 Cascader translations.loading。 */
export function XhCascaderLoading({ children, ...rest }: XhCascaderLoadingProps): ReactNode {
  const ctx = useCascaderContext()
  const content = useCascaderContentContext()
  // render 阶段登记让服务端直出和客户端首帧都能在末尾自动节点渲染前识别作者部件。
  content.renderRegistration.authoredLoading = true
  useIsomorphicLayoutEffect(() => content.registerLoading(), [content.registerLoading])
  return (
    <div {...mergeReactProps(ctx.api.getLoadingProps(), rest)}>
      {children ?? ctx.api.translations.loading}
    </div>
  )
}

export interface XhCascaderInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue'> {}
/** 搜索框放在 content 顶部；未开启 searchable 时连接层写 hidden。 */
export function XhCascaderInput({ ...rest }: XhCascaderInputProps): ReactNode {
  const ctx = useCascaderContext()
  return <input {...mergeReactProps(ctx.api.getInputProps(), rest)} />
}

export interface XhCascaderSearchListProps extends ComponentPropsWithRef<'div'> {
  /** 每条候选的自定义内容；未提供时把整条路径连缀为一行。 */
  renderItem?: (result: CascaderSearchResult) => ReactNode
}
/** 候选整组自动铺设：整条路径连缀为一行。 */
export function XhCascaderSearchList({ renderItem, ...rest }: XhCascaderSearchListProps): ReactNode {
  const ctx = useCascaderContext()
  const api = ctx.api
  const searchListRef = useRef<HTMLDivElement | null>(null)
  // 候选列表自己竖滚，条子贴在它的盒子上、紧跟在它后面（与列同一形态：浮层 4px 档）
  const bars = useOverlayScrollbars({
    present: () => ctx.rendered,
    scrollable: () => searchListRef.current,
    anchor: 'layer',
    props: () => ({ dir: (api.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
  })
  // 候选换代、列表显隐都会挪动它在壳内的位置：每次提交后重量一次偏移盒
  useEffect(() => bars.measure())
  return (
    <>
      <div {...mergeReactProps(api.getSearchListProps(), rest, { ref: searchListRef })}>
        {api.searchResults.map(result => (
          <div key={result.key} {...api.getSearchItemProps({ path: result.path })}>
            {renderItem?.(result) ?? result.labels.join(' / ')}
          </div>
        ))}
      </div>
      {bars.render()}
    </>
  )
}

export interface XhCascaderColumnProps extends ComponentPropsWithRef<'div'> {
  /** 层号，兼收字符串。 */
  level: number | string
}
/** 展开路径变短时本列收起，节点常驻不卸载。 */
export function XhCascaderColumn({ level, children, ...rest }: XhCascaderColumnProps): ReactNode {
  const ctx = useCascaderContext()
  const columnRef = useRef<HTMLDivElement | null>(null)
  // 每列自己竖滚：条子贴在本列的盒子上、紧跟在它后面；content 那条横的归浮层壳
  const bars = useOverlayScrollbars({
    present: () => ctx.rendered,
    scrollable: () => columnRef.current,
    anchor: 'layer',
    props: () => ({ dir: (ctx.api.getPositionerProps() as { dir?: Direction }).dir, size: 'sm' }),
  })
  // 展开路径一变，左边的列换内容、本列在壳内的位置跟着挪：每次提交后重量一次偏移盒
  useEffect(() => bars.measure())
  return (
    <>
      <div
        {...mergeReactProps(
          ctx.api.getColumnProps({ level: Number(level) }),
          rest,
          { ref: columnRef },
        )}
      >
        {children}
        <CascaderBranchFeedback level={Number(level)} />
      </div>
      {bars.render()}
    </>
  )
}

/**
 * 懒分支那一列里的三块状态：在途、失败提示与重试钮。只在这一列属于懒分支时铺，露哪一块归连接层；
 * 文案走 translations.loading / branchError / retry。
 */
function CascaderBranchFeedback({ level }: { level: number }): ReactNode {
  const { api } = useCascaderContext()
  // 这一列不属于懒分支：不铺在途、失败与重试三块
  if (api.columnLoadState(level) == null)
    return null
  return (
    <>
      <div {...api.getBranchLoadingProps({ level })}>{api.translations.loading}</div>
      <div {...api.getBranchErrorProps({ level })}>{api.translations.branchError}</div>
      <button {...api.getBranchRetryTriggerProps({ level })}>{api.translations.retry}</button>
    </>
  )
}

export interface XhCascaderGroupProps extends ComponentPropsWithRef<'div'> {
  value: string
}
/** 分组容器：写在列中，条目照常挂在它下面。 */
export function XhCascaderGroup({ value, children, ...rest }: XhCascaderGroupProps): ReactNode {
  const ctx = useCascaderContext()
  const group = useMemo(() => ({ value }), [value])
  return (
    <CascaderGroupProvider value={group}>
      <div {...mergeReactProps(ctx.api.getGroupProps(group), rest)}>{children}</div>
    </CascaderGroupProvider>
  )
}

export interface XhCascaderGroupLabelProps extends ComponentPropsWithRef<'span'> {}
/** 分组标题：身份取自所在的分组。 */
export function XhCascaderGroupLabel({ children, ...rest }: XhCascaderGroupLabelProps): ReactNode {
  const ctx = useCascaderContext()
  const group = useCascaderGroupContext()
  return <span {...mergeReactProps(ctx.api.getGroupLabelProps(group), rest)}>{children}</span>
}

export interface XhCascaderItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
}
/** 条目：身份取 value，渲出 role=option 的节点，并在 value 变化与卸载时向机器校正焦点锚点。 */
export function XhCascaderItem({ value, children, ...rest }: XhCascaderItemProps): ReactNode {
  const ctx = useCascaderContext()
  const item = useMemo(() => ({ value }), [value])
  const itemEl = useRef<HTMLElement | null>(null)
  const previous = useRef(value)
  // 条目的聚焦上报与指针划入都不冒泡，改装成原生监听器
  const bind = useNativeEvents(
    ctx.api.getItemProps(item),
    ['onFocus', 'onPointerEnter'],
  )
  // 层号回 collection 里查，条目只自报值；api 每渲染一份，效应里现读最新那一份
  const apiRef = useLatest(ctx.api)

  // 本条目持有焦点时，value 变更重报焦点条目
  useEffect(() => {
    const prev = previous.current
    previous.current = value
    // value 没变：不用重报
    if (prev === value)
      return
    const svc = ctx.service
    // 机器没在运行（整组一起卸载时已停机）：不再发事件
    if (svc.getStatus() !== 'Started')
      return
    // 本条目当下没持有焦点：它不是焦点锚点，无需重报
    if (!itemEl.current || svc.scope.getActiveElement() !== itemEl.current)
      return
    const meta = apiRef.current.levels.flatMap(level => level.items).find(one => one.value === value)
    // 新 value 在 collection 里查得到才重报，查不到就不管
    if (meta)
      svc.send({ type: 'ITEM.FOCUS', level: meta.level, value })
  }, [ctx.service, value])

  // 卸载时上报焦点丢失：按「本条目当下正持有焦点」判定，不按 value 比对
  useIsomorphicLayoutEffect(() => () => {
    const svc = ctx.service
    // 机器没在运行：不再发事件
    if (svc.getStatus() !== 'Started')
      return
    // 只有卸载时正持有焦点的条目才上报，让机器按当前数据重挑锚点
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      svc.send({ type: 'ITEM.LOST' })
  }, [ctx.service])

  return (
    <CascaderItemProvider value={item}>
      <div
        {...mergeReactProps(
          bind.attrs,
          rest,
          { ref: bind.ref },
          { ref: (el: HTMLDivElement | null) => { itemEl.current = el } },
        )}
      >
        {children}
      </div>
    </CascaderItemProvider>
  )
}

export interface XhCascaderItemTextProps extends ComponentPropsWithRef<'span'> {}
/** 条目文字：属性来自所在条目的身份。 */
export function XhCascaderItemText({ children, ...rest }: XhCascaderItemTextProps): ReactNode {
  const ctx = useCascaderContext()
  const item = useCascaderItemContext()
  return <span {...mergeReactProps(ctx.api.getItemTextProps(item), rest)}>{children}</span>
}

/** 条目的第 2 行副文本，跨文字槽、走 muted 档。 */
export interface XhCascaderItemDescriptionProps extends ComponentPropsWithRef<'span'> {}
/** 条目的第二行副文本。 */
export function XhCascaderItemDescription({ children, ...rest }: XhCascaderItemDescriptionProps): ReactNode {
  const ctx = useCascaderContext()
  const item = useCascaderItemContext()
  return <span {...mergeReactProps(ctx.api.getItemDescriptionProps(item), rest)}>{children}</span>
}

/** 条目行尾的作者内容（计数、徽标）。 */
export interface XhCascaderItemSuffixProps extends ComponentPropsWithRef<'span'> {}
/** 条目行尾的作者内容（计数、徽标）。 */
export function XhCascaderItemSuffix({ children, ...rest }: XhCascaderItemSuffixProps): ReactNode {
  const ctx = useCascaderContext()
  const item = useCascaderItemContext()
  return <span {...mergeReactProps(ctx.api.getItemSuffixProps(item), rest)}>{children}</span>
}

export interface XhCascaderItemIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 条目的选中标记；多选下是行首勾选框。 */
export function XhCascaderItemIndicator({ children, ...rest }: XhCascaderItemIndicatorProps): ReactNode {
  const ctx = useCascaderContext()
  const item = useCascaderItemContext()
  return <span {...mergeReactProps(ctx.api.getItemIndicatorProps(item), rest)}>{children}</span>
}

export interface XhCascaderFooterProps extends ComponentPropsWithRef<'div'> {}
/**
 * 浮层底部的操作区：写在 content 中、与列并列，横跨全部列；
 * 列表框语义在每一列上，放在这里的按钮既不进入列的拥有关系，也不参与方向键导航。
 */
export function XhCascaderFooter({ children, ...rest }: XhCascaderFooterProps): ReactNode {
  const ctx = useCascaderContext()
  return <div {...mergeReactProps(ctx.api.getFooterProps(), rest)}>{children}</div>
}

/** 标准结构里各部件对应的组件；委派部件按「组件名/部件名」查。 */
const CASCADER_PARTS = {
  'label': XhCascaderLabel,
  'control': XhCascaderControl,
  'trigger': XhCascaderTrigger,
  'value-text': XhCascaderValueText,
  'tag-list': XhCascaderTagList,
  'indicator': XhCascaderIndicator,
  'clear-trigger': XhCascaderClearTrigger,
  'positioner': XhCascaderPositioner,
  'content': XhCascaderContent,
  'input': XhCascaderInput,
  'search-list': XhCascaderSearchList,
  'column': XhCascaderColumn,
  'item': XhCascaderItem,
  'item-text': XhCascaderItemText,
  'item-description': XhCascaderItemDescription,
  'item-indicator': XhCascaderItemIndicator,
  'tag/tag': XhCascaderTag,
  'tag/overflow-tag': XhCascaderOverflowTag,
}

/** 浮层自己铺空态与在途，候选列表自己铺每条候选，列自己铺懒分支的三块状态：铺结构时去掉这些格子。 */
const SELF_ASSEMBLED: ReadonlySet<string> = new Set(['empty', 'loading', 'search-item', 'branch-loading', 'branch-error', 'branch-retry-trigger'])

/** 递归去掉由组件自己装配的格子（空态、在途、候选与懒分支状态）；纯文字节点没有 part，原样保留。 */
function withoutSelfAssembled(nodes: readonly StructureChild[]): StructureChild[] {
  return nodes.flatMap((node): StructureChild[] => {
    // 纯文字节点没有 part，原样保留
    if (!('part' in node))
      return [node]
    // 浮层或列自己会铺这个格子：这里去掉，免得铺两遍
    if (SELF_ASSEMBLED.has(node.part))
      return []
    return [node.children ? { ...node, children: withoutSelfAssembled(node.children) } : node]
  })
}

/**
 * 未写 children 时铺开的整套结构：照 headless 的 cascaderStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。文字以外的标题内容交给 label 部件；表单影子仍由根按选中路径装配在后面。
 */
function renderDefaultStructure(api: CascaderApi, label: ReactNode, options: { clearable?: boolean, searchable?: boolean }): ReactNode[] {
  const slotted = label != null && typeof label !== 'string'
  const nodes = cascaderStructure(api, { ...options, label: typeof label === 'string' ? label : undefined, slotted: name => name === 'label' && slotted })
  return renderStructure(withoutSelfAssembled(nodes), CASCADER_PARTS, node => (node.slot ? label : undefined))
}
