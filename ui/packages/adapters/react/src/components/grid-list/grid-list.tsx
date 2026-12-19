/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Size, Tone } from '@xihan-ui/core'
import type { GridListNode, GridListSchema, GridListSelectionMode, GridListTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { useMemo } from 'react'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { machineHostRef } from '../../runtime/use-machine'
import { GridListProvider, GridListRowProvider, useGridListContext, useGridListRow } from './context'
import { useGridList } from './use-grid-list'

type GridListProps = GridListSchema['props']

export interface XhGridListRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'dir' | 'defaultValue' | 'onChange'> {
  collection?: GridListNode[]
  value?: string | string[]
  defaultValue?: string | string[]
  selectionMode?: GridListSelectionMode
  /** 点行触发行主操作（onAction，比如看详情）而不是选中；选中只由行首方框与空格键改变。 */
  actionOnClick?: boolean
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  loading?: boolean
  loop?: boolean
  typeahead?: boolean
  dir?: Direction
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  translations?: Partial<GridListTranslations>
  onValueChange?: GridListProps['onValueChange']
  onAction?: GridListProps['onAction']
  children?: ReactNode
}

/** 根：建机器并经上下文分发给各行与部件；根节点绑定原生 focus 监听与机器宿主引用。 */
export function XhGridListRoot({
  collection,
  value,
  defaultValue,
  selectionMode,
  actionOnClick,
  disabled,
  readOnly,
  invalid,
  loading,
  loop,
  typeahead,
  dir,
  variant,
  tone,
  size,
  translations,
  onValueChange,
  onAction,
  children,
  ...rest
}: XhGridListRootProps): ReactNode {
  const context = useGridList(withXhConfig('grid-list', {
    collection,
    value,
    defaultValue,
    selectionMode,
    actionOnClick,
    disabled,
    readOnly,
    invalid,
    loading,
    loop,
    typeahead,
    dir,
    variant,
    tone,
    size,
    translations,
    onValueChange,
    onAction,
  }) as GridListProps)
  const api = context.api
  // onFocus 走原生监听（focus 不冒泡，不依赖合成事件）
  const bind = useNativeEvents(api.getRootProps(), ['onFocus'])
  return (
    <GridListProvider value={context}>
      <div {...mergeReactProps(bind.attrs, rest, { ref: bind.ref }, { ref: machineHostRef(context.service) })}>
        {children}
      </div>
    </GridListProvider>
  )
}

XhGridListRoot.xhEvents = ['value-change', 'action'] as const

export interface XhGridListLabelProps extends ComponentPropsWithRef<'span'> {}
/** 标题：渲出来时向根登记，根据此决定 aria-labelledby 是否指过来。 */
export function XhGridListLabel({ children, ...rest }: XhGridListLabelProps): ReactNode {
  const { api, registerLabel } = useGridListContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(registerLabel)
  return <span {...mergeReactProps(api.getLabelProps(), rest)}>{children}</span>
}

export interface XhGridListRowProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string
  disabled?: boolean
}
/** 行：把 value、disabled 经上下文交给行内各部件，焦点监听走原生。 */
export function XhGridListRow({ value, disabled, children, ...rest }: XhGridListRowProps): ReactNode {
  const { api } = useGridListContext()
  const row = useMemo(() => ({ value, disabled }), [value, disabled])
  const bind = useNativeEvents(api.getRowProps(row), ['onFocus'])
  return (
    <GridListRowProvider value={row}>
      <div {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>{children}</div>
    </GridListRowProvider>
  )
}

export interface XhGridListRowSelectionIndicatorProps extends ComponentPropsWithRef<'span'> {}

/** 行首的勾选标记。 */
function RowSelectionIndicator({ children, ...rest }: XhGridListRowSelectionIndicatorProps): ReactNode {
  const { api } = useGridListContext()
  const row = useGridListRow()
  return <span {...mergeReactProps(api.getRowSelectionIndicatorProps(row), rest)}>{children}</span>
}
export const XhGridListRowSelectionIndicator = RowSelectionIndicator

/** 行内几个 div 部件共用的渲染：getter 名决定取哪份属性。 */
function rowPart(
  getter: 'getRowContentProps' | 'getRowTextProps' | 'getRowDescriptionProps' | 'getRowActionsProps',
  props: ComponentPropsWithRef<'div'>,
): ReactNode {
  const { api } = useGridListContext()
  const row = useGridListRow()
  const { children, ...rest } = props
  return <div {...mergeReactProps(api[getter](row), rest)}>{children}</div>
}

/** 行里的内容、文本、说明与操作区四个部件同一副 props。 */
interface GridListRowPartProps extends ComponentPropsWithRef<'div'> {}
export type XhGridListRowContentProps = GridListRowPartProps
export type XhGridListRowTextProps = GridListRowPartProps
export type XhGridListRowDescriptionProps = GridListRowPartProps
export type XhGridListRowActionsProps = GridListRowPartProps

/** 行内容：role 为 gridcell。 */
export function XhGridListRowContent(props: XhGridListRowContentProps): ReactNode {
  return rowPart('getRowContentProps', props)
}
/** 行文本。 */
export function XhGridListRowText(props: XhGridListRowTextProps): ReactNode {
  return rowPart('getRowTextProps', props)
}
/** 行说明文字。 */
export function XhGridListRowDescription(props: XhGridListRowDescriptionProps): ReactNode {
  return rowPart('getRowDescriptionProps', props)
}
/** 行末操作区：role 为 gridcell。 */
export function XhGridListRowActions(props: XhGridListRowActionsProps): ReactNode {
  return rowPart('getRowActionsProps', props)
}

export interface XhGridListRowActionProps extends ComponentPropsWithRef<'button'> {}
/** 行内的操作按钮：点它不触发行的选中，Enter / 空格也交给按钮自己。 */
export function XhGridListRowAction({ children, ...rest }: XhGridListRowActionProps): ReactNode {
  const { api } = useGridListContext()
  const row = useGridListRow()
  return <button {...mergeReactProps(api.getRowActionProps(row), rest)}>{children}</button>
}

export interface XhGridListEmptyProps extends ComponentPropsWithRef<'div'> {}
/** 空态：按是否有行与是否正在加载显隐。 */
export function XhGridListEmpty({ children, ...rest }: XhGridListEmptyProps): ReactNode {
  const { api } = useGridListContext()
  return <div {...mergeReactProps(api.getEmptyProps(), rest)}>{children}</div>
}

export interface XhGridListLoadingProps extends ComponentPropsWithRef<'div'> {}
/** 加载占位：还没有行、正在取数时显示。 */
export function XhGridListLoading({ children, ...rest }: XhGridListLoadingProps): ReactNode {
  const { api } = useGridListContext()
  return <div {...mergeReactProps(api.getLoadingProps(), rest)}>{children}</div>
}
