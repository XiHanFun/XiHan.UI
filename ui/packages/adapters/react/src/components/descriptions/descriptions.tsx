/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size } from '@xihan-ui/core'
import type { DescriptionsApi, DescriptionsColumns, DescriptionsNode, DescriptionsNodeMeta, DescriptionsPlacement, DescriptionsProps, StructureNode } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ElementType, ReactNode } from 'react'
import { connectDescriptions, descriptionsStructure } from '@xihan-ui/headless'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { reactNormalize } from '../../runtime/normalize-props'
import { renderStructure } from '../../runtime/structure'
import { DescriptionsProvider, useDescriptionsContext } from './context'

export interface XhDescriptionsRootProps extends ComponentPropsWithRef<'dl'> {
  /** 各组的数据：不给 children 时按它铺出标准结构。 */
  collection?: readonly DescriptionsNode[]
  /** 标准结构里一格的取值，可得到这一组的元信息；未提供时取值铺 collection 里的 value。 */
  renderValue?: (item: DescriptionsNodeMeta) => ReactNode
  /** 每行排几组，一到六列；未写即每行一组。 */
  columns?: DescriptionsColumns
  /** 形态：ghost 不画壳（默认），outline 绘制外框并在格与格之间补网格线，subtle 淡底。默认 ghost。 */
  variant?: ControlVariant
  /** 标签的位置：top / left；未写即标签在上。 */
  placement?: DescriptionsPlacement
  /** 尺寸：sm / md / lg。 */
  size?: Size
  /** 根渲染为哪个标签，默认 dl。 */
  as?: ElementType
  /**
   * 列表之前的头部：放 XhDescriptionsHeader（内含 Title 与 Extra）。
   * 它渲染为根的兄弟排在列表前：根常写成 dl，dl 的子节点只能是成对的 dt / dd。
   */
  header?: ReactNode
}

/** 一组只读的标签与取值：四个轴只落在这一层，各格从这里继承。 */
export function XhDescriptionsRoot({
  collection,
  renderValue,
  columns,
  variant,
  placement,
  size,
  as = 'dl',
  header,
  children,
  ...rest
}: XhDescriptionsRootProps): ReactNode {
  const configured = withXhConfig('descriptions', { collection, columns, variant, placement, size }) as DescriptionsProps
  const api = connectDescriptions(configured, reactNormalize)
  const Tag = as as 'dl'
  return (
    <DescriptionsProvider value={{ api }}>
      {header}
      <Tag {...mergeReactProps(api.getRootProps(), rest)}>
        {children ?? renderDefaultStructure(api, renderValue)}
      </Tag>
    </DescriptionsProvider>
  )
}

export interface XhDescriptionsItemProps extends ComponentPropsWithRef<'div'> {
  /** 每一格渲染为哪个标签，默认 div。 */
  as?: ElementType
  /** 该格横跨几列，未写即占一列；上限是根上的 columns。 */
  span?: number
}

/** 一组标签与取值包一层，使其成为网格中的一格。 */
export function XhDescriptionsItem({ as = 'div', span, children, ...rest }: XhDescriptionsItemProps): ReactNode {
  const ctx = useDescriptionsContext()
  const Tag = as as 'div'
  return (
    <Tag {...mergeReactProps(ctx.api.getItemProps({ span }), rest)}>
      {children}
    </Tag>
  )
}

export interface XhDescriptionsLabelProps extends ComponentPropsWithRef<'dt'> {
  /** 标签渲染为哪个标签，默认 dt。 */
  as?: ElementType
}

/** 一组的标签，缺省渲染为 dt，可用 as 换标签。 */
export function XhDescriptionsLabel({ as = 'dt', children, ...rest }: XhDescriptionsLabelProps): ReactNode {
  const ctx = useDescriptionsContext()
  const Tag = as as 'dt'
  return (
    <Tag {...mergeReactProps(ctx.api.getLabelProps(), rest)}>
      {children}
    </Tag>
  )
}

export interface XhDescriptionsValueProps extends ComponentPropsWithRef<'dd'> {
  /** 取值渲染为哪个标签，默认 dd。 */
  as?: ElementType
}

/** 一组的取值，缺省渲染为 dd，可用 as 换标签。 */
export function XhDescriptionsValue({ as = 'dd', children, ...rest }: XhDescriptionsValueProps): ReactNode {
  const ctx = useDescriptionsContext()
  const Tag = as as 'dd'
  return (
    <Tag {...mergeReactProps(ctx.api.getValueProps(), rest)}>
      {children}
    </Tag>
  )
}

export interface XhDescriptionsHeaderProps extends ComponentPropsWithRef<'div'> {}

/** 列表之前的头部：左侧标题、右侧附加内容。经 XhDescriptionsRoot 的 header 传入。 */
export function XhDescriptionsHeader({ children, ...rest }: XhDescriptionsHeaderProps): ReactNode {
  const ctx = useDescriptionsContext()
  return (
    <div {...mergeReactProps(ctx.api.getHeaderProps(), rest)}>
      {children}
    </div>
  )
}

export interface XhDescriptionsTitleProps extends ComponentPropsWithRef<'div'> {
  /** 标题渲染为哪个标签，默认 div：组件不往文档大纲里插标题，作者按页面层级改写成 h2 / h3。 */
  as?: ElementType
}

/** 头部标题，缺省渲染为 div，作者按页面层级改成 h2 / h3 等。 */
export function XhDescriptionsTitle({ as = 'div', children, ...rest }: XhDescriptionsTitleProps): ReactNode {
  const ctx = useDescriptionsContext()
  const Tag = as as 'div'
  return (
    <Tag {...mergeReactProps(ctx.api.getTitleProps(), rest)}>
      {children}
    </Tag>
  )
}

export interface XhDescriptionsExtraProps extends ComponentPropsWithRef<'div'> {}

/** 头部右侧的附加内容区。 */
export function XhDescriptionsExtra({ children, ...rest }: XhDescriptionsExtraProps): ReactNode {
  const ctx = useDescriptionsContext()
  return (
    <div {...mergeReactProps(ctx.api.getExtraProps(), rest)}>
      {children}
    </div>
  )
}

/** 按数据铺的一格：结构节点上的跨列数是作者会写在节点上的字符串，交给格子时换成数。 */
function DescriptionsStructureItem({ span, ...rest }: Omit<XhDescriptionsItemProps, 'span'> & { span?: string }): ReactNode {
  return <XhDescriptionsItem {...rest} span={span == null ? undefined : Number(span)} />
}

/** 标准结构里各部件对应的组件。 */
const DESCRIPTIONS_PARTS = {
  item: DescriptionsStructureItem,
  label: XhDescriptionsLabel,
  value: XhDescriptionsValue,
}

/**
 * 未给 children 时照 descriptionsStructure 铺开的各组，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 取值给了 renderValue 就由它提供，否则铺 collection 里的 value。头部照旧经 header。
 */
function renderDefaultStructure(api: DescriptionsApi, renderValue: ((item: DescriptionsNodeMeta) => ReactNode) | undefined): ReactNode[] {
  const nodes = descriptionsStructure(api, { slotted: name => name === 'value' && renderValue != null })
  return renderStructure(nodes, DESCRIPTIONS_PARTS, (node: StructureNode) =>
    node.slot?.name === 'value' ? renderValue?.(node.data as DescriptionsNodeMeta) : undefined)
}
