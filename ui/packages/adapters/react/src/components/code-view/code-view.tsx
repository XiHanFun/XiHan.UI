/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { HighlighterPort, Size } from '@xihan-ui/core'
import type { CodeLine, CodeViewApi, CodeViewProps, CodeViewTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot } from '../../runtime/slot-content'
import { CodeViewProvider, useCodeViewContext } from './context'
import { useCodeView, useDefaultHighlighter } from './use-code-view'

/** 函数式 children 的载荷：语言、行数与折叠状态，以及切换折叠的句柄。 */
export type CodeViewRootSlotProps = Pick<CodeViewApi, 'lang' | 'lineCount' | 'lines' | 'foldable' | 'clamped' | 'setClamped'>

/** 逐行 children 的载荷。 */
export interface CodeViewLineSlotProps {
  line: CodeLine
  /** 0 基行下标。 */
  index: number
  /** 该行显示的行号，等于 startLine + index。 */
  number: number
}

/** 根上自有的取值；lang 是围栏语言标注、不是原生的文档语言，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'lang'>

export interface XhCodeViewRootProps extends RootElementProps {
  code?: string
  /** 围栏语言标注，空白一律回落 plaintext。 */
  lang?: string
  /** 文件名，渲染在 header 中；渲染 file-name 部件后它就是 pre 的可访问名。 */
  fileName?: string
  /** 代码是否已闭合，未闭合时按行数预撑高度且默认不着色。 */
  complete?: boolean
  /** 长行自动换行，默认关闭（长行横向滚动）。 */
  wrap?: boolean
  /** 渲染行号槽。 */
  lineNumbers?: boolean
  /** 首行的行号，默认 1。 */
  startLine?: number
  /** 要高亮的行号，写为 `'3,7-9'` 或行号数组。 */
  highlightLines?: string | readonly number[]
  /** 超过该行数才视为可折叠。 */
  clamp?: number
  /** 折叠态，纯受控：没有 defaultClamped，需要非受控时包裹 collapsible。 */
  clamped?: boolean
  /** 按缩进找出语法块，块头那一行的行首给一颗折叠钮，默认关闭。 */
  blockFolding?: boolean
  /** 折叠着的语法块，写块头的行号；受控。 */
  folded?: readonly number[]
  /** 非受控时一开始就折叠着的块。 */
  defaultFolded?: readonly number[]
  /** 语法块的折叠集合变化。 */
  onFoldedChange?: CodeViewProps['onFoldedChange']
  /** 替换着色实现（典型是接入 Shiki）；显式传 null 则关闭着色。 */
  highlighter?: HighlighterPort | null
  /** 块尚未闭合时也着色，默认关闭。 */
  highlightWhileStreaming?: boolean
  /** 尺寸：sm / md / lg。 */
  size?: Size
  translations?: Partial<CodeViewTranslations>
  /** 切换折叠态的意图；clamped 是纯受控的，是否落实由宿主决定。 */
  onClampedChange?: CodeViewProps['onClampedChange']
  children?: SlotChildren<CodeViewRootSlotProps>
}

/** 代码视图根：并入全局配置的缺省，决定着色实现，建机器并向后代提供上下文，把行数、折叠态等交给 children。 */
export function XhCodeViewRoot({
  code,
  lang,
  fileName,
  complete,
  wrap,
  lineNumbers,
  startLine,
  highlightLines,
  clamp,
  clamped,
  blockFolding,
  folded,
  defaultFolded,
  onFoldedChange,
  highlighter,
  highlightWhileStreaming,
  size,
  translations,
  onClampedChange,
  children,
  ...rest
}: XhCodeViewRootProps): ReactNode {
  // 全局配置的缺省并进来
  const configured = withXhConfig('code-view', {
    code,
    lang,
    fileName,
    complete,
    wrap,
    lineNumbers,
    startLine,
    highlightLines,
    clamp,
    clamped,
    blockFolding,
    folded,
    defaultFolded,
    onFoldedChange,
    highlightWhileStreaming,
    size,
    translations,
    onClampedChange,
  })
  // 作者没传着色实现（undefined）才请求默认的可选包；传 null 表示关闭着色
  const fallback = useDefaultHighlighter(highlighter === undefined)
  // 着色实现三选一：null 不着色，作者给了就用作者的，没给就用默认包（到达之前为空）
  const ctx = useCodeView({
    ...configured,
    code: configured.code ?? '',
    highlighter: highlighter === null ? undefined : highlighter ?? fallback ?? undefined,
  } as CodeViewProps)
  const { api } = ctx
  return (
    <CodeViewProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest)}>
        {renderSlot(children, {
          lang: api.lang,
          lineCount: api.lineCount,
          lines: api.lines,
          foldable: api.foldable,
          clamped: api.clamped,
          setClamped: api.setClamped,
        })}
      </div>
    </CodeViewProvider>
  )
}

