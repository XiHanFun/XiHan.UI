/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { HighlighterPort, Size } from '@xihan-ui/core'
import type { CodeLine, CodeViewApi, CodeViewProps, CodeViewTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { createCodeViewHighlighterResource } from '@xihan-ui/headless'
import { defineComponent, h, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { withXhConfig } from '../../config/config'
import { provideCodeView, useCodeViewContext } from './context'
import { useCodeView } from './use-code-view'

const defaultHighlighter = createCodeViewHighlighterResource(() => import('@xihan-ui/code-highlight'))

/** 默认插槽的载荷：语言、行数与折叠状态，以及切换折叠的句柄。 */
export type CodeViewRootSlotProps = Pick<CodeViewApi, 'lang' | 'lineCount' | 'lines' | 'foldable' | 'clamped' | 'setClamped'>

/** 逐行插槽的载荷。 */
export interface CodeViewLineSlotProps {
  line: CodeLine
  /** 0 基行下标。 */
  index: number
  /** 该行显示的行号，等于 startLine + index。 */
  number: number
}

export const XhCodeViewRoot = defineComponent({
  name: 'XhCodeViewRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    code: { type: String, default: '' },
    lang: { type: String },
    fileName: { type: String },
    // 三态，undefined 与 false 同样不落 data-complete
    complete: { type: Boolean, default: undefined },
    wrap: Boolean,
    lineNumbers: Boolean,
    startLine: { type: Number },
    highlightLines: { type: [String, Array] as PropType<string | readonly number[]> },
    clamp: { type: Number },
    // 纯受控：没有 defaultClamped，要非受控就套 collapsible
    clamped: { type: Boolean, default: undefined },
    blockFolding: Boolean,
    /** 折叠着的语法块，写块头的行号；受控，配 v-model:folded。 */
    folded: { type: Array as PropType<readonly number[]> },
    defaultFolded: { type: Array as PropType<readonly number[]> },
    /** 替换着色实现（典型是接入 Shiki）；显式传 null 则关闭着色。 */
    highlighter: { type: Object as PropType<HighlighterPort | null> },
    highlightWhileStreaming: { type: Boolean, default: undefined },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<CodeViewTranslations>> },
  },
  emits: {
    'clamped-change': (_details: PayloadOf<CodeViewProps, 'onClampedChange'>) => true,
    'update:clamped': (_clamped: boolean) => true,
    // folded-change 携带 { folded }，块头行号升序
    'folded-change': (_details: PayloadOf<CodeViewProps, 'onFoldedChange'>) => true,
    'update:folded': (_folded: number[]) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: CodeViewRootSlotProps) => VNode[]
  }>,
  // setup：并入全局配置缺省，订阅默认着色包的到达，用 getter 把 props 透传给机器，
  // 建机器并向后代提供上下文，最后返回渲染根容器的函数
  setup(props, { slots, emit }) {
    const configured = withXhConfig('code-view', props)
    // 默认着色包到达时递增修订号，让下面的 highlighter getter 重算
    const highlighterRevision = shallowRef(0)
    const unsubscribe = defaultHighlighter.subscribe(() => highlighterRevision.value++)
    onBeforeUnmount(unsubscribe)
    // getter 透传保住响应性：props 变了带动 connect 重算
    const forward: CodeViewProps = {
      get code() {
        return props.code
      },
      get lang() {
        return props.lang
      },
      get fileName() {
        return props.fileName
      },
      get complete() {
        return props.complete
      },
      get wrap() {
        return props.wrap
      },
      get lineNumbers() {
        return props.lineNumbers
      },
      get startLine() {
        return props.startLine
      },
      get highlightLines() {
        return props.highlightLines
      },
      get clamp() {
        return props.clamp
      },
      get clamped() {
        return props.clamped
      },
      get blockFolding() {
        return props.blockFolding
      },
      get folded() {
        return props.folded
      },
      get defaultFolded() {
        return props.defaultFolded
      },
      // 着色实现：null 不着色，作者给了就用作者的，没给就用默认包（到达之前为空）
      get highlighter() {
        // 显式 null：关闭着色
        if (props.highlighter === null)
          return undefined
        // 作者给了实现：以作者的为准
        if (props.highlighter !== undefined)
          return props.highlighter
        void highlighterRevision.value
        defaultHighlighter.request()
        return defaultHighlighter.read() ?? undefined
      },
      get highlightWhileStreaming() {
        return props.highlightWhileStreaming
      },
      // 尺寸取并入全局缺省之后的值
      get size() {
        return configured.size
      },
      // 翻译取并入全局缺省之后的值
      get translations() {
        return configured.translations
      },
      onClampedChange: (details) => {
        emit('clamped-change', details)
        emit('update:clamped', details.clamped)
      },
      onFoldedChange: (details) => {
        emit('folded-change', details)
        emit('update:folded', details.folded)
      },
    }
    const ctx = useCodeView(forward)
    provideCodeView(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      lang: ctx.api.value.lang,
      lineCount: ctx.api.value.lineCount,
      lines: ctx.api.value.lines,
      foldable: ctx.api.value.foldable,
      clamped: ctx.api.value.clamped,
      setClamped: ctx.api.value.setClamped,
    }))
  },
})

