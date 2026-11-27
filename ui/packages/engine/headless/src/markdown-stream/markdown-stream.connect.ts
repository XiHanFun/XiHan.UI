/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 markdown stream 相关实现。

import type { NormalizeProps, PropTypes } from '@xihan-ui/core'
import type { MarkdownStreamApi, MarkdownStreamProps } from './markdown-stream.types'
import { dataAttr } from '@xihan-ui/core'
import { MARKDOWN_STREAM_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { markdownStreamAnatomy } from './markdown-stream.anatomy'
import { isLiveMarkdownBlock } from './markdown-stream.types'

const parts = markdownStreamAnatomy.build()

// 无状态机：把已渲好的块列表投影成各 part 的属性。块本身不在这里渲染，也不在这里生成。
export function connectMarkdownStream<T extends PropTypes>(
  props: MarkdownStreamProps,
  normalize: NormalizeProps<T>,
): MarkdownStreamApi<T> {
  const streaming = !!props.streaming
  const caret = props.caret !== false
  const announce = props.announce ?? 'off'
  const translations = resolveTranslations(MARKDOWN_STREAM_EN_US, props.translations)
  // 还在增长时不播报：每来一个 token 念一次会把读屏刷爆
  const announcement = announce !== 'off' && !streaming ? translations.completed : undefined

  return {
    blocks: props.blocks,
    streaming,
    announcement,

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 相位走 phase 族的既有取值，不另造一个同义词
      'data-state': streaming ? 'streaming' : 'complete',
      'data-size': props.size,
      // 光标挂在外壳上，整段流式期间都在：块定稿、换到下一块都不换光标，收尾时才接得住退场
      'data-caret': dataAttr(caret && streaming),
      // 一块都还没来：光标是外壳里唯一的一行，闪着等第一个字
      'data-empty': dataAttr(props.blocks.length === 0),
    }),

    // 正文就是正文，套 role 只会给读屏加噪
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
    }),

    getBlockProps: ({ block }) => normalize.element({
      ...parts.block.attrs,
      'data-kind': block.kind,
      'data-live': dataAttr(isLiveMarkdownBlock(block)),
      'data-complete': dataAttr(block.complete),
      'data-lang': block.lang,
    }),

    getLiveRegionProps: () => normalize.element({
      ...parts['live-region'].attrs,
      'data-xh-visually-hidden': '',
      // 抢读那一档换成 alert：role 与 aria-live 成对，两者对不上时读屏各挑各的
      'role': announce === 'assertive' ? 'alert' : 'status',
      'aria-live': announce === 'assertive' ? 'assertive' : 'polite',
      'aria-atomic': 'true',
    }),
  }
}