XhCodeViewRoot.xhEvents = ['clamped-change', 'folded-change'] as const

export interface XhCodeViewHeaderProps extends ComponentPropsWithRef<'div'> {}
/** 头部。 */
export function XhCodeViewHeader({ children, ...rest }: XhCodeViewHeaderProps): ReactNode {
  const ctx = useCodeViewContext()
  return <div {...mergeReactProps(ctx.api.getHeaderProps(), rest)}>{children}</div>
}

export interface XhCodeViewFileNameProps extends ComponentPropsWithRef<'span'> {
  /** 未写 children 时显示它；也没给时取 XhCodeViewRoot 上的 fileName。 */
  fileName?: string
}
/** 文件名：渲出时向根登记，pre 的可访问名才会指过来；内容缺省取 fileName 属性，再取根上的 fileName。 */
export function XhCodeViewFileName({ children, fileName, ...rest }: XhCodeViewFileNameProps): ReactNode {
  const ctx = useCodeViewContext()
  // 渲出来了才登记：pre 的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerFileName)
  return (
    <span {...mergeReactProps(ctx.api.getFileNameProps(), rest)}>
      {children ?? fileName ?? ctx.api.fileName}
    </span>
  )
}

export interface XhCodeViewLangLabelProps extends ComponentPropsWithRef<'span'> {}
/** 语言标签：内容缺省取当前语言。 */
export function XhCodeViewLangLabel({ children, ...rest }: XhCodeViewLangLabelProps): ReactNode {
  const ctx = useCodeViewContext()
  return (
    <span {...mergeReactProps(ctx.api.getLangLabelProps(), rest)}>
      {children ?? ctx.api.lang}
    </span>
  )
}

export interface XhCodeViewPreProps extends ComponentPropsWithRef<'pre'> {}
/** 用 pre 保留代码中的空白与换行。 */
export function XhCodeViewPre({ children, ...rest }: XhCodeViewPreProps): ReactNode {
  const ctx = useCodeViewContext()
  return <pre {...mergeReactProps(ctx.api.getPreProps(), rest)}>{children}</pre>
}

export interface XhCodeViewCodeProps extends Omit<ComponentPropsWithRef<'code'>, 'children'> {
  /** 逐行接管该行的正文；未提供时按着色结果铺设。 */
  children?: SlotChildren<CodeViewLineSlotProps>
}
/** 行是计算得出的派生结构，作者无法写出 N 个节点，由组件铺设。 */
export function XhCodeViewCode({ children, ...rest }: XhCodeViewCodeProps): ReactNode {
  const ctx = useCodeViewContext()
  const { api } = ctx
  return (
    <code {...mergeReactProps(api.getCodeProps(), rest)}>
      {api.lines.map((line, index) => (
        <span key={index} {...api.getLineProps({ index })}>
          {/* 行号槽不开就不建节点，两个适配器同一条判据 */}
          {api.lineNumbers ? <span {...api.getLineNumberProps({ index })} /> : null}
          <span {...api.getLineContentProps({ index })}>
            {/* 块头的折叠钮放在正文最前面，由皮肤定位到正文让出的那一列里；不是块头的行不建 */}
            {api.isFoldStart(index) ? <button {...api.getLineFoldTriggerProps({ index })} /> : null}
            {children === undefined
              // 没有着色结果就一个文本节点，别平白多包一层 span
              ? (line.tokens.length === 0
                  ? line.text
                  : line.tokens.map((token, i) => (
                      <span key={i} {...api.getTokenProps(token)}>{token.text}</span>
                    )))
              : renderSlot(children, { line, index, number: api.lineNumberAt(index) })}
          </span>
        </span>
      ))}
    </code>
  )
}

export interface XhCodeViewFoldTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 整块折叠 / 展开按钮。 */
export function XhCodeViewFoldTrigger({ children, ...rest }: XhCodeViewFoldTriggerProps): ReactNode {
  const ctx = useCodeViewContext()
  return <button {...mergeReactProps(ctx.api.getFoldTriggerProps(), rest)}>{children}</button>
}