export const XhCodeViewHeader = defineComponent({
  name: 'XhCodeViewHeader',
  // 头部
  setup(_, { slots }) {
    const ctx = useCodeViewContext()
    return () => h('div', ctx.api.value.getHeaderProps(), slots.default?.())
  },
})

export const XhCodeViewFileName = defineComponent({
  name: 'XhCodeViewFileName',
  props: {
    /** 未提供时取 XhCodeViewRoot 上的 fileName。 */
    fileName: { type: String },
  },
  // 文件名：渲出时登记到根，pre 的可访问名才会指过来；内容缺省取 fileName 属性，再取根上的 fileName
  setup(props, { slots }) {
    const ctx = useCodeViewContext()
    // 渲出来了才登记：pre 的 aria-labelledby 只在这个节点真在场时才指过来
    onMounted(() => {
      ctx.fileNameCount.value++
    })
    onBeforeUnmount(() => {
      ctx.fileNameCount.value--
    })
    return () => h(
      'span',
      ctx.api.value.getFileNameProps(),
      slots.default?.() ?? props.fileName ?? ctx.api.value.fileName,
    )
  },
})

export const XhCodeViewLangLabel = defineComponent({
  name: 'XhCodeViewLangLabel',
  // 语言标签：内容缺省取当前语言
  setup(_, { slots }) {
    const ctx = useCodeViewContext()
    return () => h(
      'span',
      ctx.api.value.getLangLabelProps(),
      slots.default?.() ?? ctx.api.value.lang,
    )
  },
})

export const XhCodeViewPre = defineComponent({
  name: 'XhCodeViewPre',
  // 代码块外层 pre
  setup(_, { slots }) {
    const ctx = useCodeViewContext()
    // 用 pre 保留代码里的空白与换行
    return () => h('pre', ctx.api.value.getPreProps(), slots.default?.())
  },
})

export const XhCodeViewCode = defineComponent({
  name: 'XhCodeViewCode',
  slots: Object as SlotsType<{
    line?: (props: CodeViewLineSlotProps) => VNode[]
  }>,
  // 代码行：按 api.lines 逐行铺出，行号槽、折叠钮、着色记号各自按条件建
  setup(_, { slots }) {
    const ctx = useCodeViewContext()
    // 行是算出来的派生结构，作者写不出 N 个节点，由组件铺；每行的内容可用 line 插槽接管
    return () => {
      const api = ctx.api.value
      return h('code', api.getCodeProps(), api.lines.map((line, index) => h(
        'span',
        { ...api.getLineProps({ index }), key: index },
        [
          // 行号槽不开就不建节点，两个适配器同一条判据
          api.lineNumbers ? h('span', api.getLineNumberProps({ index })) : null,
          h(
            'span',
            api.getLineContentProps({ index }),
            [
              // 块头的折叠钮放在正文最前面，由皮肤定位到正文让出的那一列里；不是块头的行不建
              api.isFoldStart(index) ? h('button', api.getLineFoldTriggerProps({ index })) : null,
              slots.line?.({ line, index, number: api.lineNumberAt(index) })
              // 没有着色结果就一个文本节点，别平白多包一层 span
              ?? (line.tokens.length === 0
                ? line.text
                : line.tokens.map((token, i) => h(
                    'span',
                    { ...api.getTokenProps(token), key: i },
                    token.text,
                  ))),
            ],
          ),
        ],
      )))
    }
  },
})

export const XhCodeViewFoldTrigger = defineComponent({
  name: 'XhCodeViewFoldTrigger',
  // 整块折叠 / 展开按钮
  setup(_, { slots }) {
    const ctx = useCodeViewContext()
    return () => h('button', ctx.api.value.getFoldTriggerProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhCodeViewCodeProps = PropsOf<typeof XhCodeViewCode>
export type XhCodeViewFileNameProps = PropsOf<typeof XhCodeViewFileName>
export type XhCodeViewFoldTriggerProps = PropsOf<typeof XhCodeViewFoldTrigger>
export type XhCodeViewHeaderProps = PropsOf<typeof XhCodeViewHeader>
export type XhCodeViewLangLabelProps = PropsOf<typeof XhCodeViewLangLabel>
export type XhCodeViewPreProps = PropsOf<typeof XhCodeViewPre>
export type XhCodeViewRootProps = PropsOf<typeof XhCodeViewRoot>
