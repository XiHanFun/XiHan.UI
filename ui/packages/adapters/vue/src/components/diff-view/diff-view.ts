/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CodeToken, Size } from '@xihan-ui/core'
import type { DiffChange, DiffModel, DiffSide, DiffViewApi, DiffViewCommentRequestDetails, DiffViewLineRef, DiffViewMode, DiffViewSchema, DiffViewTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { diffViewSides } from '@xihan-ui/headless'
import { defineComponent, h, onBeforeUnmount, onMounted } from 'vue'
import { withXhConfig } from '../../config/config'
import { provideDiffView, useDiffViewContext } from './context'
import { useDiffView } from './use-diff-view'

type Props = DiffViewSchema['props']

/** 默认插槽的载荷：可见行序、增删统计与展开集合。 */
export type DiffViewRootSlotProps = Pick<
  DiffViewApi,
  'view' | 'rows' | 'expandedValue' | 'stats' | 'truncated' | 'truncatedLines' | 'isEmpty' | 'toggleGap' | 'setExpandedValue'
>

export const XhDiffViewRoot = defineComponent({
  name: 'XhDiffViewRoot',
  props: {
    model: { type: Object as PropType<DiffModel> },
    view: { type: String as PropType<DiffViewMode> },
    contextLines: { type: Number },
    expandedValue: { type: Array as PropType<readonly string[]> },
    defaultExpandedValue: { type: Array as PropType<readonly string[]> },
    wrap: { type: Boolean, default: undefined },
    commentable: { type: Boolean, default: undefined },
    commentLines: { type: Array as PropType<readonly DiffViewLineRef[]> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<DiffViewTranslations>> },
  },
  // comment-request 携带 { side, line, change, text }
  emits: {
    'expanded-value-change': (_details: PayloadOf<Props, 'onExpandedValueChange'>) => true,
    'update:expandedValue': (_value: string[]) => true,
    'comment-request': (_details: PayloadOf<Props, 'onCommentRequest'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: DiffViewRootSlotProps) => VNode[]
  }>,
  // 建机器并把展开 / 评论请求转成事件，注入上下文后渲染根节点，状态经默认插槽交出
  setup(props, { slots, emit }) {
    const ctx = useDiffView(withXhConfig('diff-view', props) as Props, (details) => {
      emit('expanded-value-change', details)
      emit('update:expandedValue', details.value)
    }, details => emit('comment-request', details))
    provideDiffView(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      view: ctx.api.value.view,
      rows: ctx.api.value.rows,
      expandedValue: ctx.api.value.expandedValue,
      stats: ctx.api.value.stats,
      truncated: ctx.api.value.truncated,
      truncatedLines: ctx.api.value.truncatedLines,
      isEmpty: ctx.api.value.isEmpty,
      toggleGap: ctx.api.value.toggleGap,
      setExpandedValue: ctx.api.value.setExpandedValue,
    }))
  },
})

export const XhDiffViewHeader = defineComponent({
  name: 'XhDiffViewHeader',
  // 渲染头部节点；是否在场由挂载 / 卸载时的计数告诉机器
  setup(_, { slots }) {
    const ctx = useDiffViewContext()
    // 渲出来了才登记：表格的 aria-labelledby 只在这个节点真在场时才指过来
    onMounted(() => {
      ctx.headerCount.value++
    })
    onBeforeUnmount(() => {
      ctx.headerCount.value--
    })
    return () => h('div', ctx.api.value.getHeaderProps(), slots.default?.())
  },
})

/**
 * 头部右侧的增删统计位，增删各放一个。
 *
 * 数字取自模型，默认渲染为 `+N` / `−N`；提供插槽时由插槽自行排版。
 */
export const XhDiffViewSummary = defineComponent({
  name: 'XhDiffViewSummary',
  props: {
    change: { type: String as PropType<Extract<DiffChange, 'added' | 'removed'>>, required: true },
  },
  slots: Object as SlotsType<{
    default?: (props: { count: number }) => VNode[]
  }>,
  // 渲染增删统计位：数字取自模型统计，没有插槽时写 +N / −N
  setup(props, { slots }) {
    const ctx = useDiffViewContext()
    return () => {
      const api = ctx.api.value
      const count = props.change === 'added' ? api.stats.added : api.stats.removed
      return h(
        'span',
        api.getSummaryProps({ change: props.change }),
        slots.default?.({ count }) ?? `${props.change === 'added' ? '+' : '−'}${count}`,
      )
    }
  },
})

export const XhDiffViewViewport = defineComponent({
  name: 'XhDiffViewViewport',
  // 渲染视口容器，包着表体并承担滚动
  setup(_, { slots }) {
    const ctx = useDiffViewContext()
    // 唯一的 Tab 停靠点，横纵滚动交给浏览器
    return () => h('div', ctx.api.value.getViewportProps(), slots.default?.())
  },
})

