/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Size } from '@xihan-ui/core'
import type { HighlightSegment, JsonViewerApi, JsonViewerNode, JsonViewerSchema, JsonViewerTool, JsonViewerTranslations, JsonViewerView } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { groupJsonViewerNodesByParent } from '@xihan-ui/headless'
import { defineComponent, Fragment, h, mergeProps } from 'vue'
import { withXhConfig } from '../../config/config'
import { useJsonViewer } from './use-json-viewer'

type JsonViewerProps = JsonViewerSchema['props']

/**
 * 工具条插槽的载荷：搜索命中与在命中之间逐个走的两个动作。
 * 搜索框、上一条 / 下一条与计数由作者摆在这里，搜索词经 search 交给根。
 */
export type JsonViewerToolbarSlotProps = Pick<JsonViewerApi, 'searchMatches' | 'activeMatch' | 'nextMatch' | 'prevMatch'>

/** 按片段铺文字：命中搜索词的那一段包进 mark 部件，其余原样是文本。 */
function renderSegments(api: JsonViewerApi, segments: readonly HighlightSegment[]): Array<VNode | string> {
  return segments.map(segment => (segment.matched
    ? h('mark', api.getMarkProps(), segment.text)
    : segment.text))
}

/** 原文按段铺：有类别的段包进 token 部件着色，空白与解析不了的原文是纯文本。 */
function renderTextSegments(api: JsonViewerApi): Array<VNode | string> {
  return api.textSegments.map(segment => (segment.kind
    ? h('span', api.getTokenProps({ kind: segment.kind }), segment.text)
    : segment.text))
}

/**
 * 内建工具条：根的第一个孩子。钮里不写内容，字形由皮肤按部件画；
 * 播报区跟着复制钮常驻，成功那一刻才有文字，读屏才念得出回执。
 */
function renderToolbar(api: JsonViewerApi): VNode | null {
  // 没有启用任何工具：不渲染工具条
  if (!api.tools.length)
    return null
  const buttons: VNode[] = []
  // 按固定次序铺启用的工具：展开、换行、复制（带播报区）、视图切换
  if (api.tools.includes('expand'))
    buttons.push(h('button', api.getExpandTriggerProps()))
  if (api.tools.includes('wrap'))
    buttons.push(h('button', api.getWrapTriggerProps()))
  if (api.tools.includes('copy')) {
    buttons.push(h('button', api.getCopyTriggerProps()))
    buttons.push(h('span', api.getStatusProps(), api.announcement))
  }
  if (api.tools.includes('view'))
    buttons.push(h('button', api.getViewTriggerProps()))
  return h('div', api.getToolbarProps(), buttons)
}

/** 渲染某个父节点下的一层子行。 */
function renderRows(
  api: JsonViewerApi,
  children: Map<string | null, JsonViewerNode[]>,
  parent: string | null,
): VNode[] {
  return (children.get(parent) ?? []).map(node => renderRow(api, children, node))
}

/**
 * 一行：标量是 item（键名 + 值），对象与数组是 branch（控制行 + 子层）。
 * 没有键名的行（根行、截断占位）不渲染键名部件，避免多出一个空盒子。
 */
function renderRow(
  api: JsonViewerApi,
  children: Map<string | null, JsonViewerNode[]>,
  node: JsonViewerNode,
): VNode {
  const ref = { value: node.value }

  // 标量行：键名（有的话）加值，没有子层
  if (!node.branch) {
    const parts: VNode[] = []
    // 有键名才渲染键名部件
    if (node.key != null)
      parts.push(h('span', api.getItemKeyProps(ref), renderSegments(api, api.keySegments(node))))
    parts.push(h('span', api.getItemValueProps(ref), renderSegments(api, api.valueSegments(node))))
    return h('div', { ...api.getItemProps(ref), key: node.value }, parts)
  }

  const control: VNode[] = [
    h('span', api.getBranchTriggerProps(ref), [
      h('span', api.getBranchIndicatorProps(ref)),
    ]),
  ]
  // 有键名才渲染分支的键名文字
  if (node.key != null)
    control.push(h('span', api.getBranchTextProps(ref), renderSegments(api, api.keySegments(node))))
  control.push(h('span', api.getPreviewProps(ref), api.previewText(node)))
  // 分支的可及名字：视觉隐藏，读屏从这一行的内容里取到它
  control.push(h('span', api.getBranchSummaryProps(ref), api.branchSummary(node)))

  const parts: VNode[] = [h('div', api.getBranchControlProps(ref), control)]
  // 收起的子层不渲染：一份大 JSON 全铺出来会把页面压住，展开集合本来也是逐层放开的
  if (api.isExpanded(node.value)) {
    parts.push(h(
      'div',
      api.getBranchContentProps(ref),
      renderRows(api, children, node.value),
    ))
  }
  return h('div', { ...api.getBranchProps(ref), key: node.value }, parts)
}

