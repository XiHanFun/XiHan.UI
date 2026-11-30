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

function RowSelectionIndicator({ children, ...rest }: XhGridListRowSelectionIndicatorProps): ReactNode {
  const { api } = useGridListContext()
  const row = useGridListRow()
  return <span {...mergeReactProps(api.getRowSelectionIndicatorProps(row), rest)}>{children}</span>
}
export const XhGridListRowSelectionIndicator = RowSelectionIndicator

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

export function XhGridListRowContent(props: XhGridListRowContentProps): ReactNode {
  return rowPart('getRowContentProps', props)
}
export function XhGridListRowText(props: XhGridListRowTextProps): ReactNode {
  return rowPart('getRowTextProps', props)
}
export function XhGridListRowDescription(props: XhGridListRowDescriptionProps): ReactNode {
  return rowPart('getRowDescriptionProps', props)
}
export function XhGridListRowActions(props: XhGridListRowActionsProps): ReactNode {
  return rowPart('getRowActionsProps', props)
}

export interface XhGridListRowActionProps extends ComponentPropsWithRef<'button'> {}
export function XhGridListRowAction({ children, ...rest }: XhGridListRowActionProps): ReactNode {
  const { api } = useGridListContext()
  const row = useGridListRow()
  return <button {...mergeReactProps(api.getRowActionProps(row), rest)}>{children}</button>
}

export interface XhGridListEmptyProps extends ComponentPropsWithRef<'div'> {}
export function XhGridListEmpty({ children, ...rest }: XhGridListEmptyProps): ReactNode {
  const { api } = useGridListContext()
  return <div {...mergeReactProps(api.getEmptyProps(), rest)}>{children}</div>
}

export interface XhGridListLoadingProps extends ComponentPropsWithRef<'div'> {}
export function XhGridListLoading({ children, ...rest }: XhGridListLoadingProps): ReactNode {
  const { api } = useGridListContext()
  return <div {...mergeReactProps(api.getLoadingProps(), rest)}>{children}</div>
}