export const XhDiffViewBody = defineComponent({
  name: 'XhDiffViewBody',
  // comment 插槽：挂着评论的那一行在代码下方铺出评论容器，内容由这里写；载荷是这一行的侧、行号、变更类型与文本
  slots: Object as SlotsType<{
    default?: () => VNode[]
    comment?: (props: DiffViewCommentRequestDetails) => VNode[]
  }>,
  // 渲染表体：按模型的行序铺折叠格与代码行，默认插槽的内容排在最后
  setup(_, { slots }) {
    const ctx = useDiffViewContext()
    // 行是模型算出来的派生结构，作者写不出 N 行，由组件铺
    return () => {
      const api = ctx.api.value
      const sides = diffViewSides(api.view)
      return h('div', api.getBodyProps(), [
        ...api.rows.map((row) => {
          // 折叠格：渲染成一行占位，里面一颗展开钮，点开露出被折起的上下文行
          if (row.kind === 'gap') {
            const gapId = row.gapId!
            return h('div', { ...api.getGapProps({ gapId }), key: `gap:${gapId}` }, [
              h('div', api.getGapCellProps(), [
                h(
                  'button',
                  api.getGapTriggerProps({ gapId }),
                  `⋯ ${row.hiddenCount}`,
                ),
              ]),
            ])
          }
          const { rowIndex } = row
          return h('div', { ...api.getRowProps({ rowIndex }), key: `row:${rowIndex}` }, sides.flatMap((side) => {
            const cell = { rowIndex, side }
            const ref = api.commentRefAt(cell)
            return [
              h('span', { ...api.getLineNumberProps(cell), key: `n:${side}` }),
              h('span', { ...api.getLineContentProps(cell), key: `c:${side}` }, [
                // 变更类型的读屏文字住在内容格里面：变更不能只靠颜色传达
                h(
                  'span',
                  api.getChangeLabelProps({ change: row.line!.change }),
                  api.changeLabel(row.line!.change),
                ),
                // 评论钮放在正文最前面，由皮肤定位到正文让出的那一列里；空侧不建
                api.commentable && ref !== undefined ? h('button', api.getCommentTriggerProps(cell)) : null,
                ...renderCell(api, rowIndex, side),
                // 挂着评论的行在代码下方铺出评论容器，与代码同住一个 cell，行序不受影响
                api.hasComment(cell)
                  ? h('div', api.getCommentThreadProps(cell), slots.comment?.({ ...ref!, change: row.line!.change, text: row.line!.text }))
                  : null,
              ]),
            ]
          }))
        }),
        slots.default?.() ?? [],
      ])
    }
  },
})

/** 着色记号逐个铺为 span。 */
function renderTokens(api: DiffViewApi, tokens: readonly CodeToken[]): VNode[] {
  return tokens.map((token, i) => h(
    'span',
    { ...api.getTokenProps(token), key: i },
    token.text,
  ))
}

/** 一格的正文：计算了词级差异时先按片段包一层，否则整行按记号铺设；都没有时为一个文本节点。 */
function renderCell(api: DiffViewApi, rowIndex: number, side: DiffSide): VNode[] {
  const segments = api.cellSegments({ rowIndex, side })
  // 算了词级差异：按片段分别包一层，变更的片段由 data-change 着色
  if (segments.length > 0) {
    return segments.map((segment, i) => h(
      'span',
      { ...api.getInlineChangeProps({ rowIndex, changed: segment.changed }), key: `s:${i}` },
      segment.tokens.length === 0 ? segment.text : renderTokens(api, segment.tokens),
    ))
  }
  const tokens = api.cellTokens({ rowIndex, side })
  // 没有着色记号：整行写成一段文本；这一侧是空侧（并排视图里没有内容的那边）则什么也不渲
  if (tokens.length === 0) {
    const text = api.cellText({ rowIndex, side })
    return text === undefined ? [] : [h('span', text)]
  }
  return renderTokens(api, tokens)
}

export const XhDiffViewEmpty = defineComponent({
  name: 'XhDiffViewEmpty',
  // 渲染无变更时的占位，显隐由 connect 的 hidden 决定
  setup(_, { slots }) {
    const ctx = useDiffViewContext()
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.())
  },
})

/**
 * 截断提示条：这份差异被上限截去了多少行。
 *
 * 文字默认由组件自行填入：留给作者填写时，作者不填就又变回一份看似完整的残缺差异，
 * 而这正是该提示要防止的情况。提供插槽时由插槽自行排版，行数一并交出。
 */
export const XhDiffViewTruncation = defineComponent({
  name: 'XhDiffViewTruncation',
  slots: Object as SlotsType<{
    default?: (props: { count: number }) => VNode[]
  }>,
  // 渲染截断提示条：没有截断时由 connect 带 hidden，文字缺省取语言包，也可被插槽替换
  setup(_, { slots }) {
    const ctx = useDiffViewContext()
    return () => {
      const api = ctx.api.value
      return h(
        'div',
        api.getTruncationProps(),
        slots.default?.({ count: api.truncatedLines }) ?? api.truncationText,
      )
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhDiffViewBodyProps = PropsOf<typeof XhDiffViewBody>
export type XhDiffViewEmptyProps = PropsOf<typeof XhDiffViewEmpty>
export type XhDiffViewHeaderProps = PropsOf<typeof XhDiffViewHeader>
export type XhDiffViewRootProps = PropsOf<typeof XhDiffViewRoot>
export type XhDiffViewSummaryProps = PropsOf<typeof XhDiffViewSummary>
export type XhDiffViewTruncationProps = PropsOf<typeof XhDiffViewTruncation>
export type XhDiffViewViewportProps = PropsOf<typeof XhDiffViewViewport>
