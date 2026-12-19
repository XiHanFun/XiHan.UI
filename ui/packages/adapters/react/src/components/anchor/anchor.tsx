/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { AnchorApi, AnchorNode, AnchorSchema, AnchorTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { anchorStructure } from '@xihan-ui/headless'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { renderStructure } from '../../runtime/structure'
import { AnchorProvider, useAnchorContext } from './context'
import { useAnchor } from './use-anchor'

type AnchorProps = AnchorSchema['props']

/** 根上自有的取值；dir 与 defaultValue 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'nav'>, 'defaultValue' | 'dir'>

export interface XhAnchorRootProps extends RootElementProps {
  value?: string | null
  defaultValue?: string | null
  /** 目录数据：目标区块的 id 或 `{ value, label }`；不给 children 时按它铺出标准结构。 */
  collection?: readonly AnchorNode[]
  offset?: number
  bounds?: number
  smooth?: boolean
  orientation?: Orientation
  dir?: Direction
  translations?: Partial<AnchorTranslations>
  tone?: Tone
  size?: Size
  /** 判定线所依附的滚动容器取值器，默认挂在窗口上；挂载效应执行时求值。 */
  target?: () => HTMLElement | null
  onValueChange?: AnchorProps['onValueChange']
  children?: ReactNode
}

/** 根节点渲染为 nav 地标。 */
export function XhAnchorRoot({
  value,
  defaultValue,
  collection,
  offset,
  bounds,
  smooth,
  orientation,
  dir,
  translations,
  tone,
  size,
  target,
  onValueChange,
  children,
  ...rest
}: XhAnchorRootProps): ReactNode {
  const ctx = useAnchor(withXhConfig('anchor', {
    value,
    defaultValue,
    collection,
    offset,
    bounds,
    smooth,
    orientation,
    dir,
    translations,
    tone,
    size,
    onValueChange,
  }) as AnchorProps, target)
  return (
    <AnchorProvider value={ctx}>
      <nav {...mergeReactProps(ctx.api.getRootProps(), rest)}>
        {children ?? renderDefaultStructure(ctx.api)}
      </nav>
    </AnchorProvider>
  )
}

XhAnchorRoot.xhEvents = ['value-change'] as const

export interface XhAnchorListProps extends ComponentPropsWithRef<'ul'> {}
// 用 ul 而非 div：目录是一组并列的去处，读屏会念「列表，共 n 项」；不用 ol，目录没有层级顺序语义。
export function XhAnchorList({ children, ...rest }: XhAnchorListProps): ReactNode {
  const ctx = useAnchorContext()
  return (
    <ul
      {...mergeReactProps(
        ctx.api.getListProps(),
        rest,
        { ref: (el: HTMLUListElement | null) => { ctx.listRef.current = el } },
      )}
    >
      {children}
    </ul>
  )
}

export interface XhAnchorItemProps extends ComponentPropsWithRef<'li'> {}
/** 目录条目（li）：套上 connect 给的条目属性。 */
export function XhAnchorItem({ children, ...rest }: XhAnchorItemProps): ReactNode {
  const ctx = useAnchorContext()
  return <li {...mergeReactProps(ctx.api.getItemProps(), rest)}>{children}</li>
}

export interface XhAnchorLinkProps extends Omit<ComponentPropsWithRef<'a'>, 'value'> {
  value: string
}
/** href 由 value 派生为 `#id`；smooth 关闭时退化为原生片段跳转。 */
export function XhAnchorLink({ value, children, ...rest }: XhAnchorLinkProps): ReactNode {
  const ctx = useAnchorContext()
  return <a {...mergeReactProps(ctx.api.getLinkProps({ value }), rest)}>{children}</a>
}

export interface XhAnchorLinkTextProps extends ComponentPropsWithRef<'span'> {}
/** 链接中的文字载体：链接内另有图标时，省略号只裁剪这一段。 */
export function XhAnchorLinkText({ children, ...rest }: XhAnchorLinkTextProps): ReactNode {
  const ctx = useAnchorContext()
  return <span {...mergeReactProps(ctx.api.getLinkTextProps(), rest)}>{children}</span>
}

export interface XhAnchorIndicatorProps extends ComponentPropsWithRef<'li'> {}
/** 指示条容器，位置由状态机计算后写入内联样式；渲染为 li 以 list 为定位参照系。 */
export function XhAnchorIndicator({ ...rest }: XhAnchorIndicatorProps): ReactNode {
  const ctx = useAnchorContext()
  return <li {...mergeReactProps(ctx.api.getIndicatorProps(), rest)} />
}

/** 标准结构里各部件对应的组件。 */
const ANCHOR_PARTS = {
  list: XhAnchorList,
  item: XhAnchorItem,
  link: XhAnchorLink,
  indicator: XhAnchorIndicator,
}

/** 未给 children 时照 anchorStructure 铺开的目录，与 Web Components 不写部件时元素生成的节点出自同一份。 */
function renderDefaultStructure(api: AnchorApi): ReactNode[] {
  return renderStructure(anchorStructure(api), ANCHOR_PARTS)
}
