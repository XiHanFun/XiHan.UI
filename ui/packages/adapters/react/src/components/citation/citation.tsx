/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Placement, Size } from '@xihan-ui/core'
import type { CitationPreviewMode, CitationPreviewProps, CitationSchema, CitationSource, CitationTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { PortalContainer } from '../../runtime/portal'
import { citationSourceTitle } from '@xihan-ui/headless'
import { useMemo } from 'react'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { XhPortal } from '../../runtime/portal'
import { slotPaints } from '../../runtime/slot-content'
import { CitationProvider, CitationSourceProvider, useCitationContext, useCitationSource } from './context'
import { useCitation } from './use-citation'

type CitationProps = CitationSchema['props']

export interface XhCitationRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'dir'> {
  sources?: readonly CitationSource[]
  activeSourceId?: string | null
  defaultActiveSourceId?: string | null
  open?: boolean
  defaultOpen?: boolean
  disabled?: boolean
  loop?: boolean
  dir?: Direction
  size?: Size
  /** 预览怎样出现，缺省 inline；hover 档把预览放进 XhCitationPositioner。 */
  previewMode?: CitationPreviewMode
  /** hover 档：指针停在引用上到卡片出现的等待毫秒，缺省 700。 */
  openDelay?: number
  /** hover 档：指针离开到收起的等待毫秒，缺省 300。 */
  closeDelay?: number
  /** hover 档：卡片刚收起的这么久里指向另一处引用直接接替，缺省 300。 */
  skipDelay?: number
  /** hover 档：卡片相对引用编号的朝向，缺省 bottom。 */
  placement?: Placement
  /** hover 档：卡片与引用编号的间距（px）。 */
  offset?: number
  translations?: Partial<CitationTranslations>
  onActiveSourceChange?: CitationProps['onActiveSourceChange']
  onOpenChange?: CitationProps['onOpenChange']
  onSourceOpen?: CitationProps['onSourceOpen']
  children?: ReactNode
}

/** 引用根：并入全局配置里的缺省后建机器，向后代提供上下文，渲出根容器。 */
export function XhCitationRoot({
  sources,
  activeSourceId,
  defaultActiveSourceId,
  open,
  defaultOpen,
  disabled,
  loop,
  dir,
  size,
  previewMode,
  openDelay,
  closeDelay,
  skipDelay,
  placement,
  offset,
  translations,
  onActiveSourceChange,
  onOpenChange,
  onSourceOpen,
  children,
  ...rest
}: XhCitationRootProps): ReactNode {
  const context = useCitation(withXhConfig('citation', {
    sources,
    activeSourceId,
    defaultActiveSourceId,
    open,
    defaultOpen,
    disabled,
    loop,
    dir,
    size,
    previewMode,
    openDelay,
    closeDelay,
    skipDelay,
    placement,
    offset,
    translations,
    onActiveSourceChange,
    onOpenChange,
    onSourceOpen,
  }) as CitationProps)
  return (
    <CitationProvider value={context}>
      <div {...mergeReactProps(context.api.getRootProps(), { ref: context.rootRef }, rest)}>{children}</div>
    </CitationProvider>
  )
}

XhCitationRoot.xhEvents = ['active-source-change', 'open-change', 'source-open'] as const

export interface XhCitationTextProps extends ComponentPropsWithRef<'span'> {}
/** 正文里的引用文字。 */
export function XhCitationText({ children, ...rest }: XhCitationTextProps): ReactNode {
  const { api } = useCitationContext()
  return <span {...mergeReactProps(api.getTextProps(), rest)}>{children}</span>
}

export interface XhCitationTriggerProps extends ComponentPropsWithRef<'button'> {
  /** 这一处引用的来源；一处引多个来源时改写 sourceIds，两者只写一个。 */
  sourceId?: string
  /** 一处引用多个来源，预览里可以在它们之间轮换。 */
  sourceIds?: readonly string[]
  citationId?: string
  anchorIndex?: number
}
/** 行内引用钮：单来源写 sourceId，一处多源写 sourceIds，其余交给 connect 处理。 */
export function XhCitationTrigger({ sourceId, sourceIds, citationId, anchorIndex, disabled, children, ...rest }: XhCitationTriggerProps): ReactNode {
  const { api } = useCitationContext()
  // hover 档的指针进出与聚焦装成原生监听器：这三个事件不冒泡，委派在根容器上的合成事件收不到
  const bind = useNativeEvents(
    api.getTriggerProps({ sourceId, sourceIds, citationId, anchorIndex, disabled }),
    ['onFocus', 'onPointerEnter', 'onPointerLeave'],
  )
  return (
    <button {...mergeReactProps(bind.attrs, { ref: bind.ref }, rest)}>
      {children}
    </button>
  )
}

export interface XhCitationPositionerProps extends ComponentPropsWithRef<'div'> {
  /** 本实例的 Portal 容器；优先于应用级配置。 */
  container?: PortalContainer
}
/**
 * hover 档的浮层定位壳：预览放进它里面，锚定到当前那处引用旁并搬到 portal 落点。
 * inline 档不搬家，皮肤把它排成 display: contents，里面的预览照常在正文流里。
 */
export function XhCitationPositioner({ container, children, ...rest }: XhCitationPositionerProps): ReactNode {
  const ctx = useCitationContext()
  // 只摘指针进出：焦点那两个处理器挂的是冒泡的 focusin / focusout，落在 React 的 onFocus / onBlur 上正好
  const positioner = ctx.api.getPositionerProps()
  const bind = useNativeEvents(positioner, ['onPointerEnter', 'onPointerLeave'])
  const shell = (
    <div {...mergeReactProps(bind.attrs, { ref: bind.ref }, { ref: ctx.positionerRef }, rest)}>
      {children}
    </div>
  )
  // inline 档不搬家：定位壳留在正文流里
  if (ctx.api.previewMode !== 'hover')
    return shell
  // 卡片没渲染（没展开，退场也播完）时定位壳是 hidden，不建视觉桥：正文里引用多，每处一台
  return <XhPortal container={container} source={ctx.rootRef} present={positioner.hidden !== true}>{shell}</XhPortal>
}

export interface XhCitationPreviewProps extends ComponentPropsWithRef<'section'> {
  sourceId: string
  anchorIndex?: number
}
/** 预览卡片：作者写了内容就用作者的，没写就铺默认的标题、来源、引文与打开链接。 */
export function XhCitationPreview({ sourceId, anchorIndex, children, ...rest }: XhCitationPreviewProps): ReactNode {
  const { api } = useCitationContext()
  const item = { sourceId, anchorIndex }
  return (
    <section {...mergeReactProps(api.getPreviewProps(item), rest)}>
      {slotPaints(children) ? children : <DefaultPreview item={item} />}
    </section>
  )
}

export interface XhCitationListProps extends ComponentPropsWithRef<'ol'> {}
/** 来源列表：作者没写内容时按 sources 逐条铺出；焦点落到列表本身时由 connect 转交给具体一行。 */
export function XhCitationList({ children, ...rest }: XhCitationListProps): ReactNode {
  const { api } = useCitationContext()
  const bind = useNativeEvents(api.getListProps(), ['onFocus'])
  return (
    <ol {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
      {slotPaints(children) ? children : api.sources.map(source => <XhCitationSource key={source.sourceId} sourceId={source.sourceId} />)}
    </ol>
  )
}

export interface XhCitationSourceProps extends Omit<ComponentPropsWithRef<'li'>, 'value'> {
  sourceId: string
  disabled?: boolean
}
/** 来源列表的一行：向后代提供当前来源，作者没写内容时铺默认的序号、标题与出处。 */
export function XhCitationSource({ sourceId, disabled, children, ...rest }: XhCitationSourceProps): ReactNode {
  const { api } = useCitationContext()
  const item = useMemo(() => ({ sourceId, disabled }), [sourceId, disabled])
  return (
    <CitationSourceProvider value={item}>
      <li {...mergeReactProps(api.getSourceProps(item), rest)}>
        {children ?? (
          <XhCitationSourceLink>
            <XhCitationSourceIndex />
            <span>
              <XhCitationSourceTitle />
              <XhCitationSourceMeta />
            </span>
          </XhCitationSourceLink>
        )}
      </li>
    </CitationSourceProvider>
  )
}

export interface XhCitationSourceLinkProps extends ComponentPropsWithRef<'button'> {}
/** 来源列表里的一行按钮。 */
export function XhCitationSourceLink({ children, ...rest }: XhCitationSourceLinkProps): ReactNode {
  const { api } = useCitationContext()
  const item = useCitationSource()
  const bind = useNativeEvents(api.getSourceLinkProps(item), ['onFocus'])
  return <button {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>{children}</button>
}

/** 来源条目里的序号、标题与元信息三个部件同一副 props。 */
interface CitationSourcePartProps extends ComponentPropsWithRef<'span'> {}
export type XhCitationSourceIndexProps = CitationSourcePartProps
export type XhCitationSourceTitleProps = CitationSourcePartProps
export type XhCitationSourceMetaProps = CitationSourcePartProps

/** 来源序号：作者没写内容时显示它在 sources 里的位置（从 1 起）。 */
export function XhCitationSourceIndex({ children, ...rest }: XhCitationSourceIndexProps): ReactNode {
  const { api } = useCitationContext()
  const item = useCitationSource()
  const index = api.sources.findIndex(source => source.sourceId === item.sourceId) + 1
  return <span {...mergeReactProps(api.getSourceIndexProps(item), rest)}>{children ?? index}</span>
}

/** 来源标题：作者没写内容时取来源的标题。 */
export function XhCitationSourceTitle({ children, ...rest }: XhCitationSourceTitleProps): ReactNode {
  const { api } = useCitationContext()
  const item = useCitationSource()
  const current = api.sources.find(source => source.sourceId === item.sourceId)
  return <span {...mergeReactProps(api.getSourceTitleProps(item), rest)}>{children ?? citationSourceTitle(current)}</span>
}

/** 来源出处：作者没写内容时取来源的出处文字。 */
export function XhCitationSourceMeta({ children, ...rest }: XhCitationSourceMetaProps): ReactNode {
  const { api } = useCitationContext()
  const item = useCitationSource()
  const current = api.sources.find(source => source.sourceId === item.sourceId)
  return <span {...mergeReactProps(api.getSourceMetaProps(item), rest)}>{children ?? api.sourceMetaText(current)}</span>
}

/** 默认预览卡片：标题与出处、一处多源的翻页、引文、打开链接；来源已不在 sources 里时不渲。 */
function DefaultPreview({ item }: { item: CitationPreviewProps }): ReactNode {
  const { api } = useCitationContext()
  const current = api.sources.find(source => source.sourceId === item.sourceId)
  // 预览对应的来源已不存在：不渲任何内容
  if (!current)
    return null
  // 取引文的锚点：预览的就是当前来源时以机器记下的锚点为准，否则用传入的，都没有取第一个
  const anchorIndex = api.activeSourceId === item.sourceId ? api.activeAnchorIndex ?? item.anchorIndex ?? 0 : item.anchorIndex ?? 0
  const quote = current.anchors?.[anchorIndex]?.quote
  const linkProps = api.getPreviewLinkProps(item)
  const at = api.getPreviewPosition(item)
  return (
    <>
      <header {...api.getPreviewHeaderProps(item)}>
        <span>
          <strong {...api.getPreviewTitleProps(item)}>{citationSourceTitle(current)}</strong>
          <span {...api.getPreviewMetaProps(item)}>{api.sourceMetaText(current)}</span>
        </span>
        {/* 一处多源的轮换：只有一个来源时这三件带 hidden */}
        <button {...api.getPrevTriggerProps(item)} />
        <span {...api.getPreviewIndexProps(item)}>{at ? `${at.index} / ${at.total}` : ''}</span>
        <button {...api.getNextTriggerProps(item)} />
        <button {...api.getCloseTriggerProps(item)} />
      </header>
      <blockquote {...api.getQuoteProps(item)}>{quote}</blockquote>
      {current.type === 'source-url'
        ? <a {...linkProps}>{api.previewLinkText(item)}</a>
        : <button {...linkProps}>{api.previewLinkText(item)}</button>}
    </>
  )
}
