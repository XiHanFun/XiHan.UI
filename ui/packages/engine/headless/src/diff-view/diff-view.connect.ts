/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CodeToken, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { DiffChange, DiffLine, DiffModel } from './diff-view.model'
import type { DiffSide, DiffViewApi, DiffViewCellProps, DiffViewLineRef, DiffViewRow, DiffViewSchema, DiffViewSegment } from './diff-view.types'
import {
  createPressTracker,
  dataAttr,
  focusItem,
  ITEM_VALUE_ATTR,
  itemQuerySelector,
  navigateItems,
  navIntentFromKey,
  queryItems,
} from '@xihan-ui/core'
import { DIFF_VIEW_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { diffViewAnatomy } from './diff-view.anatomy'
import { diffStats } from './diff-view.model'
import { diffViewSides } from './diff-view.projection'

const parts = diffViewAnatomy.build()

const BODY_QUERY = { scope: diffViewAnatomy.name, part: 'body' }
const COMMENT_TRIGGER_QUERY = { scope: diffViewAnatomy.name, part: 'comment-trigger' }

/** 评论钮与评论容器的身份：`侧:行号`。 */
const refKey = (ref: DiffViewLineRef): string => `${ref.side}:${ref.line}`

const EMPTY_MODEL: DiffModel = { hunks: [] }
const NO_TOKENS: readonly CodeToken[] = []
const NO_SEGMENTS: readonly DiffViewSegment[] = []

/**
 * 把模型摊成可见行序：hunk 内远离变更的连续上下文折成一格。
 *
 * 行序在这里一次算好，行号与列号一律从模型算、绝不从 DOM 反推。
 */
function buildRows(model: DiffModel, contextLines: number | undefined, expanded: readonly string[]): DiffViewRow[] {
  const rows: DiffViewRow[] = []
  const fold = Number.isFinite(contextLines) && contextLines! >= 0
  const keep = fold ? Math.floor(contextLines!) : 0

  model.hunks.forEach((hunk, hunkIndex) => {
    const lines = hunk.lines
    let i = 0
    // 逐行扫描 hunk：变更行（或不折叠时的上下文行）原样成行，连续的上下文行交给下面决定折不折
    while (i < lines.length) {
      if (lines[i]!.change !== 'context' || !fold) {
        rows.push({ kind: 'line', rowIndex: rows.length + 1, line: lines[i]! })
        i++
        continue
      }
      // 一段连续的上下文：两端各留 keep 行，中间够长才折
      const start = i
      // 数出这一段连续上下文有多长
      while (i < lines.length && lines[i]!.change === 'context') i++
      const run = i - start
      const atHead = start === 0
      const atTail = i === lines.length
      // 段首与段尾只需留靠里那一侧的上下文
      const head = atHead ? 0 : keep
      const tail = atTail ? 0 : keep
      const hidden = run - head - tail
      // 能折起的行数不超过 1：折叠格比原行还占地方，不如全部原样展示
      if (hidden <= 1) {
        for (let j = start; j < i; j++)
          rows.push({ kind: 'line', rowIndex: rows.length + 1, line: lines[j]! })
        continue
      }
      const gapId = `${hunkIndex}:${start}`
      // 段首保留的上下文行
      for (let j = start; j < start + head; j++)
        rows.push({ kind: 'line', rowIndex: rows.length + 1, line: lines[j]! })
      // 这一格已被展开：被折起的行当场露出，否则只留一个折叠格占位
      if (expanded.includes(gapId)) {
        // 标出「是点开才露出来的」：皮肤据此给这几行播一次入场
        for (let j = start + head; j < i - tail; j++)
          rows.push({ kind: 'line', rowIndex: rows.length + 1, line: lines[j]!, revealed: true })
      }
      else {
        rows.push({ kind: 'gap', rowIndex: rows.length + 1, gapId, hiddenCount: hidden })
      }
      // 段尾保留的上下文行
      for (let j = i - tail; j < i; j++)
        rows.push({ kind: 'line', rowIndex: rows.length + 1, line: lines[j]! })
    }
  })
  return rows
}

/**
 * 把整行的着色记号按词级片段的边界切开，切完每一段各自带着自己那几个记号。
 *
 * 记号总长与片段总长对不上时（着色来自另一份文本）整行退回不着色：宁可不着色也不错着色。
 */
function sliceSegments(
  segments: readonly { text: string, changed: boolean }[],
  tokens: readonly CodeToken[] | undefined,
): readonly DiffViewSegment[] {
  const textLength = segments.reduce((n, segment) => n + segment.text.length, 0)
  const tokenLength = tokens?.reduce((n, token) => n + token.text.length, 0) ?? -1
  // 没有着色记号，或记号总长与文本对不上：整行退回不着色
  if (!tokens || tokenLength !== textLength)
    return segments.map(segment => ({ text: segment.text, changed: segment.changed, tokens: NO_TOKENS }))

  const out: DiffViewSegment[] = []
  let index = 0
  let taken = 0
  // 沿着记号流，按各片段的长度依次取料；一个记号跨过片段边界时被切开，各归各段
  for (const segment of segments) {
    const pieces: CodeToken[] = []
    let need = segment.text.length
    // 取够这一段的长度；taken 记着当前记号已经用掉的字数
    while (need > 0 && index < tokens.length) {
      const token = tokens[index]!
      const take = Math.min(token.text.length - taken, need)
      pieces.push({ kind: token.kind, text: token.text.slice(taken, taken + take) })
      taken += take
      need -= take
      // 当前记号用完了，换下一个
      if (taken >= token.text.length) {
        index++
        taken = 0
      }
    }
    out.push({ text: segment.text, changed: segment.changed, tokens: pieces })
  }
  return out
}

/** 这一行在这一侧有没有内容。unified 只有一列，恒有。 */
function hasSide(line: DiffLine | undefined, side: DiffSide, split: boolean): boolean {
  // 行不存在：这一侧自然没有内容
  if (!line)
    return false
  // 单栏视图只有一列，恒有内容
  if (!split)
    return true
  // 并排视图：旧侧没有新增行，新侧没有删除行
  return side === 'old' ? line.change !== 'added' : line.change !== 'removed'
}

/** 把差异视图的状态与模型投影成各部件属性和查询方法：先算出可见行序与各类派生量，再返回 api。 */
export function connectDiffView<T extends PropTypes>(
  service: Service<DiffViewSchema>,
  normalize: NormalizeProps<T>,
): DiffViewApi<T> {
  const { context, prop, send, scope } = service
  const model = prop('model') ?? EMPTY_MODEL
  const view = prop('view') ?? 'unified'
  const split = view === 'split'
  const expandedValue = context.get('expandedValue')
  const translations = resolveTranslations(DIFF_VIEW_EN_US, prop('translations'))
  const ids = scope.ids('diff-view', 'header')
  // 按压通道：真源是机器 context 里「正被按住的那一格」（按折叠格 id 记），每格各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档
  const pressedValue = context.get('pressedValue')
  const press = (gapId: string): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === gapId,
    onChange: down => send(down ? { type: 'PRESS.START', value: gapId } : { type: 'PRESS.END', value: gapId }),
  })

  const rows = buildRows(model, prop('contextLines'), expandedValue)
  const rowAt = (rowIndex: number): DiffViewRow | undefined => rows[rowIndex - 1]
  const lineAt = (rowIndex: number): DiffLine | undefined => rowAt(rowIndex)?.line
  const stats = diffStats(model)
  const isEmpty = rows.length === 0
  const path = model.newPath ?? model.oldPath
  const byHeader = prop('labelled') === true && path !== undefined

  // 只数真正暴露的内容列：行号不进列，它对读屏隐藏
  const colCount = split ? 2 : 1
  const colIndexOf = (side: DiffSide): number => (split && side === 'new' ? 2 : 1)

  const truncatedLines = Math.max(0, Math.trunc(model.truncatedLines ?? 0))
  const truncated = model.truncated === true && truncatedLines > 0
  const expandGapLabel = translations.expandGap
  const truncationText = truncated ? translations.truncated(truncatedLines) : ''

  /** 这一格折起来多少行。展开之后这一格就不在行序里了，取不到即 0。 */
  const hiddenCountOf = (gapId: string): number =>
    rows.find(row => row.kind === 'gap' && row.gapId === gapId)?.hiddenCount ?? 0

  // 变更类型对应的读屏文字（新增 / 删除 / 未变）
  const labelOf = (change: DiffChange): string => {
    if (change === 'added')
      return translations.added
    if (change === 'removed')
      return translations.removed
    return translations.unchanged
  }

  // 这一格显示的行号：单栏取新行号（删除行只有旧号时取旧号），并排按所在侧取，空侧为 undefined
  const cellNumber = ({ rowIndex, side }: DiffViewCellProps): number | undefined => {
    const line = lineAt(rowIndex)
    // 行不存在：没有行号
    if (!line)
      return undefined
    if (!split)
      return line.newNumber ?? line.oldNumber
    return side === 'old' ? line.oldNumber : line.newNumber
  }

  const cellText = ({ rowIndex, side }: DiffViewCellProps): string | undefined => {
    const line = lineAt(rowIndex)
    return hasSide(line, side, split) ? line!.text : undefined
  }

  const cellTokens = ({ rowIndex, side }: DiffViewCellProps): readonly CodeToken[] => {
    const line = lineAt(rowIndex)
    return hasSide(line, side, split) ? line!.tokens ?? NO_TOKENS : NO_TOKENS
  }

  // 这一格的词级片段（已按着色记号切好）；空侧或没算词级差异时返回空数组
  const cellSegments = ({ rowIndex, side }: DiffViewCellProps): readonly DiffViewSegment[] => {
    const line = lineAt(rowIndex)
    if (!hasSide(line, side, split) || !line!.segments?.length)
      return NO_SEGMENTS
    return sliceSegments(line!.segments, line!.tokens)
  }

  // 行评论：单栏只有一列，删除行落旧侧、其余落新侧；并排按所在的那一侧
  const commentable = prop('commentable') === true
  // 这一格对应的评论定位（侧 + 原文行号）；空侧或取不到行号时为 undefined
  const commentRefAt = ({ rowIndex, side }: DiffViewCellProps): DiffViewLineRef | undefined => {
    const line = lineAt(rowIndex)
    // 这一侧没有内容：不可评论
    if (!hasSide(line, side, split))
      return undefined
    const onOld = split ? side === 'old' : line!.change === 'removed'
    const number = onOld ? line!.oldNumber : line!.newNumber
    return number === undefined ? undefined : { side: onOld ? 'old' : 'new', line: number }
  }
  const commented = new Set((prop('commentLines') ?? []).map(refKey))
  const hasComment = (cell: DiffViewCellProps): boolean => {
    const ref = commentRefAt(cell)
    return ref !== undefined && commented.has(refKey(ref))
  }
  // Tab 停靠点：记下的那颗钮还在可见行里就留在它上面，否则落在第一颗
  const commentKeys = commentable
    ? rows.flatMap(row => (row.kind === 'line'
        ? diffViewSides(view).flatMap((side) => {
            const ref = commentRefAt({ rowIndex: row.rowIndex, side })
            return ref === undefined ? [] : [refKey(ref)]
          })
        : []))
    : []
  const commentFocus = context.get('commentFocus') ?? null
  const commentStop = commentFocus !== null && commentKeys.includes(commentFocus) ? commentFocus : commentKeys[0]
  const commentLabel = translations.commentOn

  return {
    view,
    rows,
    expandedValue,
    stats,
    truncated,
    truncatedLines,
    truncationText,
    isEmpty,
    setExpandedValue: next => send({ type: 'CONTROLLED.EXPANDED.SET', value: next }),
    toggleGap: id => send({ type: expandedValue.includes(id) ? 'GAP.COLLAPSE' : 'GAP.EXPAND', id }),
    commentable,
    commentRefAt,
    hasComment,

    // 不发 aria-busy：族级规则
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-view': view,
      'data-size': prop('size'),
      'data-wrap': dataAttr(prop('wrap') === true),
      'data-truncated': dataAttr(truncated),
      'data-commentable': dataAttr(commentable),
    }),

    getHeaderProps: () => normalize.element({
      ...parts.header.attrs,
      id: ids.header,
    }),

    // 增删各一个：数字由适配器从 stats 取，皮肤按 data-change 上色
    getSummaryProps: ({ change }) => normalize.element({
      ...parts.summary.attrs,
      'data-change': change,
    }),

    // 唯一的 Tab 停靠点，横纵滚动交给浏览器
    getViewportProps: () => normalize.element({
      ...parts.viewport.attrs,
      tabindex: 0,
    }),

    // 行数是折叠之后的可见行数（含折起来的那些格），与每行的 aria-rowindex 同一口径。
    // 名字：渲了头部且有路径就指向头部；没渲头部就直接用路径，别指向一个不存在的 id
    getBodyProps: () => normalize.element({
      'role': 'table',
      ...parts.body.attrs,
      'aria-labelledby': byHeader ? ids.header : undefined,
      'aria-label': byHeader ? undefined : (path ?? translations.diff),
      'aria-rowcount': rows.length,
      'aria-colcount': colCount,
    }),

    getRowProps: ({ rowIndex }) => normalize.element({
      'role': 'row',
      ...parts.row.attrs,
      'aria-rowindex': rowIndex,
      'data-change': lineAt(rowIndex)?.change,
      'data-revealed': dataAttr(rowAt(rowIndex)?.revealed === true),
    }),

    // 不给 role、不给列号：行号不是内容列。皮肤用 attr() 画，复制差异不带行号
    getLineNumberProps: ({ rowIndex, side }) => normalize.element({
      ...parts['line-number'].attrs,
      'aria-hidden': true,
      'data-side': side,
      'data-line-number': cellNumber({ rowIndex, side })?.toString(),
      'data-change': lineAt(rowIndex)?.change,
    }),

    // split 下空侧照发 cell，否则列号会串位
    getLineContentProps: ({ rowIndex, side }) => normalize.element({
      'role': 'cell',
      ...parts['line-content'].attrs,
      'aria-colindex': colIndexOf(side),
      'data-side': side,
      'data-empty': dataAttr(!hasSide(lineAt(rowIndex), side, split)),
      'data-change': lineAt(rowIndex)?.change,
    }),

    // 住在内容格里面并视觉隐藏：变更类型不能只靠颜色传达
    getChangeLabelProps: ({ change }) => normalize.element({
      ...parts['change-label'].attrs,
      'data-xh-visually-hidden': '',
      'data-change': change,
    }),

    // 只有变更处的那几段发 data-change，未变的段落是纯包裹、不着色
    getInlineChangeProps: ({ rowIndex, changed }) => normalize.element({
      ...parts['inline-change'].attrs,
      'data-change': changed ? lineAt(rowIndex)?.change : undefined,
    }),

    getTokenProps: token => normalize.element({
      ...parts.token.attrs,
      'data-kind': token.kind,
    }),

    getGapProps: ({ gapId }) => normalize.element({
      'role': 'row',
      ...parts.gap.attrs,
      'data-expanded': dataAttr(expandedValue.includes(gapId)),
      'data-value': gapId,
    }),

    // 跨列由皮肤的网格声明处理；这里只发一个合法的列号
    getGapCellProps: () => normalize.element({
      'role': 'cell',
      ...parts['gap-cell'].attrs,
      'aria-colindex': 1,
    }),

    // 折叠格整行都是展开按钮，是铺满一行的 disclosure trigger：接 Action Control 的 disclosure-trigger 档，
    // ghost 形态，按下只换面不缩放；淡底承载的 hover 200 → pressed 300 由 gap 行经 host 槽下发；档位随 size 走
    getGapTriggerProps: ({ gapId }) => {
      const handlers = press(gapId)
      return normalize.button({
        ...parts['gap-trigger'].attrs,
        'type': 'button',
        'data-xh-action-control': '',
        'data-xh-action-profile': 'disclosure-trigger',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'aria-expanded': expandedValue.includes(gapId) ? 'true' : 'false',
        // 按钮上写的是「⋯ 12」，读出来就是"⋯ 12"，什么都没说明；名字必须自带动作与量词
        'aria-label': expandGapLabel(hiddenCountOf(gapId)),
        'data-value': gapId,
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedValue === gapId),
        'onClick': () => send({ type: expandedValue.includes(gapId) ? 'GAP.COLLAPSE' : 'GAP.EXPAND', id: gapId }),
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    // 评论钮：接 Action Control icon 档、ghost 形态；一组只占一个 Tab 位，上下方向键在组内走，
    // Home / End 到首末。指针设备上平时透明，悬停到这一行或焦点进了视口才显出来（皮肤管）
    getCommentTriggerProps: (cell) => {
      const ref = commentRefAt(cell)
      const key = ref === undefined ? undefined : refKey(ref)
      return normalize.button({
        ...parts['comment-trigger'].attrs,
        'type': 'button',
        [ITEM_VALUE_ATTR]: key,
        'data-side': ref?.side,
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'aria-label': ref === undefined ? undefined : commentLabel(ref.line, ref.side),
        'tabindex': key !== undefined && key === commentStop ? 0 : -1,
        // 空侧没有行可评论；适配器按 commentRefAt 本就不建，这里再兜一层
        'hidden': !commentable || ref === undefined || undefined,
        // 点评论钮：记下这颗钮作为停靠点，并把这一行的侧、行号、变更类型与文本交给 onCommentRequest
        'onClick': () => {
          const line = lineAt(cell.rowIndex)
          // 这一格没有可评论的行（空侧，或行已不在）：不上报
          if (ref === undefined || key === undefined || line === undefined)
            return
          send({ type: 'COMMENT.FOCUS', key })
          prop('onCommentRequest')?.({ side: ref.side, line: ref.line, change: line.change, text: line.text })
        },
        // 上下方向键与 Home / End 在评论钮之间移动停靠点并聚焦，不循环
        'onKeyDown': (event: KeyboardEvent) => {
          const intent = navIntentFromKey(event, { axis: 'vertical' })
          // 不是导航键，或这一格没有定位：放行给浏览器
          if (intent === null || key === undefined)
            return
          // 吞掉方向键：焦点在钮上时它们是组内导航，不该再滚动视口
          event.preventDefault()
          const body = (event.currentTarget as HTMLElement).closest<HTMLElement>(itemQuerySelector(BODY_QUERY))
          const target = navigateItems(queryItems(body, COMMENT_TRIGGER_QUERY), key, intent, { loop: false })
          // 已在头 / 尾，没有下一颗：不动
          if (target === null)
            return
          const next = target.getAttribute(ITEM_VALUE_ATTR)
          // 目标钮带着定位值才更新停靠点；焦点照常移过去
          if (next !== null)
            send({ type: 'COMMENT.FOCUS', key: next })
          focusItem(target)
        },
      })
    },

    // 挂在这一格里的评论：住在代码下方、同一个 cell 里，行序与列号都不受影响
    getCommentThreadProps: (cell) => {
      const ref = commentRefAt(cell)
      return normalize.element({
        ...parts['comment-thread'].attrs,
        [ITEM_VALUE_ATTR]: ref === undefined ? undefined : refKey(ref),
        'data-side': ref?.side,
        'hidden': !hasComment(cell) || undefined,
      })
    },

    // 无变更时的占位。播报交给宿主，这里不开活区
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      hidden: !isEmpty || undefined,
    }),

    /**
     * 被砍掉多少行的提示条。没截断时带 hidden，与 empty 同一套取舍。
     *
     * 差异从尾部断开之后看着仍像一份完整差异，没有这一条，
     * 评审的人会以为自己看完了，而少掉的恰恰是没被审到的那几行。
     */
    getTruncationProps: () => normalize.element({
      ...parts.truncation.attrs,
      hidden: !truncated || undefined,
    }),

    changeLabel: labelOf,
    cellText,
    cellNumber,
    cellTokens,
    cellSegments,
  }
}

/** 无变更时的兜底文案。 */
export function diffViewEmptyText(translations?: Partial<DiffViewSchema['props']['translations']>): string {
  return translations?.noChanges ?? DIFF_VIEW_EN_US.noChanges
}