export const XhJsonViewerRoot = defineComponent({
  name: 'XhJsonViewerRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    // 任意形状都收，类型检查交给使用方
    value: { type: null as unknown as PropType<unknown>, default: undefined as unknown },
    view: { type: String as PropType<JsonViewerView> },
    /** 非受控的初始形态，默认 tree。 */
    defaultView: { type: String as PropType<JsonViewerView> },
    /** 值的原文：提供时原文档与复制钮取它，只重排缩进、字面量一字不改。 */
    source: { type: String },
    /** 原文档是否自动换行；提供即受控。 */
    wrap: { type: Boolean, default: undefined },
    /** 非受控的初始换行，默认 false。 */
    defaultWrap: { type: Boolean, default: undefined },
    /** 内建工具条：不提供即没有；true 铺出全部工具；数组只铺列出的几项（expand / wrap / copy / view）。 */
    tools: { type: [Boolean, Array] as PropType<boolean | JsonViewerTool[]>, default: undefined },
    /** 外框形态：outline 带描边与底色（默认），subtle 淡底无描边，ghost 去掉描边与底色只保留内容。 */
    variant: { type: String as PropType<ControlVariant> },
    expandedValue: { type: Array as PropType<string[]> },
    defaultExpandedValue: { type: Array as PropType<string[]> },
    defaultExpandedDepth: { type: Number },
    maxStringLength: { type: Number },
    maxItems: { type: Number },
    sortKeys: { type: Boolean, default: undefined },
    loop: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    size: { type: String as PropType<Size> },
    /** 搜索词：键名与值里含有它的行即命中，命中行的祖先自动展开，命中片段铺成 mark。 */
    search: { type: String },
    translations: { type: Object as PropType<Partial<JsonViewerTranslations>> },
  },
  // 空态那一格的内容：不写即铺 translations 里的兜底文案
  slots: Object as SlotsType<{
    empty?: () => VNode[]
    /** 树之前的一条：放搜索框与上一条 / 下一条，渲染为根的前一个兄弟。 */
    toolbar?: (props: JsonViewerToolbarSlotProps) => VNode[]
  }>,
  // 写了工具条时根是片段，接不住自动透传：作者写在 XhJsonViewerRoot 上的 class / aria-* 自己合到根上
  inheritAttrs: false,
  // *-change 携带 details 对象，update:* 携带裸值（v-model）
  emits: {
    'expanded-value-change': (_details: PayloadOf<JsonViewerProps, 'onExpandedValueChange'>) => true,
    'update:expandedValue': (_value: PayloadOf<JsonViewerProps, 'onExpandedValueChange'>['value']) => true,
    'view-change': (_details: PayloadOf<JsonViewerProps, 'onViewChange'>) => true,
    'update:view': (_view: PayloadOf<JsonViewerProps, 'onViewChange'>['view']) => true,
    'wrap-change': (_details: PayloadOf<JsonViewerProps, 'onWrapChange'>) => true,
    'update:wrap': (_wrap: PayloadOf<JsonViewerProps, 'onWrapChange'>['wrap']) => true,
    'copy-error': (_details: PayloadOf<JsonViewerProps, 'onCopyError'>) => true,
  },
  // 把各类变更转成 Vue 事件（带 update:xxx 双向绑定），起机器并提供上下文，最后按 view 渲染
  setup(props, { emit, slots, attrs }) {
    const notify: JsonViewerProps['onExpandedValueChange'] = (details) => {
      emit('expanded-value-change', details)
      emit('update:expandedValue', details.value)
    }
    const ctx = useJsonViewer(withXhConfig('json-viewer', props) as JsonViewerProps, notify, {
      onViewChange: (details) => {
        emit('view-change', details)
        emit('update:view', details.view)
      },
      onWrapChange: (details) => {
        emit('wrap-change', details)
        emit('update:wrap', details.wrap)
      },
      onCopyError: details => emit('copy-error', details),
    })
    // 两档容器是页内结构容器（与 Tree 同类）：滚动条走 reset 层的原生细条，不接自绘条
    // 行是按数据摊出来的，作者写不出也不必写：整棵树由组件自己铺
    // 空态与滚动层同级：一行也摊不出来时由它说话，有行可摊时 connect 给它打 hidden
    const renderEmpty = (api: JsonViewerApi): VNode => h(
      'div',
      api.getEmptyProps(),
      slots.empty?.() ?? api.emptyText,
    )
    // 渲染根：原文档视图铺整块文本，树视图按父子关系铺行；工具条与空态在两种视图里同序摆放
    const renderRoot = (api: JsonViewerApi): VNode => {
      const rootProps = mergeProps(api.getRootProps(), attrs)
      // 原文档不铺行：整块文本交给 pre，框选与复制才拿得到与后端一字不差的那份
      if (api.view === 'text') {
        return h('div', rootProps, [
          renderToolbar(api),
          h('pre', api.getTextProps(), renderTextSegments(api)),
          renderEmpty(api),
        ])
      }

      const children = groupJsonViewerNodesByParent(api.visibleNodes)
      return h('div', rootProps, [
        renderToolbar(api),
        h('div', api.getTreeProps(), renderRows(api, children, null)),
        renderEmpty(api),
      ])
    }
    return () => {
      const api = ctx.api.value
      const toolbar = slots.toolbar?.({
        searchMatches: api.searchMatches,
        activeMatch: api.activeMatch,
        nextMatch: api.nextMatch,
        prevMatch: api.prevMatch,
      })
      const root = renderRoot(api)
      return toolbar ? h(Fragment, [...toolbar, root]) : root
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhJsonViewerRootProps = PropsOf<typeof XhJsonViewerRoot>
