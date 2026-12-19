/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type {
  CitationApi,
  CitationPreviewProps,
  CitationSchema,
  CitationSource,
  CitationSourceItemProps,
  CitationTriggerProps,
  CitationTriggerTarget,
} from './citation.types'
import {
  contains,
  dataAttr,
  focusItem,
  isItemDisabled,
  ITEM_VALUE_ATTR,
  itemValue,
  navigateItems,
  navIntentFromKey,
  queryItems,
} from '@xihan-ui/core'
import { CITATION_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { citationAnatomy, citationSourceQuery } from './citation.anatomy'
import { CITATION_DEFAULT_PLACEMENT, citationPreviewId, citationSourceLinkId } from './citation.machine'

const parts = citationAnatomy.build()

/** 来源的标题文字：没有来源返回空串；没写标题时网页来源用网址、文档来源用来源 id。 */
function citationSourceTitle(source: CitationSource | undefined): string {
  // 来源已不在 sources 里
  if (!source)
    return ''
  // 写了标题：直接用
  if (source.title)
    return source.title
  return source.type === 'source-url' ? source.url : source.sourceId
}

/** 来源的出处文字：网页取域名，文档取媒体类型（没写就用「文档」的本地化文字）；没有来源返回空串。 */
function citationSourceMetaText(source: CitationSource | undefined, documentLabel: string): string {
  // 来源已不在 sources 里
  if (!source)
    return ''
  // 网页来源：显示域名
  if (source.type === 'source-url') {
    // 网址解析不了：原样显示
    try {
      return new URL(source.url).host
    }
    catch {
      return source.url
    }
  }
  return source.mediaType ?? documentLabel
}

/** 一处行内引用引到的来源：sourceId 与 sourceIds 只写一个，至少一个来源。 */
function triggerSourceIds(item: CitationTriggerProps): readonly string[] {
  // 两个都写了：互相矛盾，报错
  if (item.sourceId !== undefined && item.sourceIds !== undefined)
    throw new Error('[xh] Citation trigger 的 sourceId 与 sourceIds 只能写一个')
  const ids = item.sourceIds ?? (item.sourceId === undefined ? [] : [item.sourceId])
  // 一个来源都没引：报错
  if (ids.length === 0)
    throw new Error('[xh] Citation trigger 至少要引一个来源：写 sourceId 或 sourceIds')
  return ids
}

/** 引用组件的 connect：算出开合、当前来源、一处多源的位置等派生状态，再产出各部件的属性与事件。 */
export function connectCitation<T extends PropTypes>(
  service: Service<CitationSchema>,
  normalize: NormalizeProps<T>,
): CitationApi<T> {
  const { context, prop, scope, send, refs } = service
  const previewMode = prop('previewMode') ?? 'inline'
  const hover = previewMode === 'hover'
  // null 缺省的 cell 读出来是 undefined，这里统一成 null
  const activeGroup = context.get('activeGroup') ?? null
  const shownSourceId = context.get('shownSourceId')
  const position = context.get('position') ?? null
  const sources = prop('sources') ?? []
  const sourceOf = new Map(sources.map(source => [source.sourceId, source]))
  const activeSourceId = context.get('activeSourceId')
  const activeSource = activeSourceId == null ? null : sourceOf.get(activeSourceId) ?? null
  const activeAnchorIndex = context.get('activeAnchorIndex')
  const activeTriggerId = context.get('activeTriggerId')
  const focusedSourceId = context.get('focusedSourceId')
  const leavingSourceId = context.get('leavingSourceId')
  const moved = context.get('moved')
  const previewBlockSizes = context.get('previewBlockSizes')
  const open = context.get('open')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const loop = prop('loop') ?? true
  const labels = resolveTranslations(CITATION_EN_US, prop('translations'))
  const indexOf = (sourceId: string): number => sources.findIndex(source => source.sourceId === sourceId)
  const previewId = (sourceId: string): string => citationPreviewId(scope, sourceId)
  const sourceLinkId = (sourceId: string): string => citationSourceLinkId(scope, sourceId)
  const previewTitleId = (sourceId: string): string => scope.partId(citationAnatomy.name, `preview-title:${sourceId}`)
  const previewLinkId = (sourceId: string): string => scope.partId(citationAnatomy.name, `preview-link:${sourceId}`)
  const triggerId = (item: CitationTriggerProps): string => scope.partId(
    citationAnatomy.name,
    `trigger:${item.citationId ?? `${triggerSourceIds(item).join('+')}:${item.anchorIndex ?? 0}`}`,
  )
  const targetOf = (item: CitationTriggerProps): CitationTriggerTarget => ({
    sourceIds: triggerSourceIds(item),
    anchorIndex: item.anchorIndex ?? null,
    triggerId: triggerId(item),
  })
  const source = (sourceId: string): CitationSource | undefined => sourceOf.get(sourceId)
  /** 某条预览的引文：预览的就是当前来源时以机器记下的锚点为准，否则用传入的，都没有取第一个；没有引文返回空串。 */
  const quote = (item: CitationPreviewProps): string => {
    const current = source(item.sourceId)
    const index = item.sourceId === activeSourceId ? activeAnchorIndex ?? item.anchorIndex ?? 0 : item.anchorIndex ?? 0
    return current?.anchors?.[index]?.quote ?? ''
  }
  const isActive = (sourceId: string): boolean => sourceId === activeSourceId
  const isVisible = (sourceId: string): boolean => open && isActive(sourceId)
  const listItems = (list: HTMLElement): HTMLElement[] => queryItems(list, citationSourceQuery)
  const anchor = focusedSourceId ?? activeSourceId

  /** 引到的来源里有一个在 sources 里就算可用。 */
  const usable = (item: CitationTriggerProps, blocked = disabled): boolean =>
    !blocked && !item.disabled && triggerSourceIds(item).some(id => sourceOf.has(id))

  /** 点一处引用：引的来源都不可用时什么也不做，否则交给机器切换开合。 */
  const activateCitation = (item: CitationTriggerProps): void => {
    // 禁用，或引的来源一个都不在 sources 里：不响应
    if (!usable(item))
      return
    send({ type: 'CITATION.ACTIVATE', target: targetOf(item), toggle: true })
  }

  /**
   * 焦点是否仍在悬停卡片这一侧（引用编号或卡片里）。
   * 只在事件回调里调用：connect 在渲染期求值，那一刻节点还不存在。
   */
  const staysInHover = (related: EventTarget | null): boolean => {
    const node = related as Node | null
    // 没有焦点去向（焦点离开了页面）：当作不在卡片这一侧
    if (node === null)
      return false
    const floating = refs.get('getFloatingEl')()
    // 去向在卡片里：仍算在这一侧
    if (contains(floating, node))
      return true
    const el = node.nodeType === 1 ? node as Element : node.parentElement
    return el?.closest(parts.trigger.selector) != null
  }

  /** 悬停卡片失焦：焦点没有移到卡片或某处引用上，才通知机器收起。 */
  const onHoverBlur = (event: FocusEvent): void => {
    // 焦点去向仍在卡片这一侧：不收
    if (!staysInHover(event.relatedTarget))
      send({ type: 'HOVER.BLUR' })
  }

  /** 该预览在一处多源里的位置；不在当前那组里时为 null。 */
  const positionOf = (item: CitationPreviewProps): { index: number, total: number } | null => {
    // 不在一处多源里，或预览不属于当前这一组：没有位置
    if (activeGroup === null || !activeGroup.includes(item.sourceId))
      return null
    return { index: activeGroup.indexOf(item.sourceId) + 1, total: activeGroup.length }
  }

  /** 点来源列表里的一行：整组禁用、该行禁用或来源已不在 sources 里时不响应。 */
  const activateSource = (item: CitationSourceItemProps): void => {
    // 不可操作：不响应
    if (disabled || item.disabled || !sourceOf.has(item.sourceId))
      return
    send({ type: 'SOURCE.ACTIVATE', sourceId: item.sourceId })
  }

  /** 在来源列表里按意图移动焦点，并把新焦点项告诉机器。 */
  const focusBy = (list: HTMLElement, intent: NavIntent): void => {
    const target = navigateItems(listItems(list), anchor, intent, { loop })
    const next = itemValue(target)
    // 没有可去的项
    if (next == null)
      return
    focusItem(target)
    send({ type: 'SOURCE.FOCUS', sourceId: next })
  }

  /** 把焦点还给触发它的那处引用；那处不在了就退到当前来源在列表里的那一行。 */
  const restoreFocus = (root: HTMLElement): void => {
    const candidate = activeTriggerId ? root.ownerDocument.getElementById(activeTriggerId) : null
    const trigger = candidate && root.contains(candidate) ? candidate : null
    const sourceLink = activeSourceId == null
      ? null
      : queryItems(root, citationSourceQuery).find(item => itemValue(item) === activeSourceId) ?? null
    focusItem(trigger ?? sourceLink)
  }

  const placement = position?.placement ?? prop('placement') ?? CITATION_DEFAULT_PLACEMENT
  // hover 档卡片在场：有一份预览露面，或收起的那一份退场还没播完
  const cardRendered = hover && (shownSourceId != null || leavingSourceId != null)

  // 两颗翻页钮只差方向；兜底字形标记由各自的 getter 经 attrs 写在自己身上（门禁按 getter 切片认投影）
  const pager = (item: CitationPreviewProps, delta: 1 | -1, attrs: Record<string, unknown>): T['button'] => {
    const at = positionOf(item)
    const edge = at !== null && !loop && (delta < 0 ? at.index === 1 : at.index === at.total)
    return normalize.button({
      ...parts[delta < 0 ? 'prev-trigger' : 'next-trigger'].attrs,
      ...attrs,
      'type': 'button',
      'hidden': at === null || undefined,
      'disabled': edge || undefined,
      'aria-label': delta < 0 ? labels.previousSource : labels.nextSource,
      'aria-controls': previewId(item.sourceId),
      'data-disabled': dataAttr(edge),
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-size': 'xs',
      'data-xh-action-display': 'always',
      'onClick': () => send({ type: 'GROUP.STEP', delta }),
    })
  }

  return {
    sources,
    activeSource,
    activeSourceId,
    activeAnchorIndex,
    activeGroup: activeGroup !== null && activeGroup.length > 1 ? activeGroup : null,
    previewMode,
    open,
    focusedSourceId,
    setOpen: next => send({ type: 'OPEN.SET', open: next }),
    setActiveSource: sourceId => send({ type: 'SOURCE.ACTIVATE', sourceId }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'dir': prop('dir'),
      'data-preview-mode': previewMode,
      'data-disabled': dataAttr(disabled),
      'data-size': prop('size'),
      // Escape：展开着就收起；焦点在预览里时还要把焦点还给触发它的引用
      'onKeyDown': (event: KeyboardEvent) => {
        // 不是 Escape，或没展开：不管
        if (event.key !== 'Escape' || !open)
          return
        event.preventDefault()
        const root = event.currentTarget as HTMLElement
        const target = event.target as HTMLElement
        send({ type: 'OPEN.SET', open: false, src: 'esc' })
        // 焦点在预览里：收起后还回触发处，免得焦点落进被藏起的卡片
        if (target.closest(parts.preview.selector))
          restoreFocus(root)
      },
    }),
    getTextProps: () => normalize.element({
      ...parts.text.attrs,
    }),
    // 行内引用钮：展开态、名字（单来源写序号与标题，一处多源写几个序号）与 hover 档的指针、聚焦打开都在这里接
    getTriggerProps: (item) => {
      const ids = triggerSourceIds(item)
      const id = triggerId(item)
      const off = !usable(item)
      // 展开的是这一处：当前来源在它引的来源里，且打开它的正是这一处（从来源列表打开时同来源的引用都算）
      const expanded = open && activeSourceId != null && ids.includes(activeSourceId)
        && (activeTriggerId == null || activeTriggerId === id)
      const controls = expanded ? activeSourceId! : ids[0]!
      const label = ids.length > 1
        ? labels.citations(ids.map(sourceId => indexOf(sourceId) + 1))
        : labels.citation(indexOf(ids[0]!) + 1, citationSourceTitle(source(ids[0]!)))
      // hover 档：指针停留与聚焦打开卡片；触屏没有悬停，交给点按
      const hoverTarget = hover && !off
      return normalize.button({
        ...parts.trigger.attrs,
        'id': id,
        'type': 'button',
        'disabled': !usable(item, nativeDisabled) || undefined,
        'aria-expanded': expanded ? 'true' : 'false',
        'aria-controls': previewId(controls),
        'aria-label': label,
        'data-state': expanded ? 'open' : 'closed',
        'data-disabled': dataAttr(off),
        'data-xh-action-control': '',
        'data-xh-action-profile': 'text',
        'data-xh-action-variant': 'subtle',
        'data-xh-action-size': 'xs',
        'data-xh-action-display': 'always',
        'onClick': () => activateCitation(item),
        'onPointerEnter': hoverTarget
          ? (event: PointerEvent) => {
              // 触屏没有悬停：交给点按，不当悬停处理
              if (event.pointerType !== 'touch')
                send({ type: 'TRIGGER.ENTER', target: targetOf(item) })
            }
          : undefined,
        'onPointerLeave': hoverTarget
          ? (event: PointerEvent) => {
              // 触屏的指针离开不算收起
              if (event.pointerType !== 'touch')
                send({ type: 'POINTER.LEAVE' })
            }
          : undefined,
        'onFocus': hoverTarget ? () => send({ type: 'TRIGGER.FOCUS', target: targetOf(item) }) : undefined,
        'onBlur': hoverTarget ? onHoverBlur : undefined,
      })
    },
    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写
      'dir': prop('dir'),
      'data-preview-mode': previewMode,
      // 被搬到 portal 落点后继承不到根上的尺寸档，壳上自己带一份
      'data-size': prop('size'),
      'data-state': hover && open ? 'open' : 'closed',
      'data-placement': hover ? placement : undefined,
      'data-hidden': dataAttr(hover && position?.hidden),
      // 落位才露；inline 档不定位、始终算落位，皮肤把这一层排成 display: contents
      'data-positioned': dataAttr(!hover || overlayPositioned(position)),
      'hidden': (hover && !cardRendered) || undefined,
      'style': hover
        ? { ...overlayFixedStyle(position), ...overlayAvailableSpaceVars('citation', position) }
        : {},
      'onPointerEnter': hover
        ? (event: PointerEvent) => {
            // 触屏不当悬停处理
            if (event.pointerType !== 'touch')
              send({ type: 'FLOATING.ENTER' })
          }
        : undefined,
      'onPointerLeave': hover
        ? (event: PointerEvent) => {
            // 触屏的指针离开不算收起
            if (event.pointerType !== 'touch')
              send({ type: 'POINTER.LEAVE' })
          }
        : undefined,
      'onFocusIn': hover ? () => send({ type: 'FLOATING.FOCUS' }) : undefined,
      'onFocusOut': hover ? onHoverBlur : undefined,
    }),
    // 预览卡片：只有当前来源展开的那一份可见；刚收起的那一份播完退场才藏起
    getPreviewProps: (item) => {
      const visible = isVisible(item.sourceId)
      // 收起后先播完退场（收回 0）才藏起：这几帧里预览还留着，但已不接交互
      const leaving = !visible && leavingSourceId === item.sourceId
      const blockSize = previewBlockSizes[item.sourceId]
      return normalize.element({
        ...parts.preview.attrs,
        'id': previewId(item.sourceId),
        'role': 'region',
        'aria-label': activeTriggerId == null ? labels.preview : undefined,
        'aria-labelledby': visible ? (activeTriggerId ?? sourceLinkId(item.sourceId)) : undefined,
        'data-state': visible ? 'open' : 'closed',
        'data-preview-mode': previewMode,
        // hover 档是锚定瞬态浮层：材质家族配方画 frosted 面
        'data-xh-material': hover ? 'frosted' : undefined,
        // 首帧就开着（或收着）的预览直接呈现：露面的那一份换过之后才播展开与收起；
        // hover 档在卡片里轮换来源时就地换内容，不再播一次出现
        'data-instant': dataAttr(!moved || (hover && context.get('swapped'))),
        'hidden': (!visible && !leaving) || undefined,
        'inert': leaving || undefined,
        // 展开从 0 长到、收起从它收回 0 的内容区高度
        'style': {
          '--xh-_citation-preview-block-size': (visible || leaving) && blockSize != null ? `${blockSize}px` : '',
        },
      })
    },
    getPreviewHeaderProps: _item => normalize.element({
      ...parts['preview-header'].attrs,
    }),
    getPreviewTitleProps: item => normalize.element({
      ...parts['preview-title'].attrs,
      // 预览里那颗打开钮借它当名字的后半句
      id: previewTitleId(item.sourceId),
    }),
    getPreviewMetaProps: _item => normalize.element({
      ...parts['preview-meta'].attrs,
    }),
    getQuoteProps: item => normalize.element({
      ...parts.quote.attrs,
      hidden: quote(item).length === 0 || undefined,
    }),
    sourceMetaText: source => citationSourceMetaText(source, labels.document),
    previewLinkText: item => (source(item.sourceId)?.type === 'source-document' ? labels.previewLinkDocument : labels.previewLinkSource),
    // 预览里的打开链接：网页来源是真链接，文档来源是按钮；点击通知宿主打开这一条来源与锚点
    getPreviewLinkProps: (item) => {
      const current = source(item.sourceId)
      const anchorIndex = item.sourceId === activeSourceId ? activeAnchorIndex ?? item.anchorIndex ?? 0 : item.anchorIndex ?? 0
      return normalize.element({
        ...parts['preview-link'].attrs,
        'href': current?.type === 'source-url' ? current.url : undefined,
        'type': current?.type === 'source-document' ? 'button' : undefined,
        // 名字是它自己看得见的那句（打开来源 / 打开文档）再接上预览标题：
        // 可见文字整句落在名字里（WCAG 2.5.3），读屏也知道打开的是哪一篇
        'id': previewLinkId(item.sourceId),
        'aria-labelledby': `${previewLinkId(item.sourceId)} ${previewTitleId(item.sourceId)}`,
        'data-xh-action-control': '',
        'data-xh-action-profile': current?.type === 'source-document' ? 'text' : undefined,
        'data-xh-action-variant': current?.type === 'source-document' ? 'ghost' : undefined,
        'data-xh-action-size': current?.type === 'source-document' ? 'sm' : undefined,
        'data-xh-action-display': current?.type === 'source-document' ? 'always' : undefined,
        // 点击：通知宿主打开这一条来源
        'onClick': () => {
          // 来源已不在 sources 里：不通知
          if (current)
            send({ type: 'SOURCE.OPEN', sourceId: item.sourceId, anchorIndex })
        },
      })
    },
    getCloseTriggerProps: _item => normalize.button({
      ...parts['close-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': labels.closePreview,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-size': 'xs',
      'data-xh-action-display': 'always',
      // 预览里的关闭钮：收起并把焦点还给触发处
      'onClick': (event: MouseEvent) => {
        send({ type: 'OPEN.SET', open: false, src: 'close-trigger' })
        const root = (event.currentTarget as HTMLElement).closest<HTMLElement>(parts.root.selector)
        // 找得到根才还焦点
        if (root)
          restoreFocus(root)
      },
    }),
    getPrevTriggerProps: item => pager(item, -1, { 'data-xh-glyph': '' }),
    getNextTriggerProps: item => pager(item, 1, { 'data-xh-glyph': '' }),
    getPreviewIndexProps: item => normalize.element({
      ...parts['preview-index'].attrs,
      // 位置是给眼睛看的；换来源后预览的可及名跟着换，读屏由此知道换到了哪一个
      'aria-hidden': true,
      'hidden': positionOf(item) === null || undefined,
    }),
    getPreviewPosition: positionOf,
    getListProps: () => normalize.element({
      ...parts.list.attrs,
      'role': 'list',
      'aria-label': labels.sources,
      'data-disabled': dataAttr(disabled),
      // 列表只作编程聚焦的兜底；真正的唯一 Tab 位始终在 source-link 上。
      'tabindex': -1,
      // 键盘：导航键移动焦点，Enter / Space 激活
      'onKeyDown': (event: KeyboardEvent) => {
        // 整组禁用：键盘不响应
        if (disabled)
          return
        const list = event.currentTarget as HTMLElement
        const intent = navIntentFromKey(event.key, { axis: 'vertical', dir: prop('dir') ?? 'ltr' })
        // 方向键等导航键：移动焦点到相邻来源
        if (intent) {
          event.preventDefault()
          focusBy(list, intent)
          return
        }
        // Enter / Space（长按重复的不算）：激活焦点所在的那一行
        if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
          const item = (event.target as HTMLElement).closest<HTMLElement>(parts['source-link'].selector)
          const sourceId = itemValue(item)
          // 焦点不在某个可用的来源行上：忽略
          if (sourceId == null || !item || isItemDisabled(item))
            return
          event.preventDefault()
          activateSource({ sourceId })
        }
      },
      // 焦点落到列表容器本身时转交给具体一行：优先上次的锚点，没有就取第一个可用项
      'onFocus': (event: FocusEvent) => {
        const list = event.currentTarget as HTMLElement
        // 焦点落在内部某一行，或是从列表里面移过来的：不转交
        if (event.target !== list || contains(list, event.relatedTarget as Node | null))
          return
        const items = listItems(list)
        focusItem(items.find(item => itemValue(item) === anchor && !isItemDisabled(item)) ?? navigateItems(items, null, 'first', { loop }))
      },
      // 焦点移出整个列表时通知机器清掉焦点记录
      'onFocusOut': (event: FocusEvent) => {
        const list = event.currentTarget as HTMLElement
        // 焦点只是在列表内部移动：不清
        if (!contains(list, event.relatedTarget as Node | null))
          send({ type: 'LIST.BLUR' })
      },
    }),
    getSourceProps: item => normalize.element({
      ...parts.source.attrs,
      'role': 'listitem',
      'data-state': isActive(item.sourceId) ? 'active' : 'inactive',
      'data-disabled': dataAttr(disabled || !!item.disabled),
    }),
    // 来源行的按钮：只有锚点那一行是 Tab 停靠点，其余用方向键到达
    getSourceLinkProps: (item) => {
      const current = source(item.sourceId)
      const off = disabled || !!item.disabled || !current
      const expanded = isVisible(item.sourceId)
      return normalize.button({
        ...parts['source-link'].attrs,
        [ITEM_VALUE_ATTR]: item.sourceId,
        'id': sourceLinkId(item.sourceId),
        'type': 'button',
        'disabled': (nativeDisabled || !!item.disabled || !current) || undefined,
        // 名字取这一行的内容：序号、标题与出处都看得见，显式名字装不下出处（WCAG 2.5.3）
        'aria-expanded': expanded ? 'true' : 'false',
        'aria-controls': previewId(item.sourceId),
        'aria-current': isActive(item.sourceId) ? 'true' : undefined,
        'data-current': dataAttr(isActive(item.sourceId)),
        'tabindex': anchor === item.sourceId ? 0 : -1,
        'data-state': isActive(item.sourceId) ? 'active' : 'inactive',
        'data-disabled': dataAttr(off),
        'data-xh-action-control': '',
        'data-xh-action-profile': 'row',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-size': prop('size') ?? 'md',
        'data-xh-action-display': 'always',
        'onClick': () => activateSource(item),
        // 聚焦时记下焦点所在的来源，供键盘导航与下次进入列表定位
        'onFocus': (event: FocusEvent) => {
          // 只认按钮自己得焦，里面的子节点得焦不算
          if (event.target === event.currentTarget)
            send({ type: 'SOURCE.FOCUS', sourceId: item.sourceId })
        },
      })
    },
    getSourceIndexProps: _item => normalize.element({
      ...parts['source-index'].attrs,
      'aria-hidden': true,
    }),
    getSourceTitleProps: _item => normalize.element({
      ...parts['source-title'].attrs,
    }),
    getSourceMetaProps: _item => normalize.element({
      ...parts['source-meta'].attrs,
    }),
  }
}

export { citationSourceMetaText, citationSourceTitle }
