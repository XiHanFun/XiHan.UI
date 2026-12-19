/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Tone } from '@xihan-ui/core'
import type { HighlightProps } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { connectHighlight } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'

/**
 * 把 text 按 keyword 切段铺进一个 `<span>`：命中的片段渲染为 `<mark>`，其余是纯文本节点。
 *
 * 整段内容由 text 与 keyword 计算得出，组件不接收默认插槽：命中位置是按 text 这个串
 * 逐字符计算的，内容另有来源时无法对应。
 */
export const XhHighlight = defineComponent({
  name: 'XhHighlight',
  // 缺省值由 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    text: { type: String },
    keyword: { type: [String, Array] as PropType<string | readonly string[]> },
    caseSensitive: Boolean,
    tone: { type: String as PropType<Tone> },
  },
  // 把 text 与 keyword 并进全局缺省，算出切段；渲染 span，命中的片段画成 mark，其余是纯文本
  setup(props) {
    // 没有状态机，全局配置（组件级缺省）在这里并进来
    const configured = withXhConfig('highlight', props)
    const api = computed(() => connectHighlight({
      text: configured.text,
      keyword: configured.keyword,
      caseSensitive: configured.caseSensitive,
      tone: configured.tone,
    } satisfies HighlightProps, vueNormalize))

    return () => {
      const current = api.value
      const markProps = current.getMarkProps()
      // 片段每次整份重算，按位置替换即可，不给 key：一半是元素、一半是纯文本，
      // 给了 key 反而要求两种节点在同一条列表里对上号
      return h('span', current.getRootProps(), current.segments.map(segment =>
        segment.matched ? h('mark', markProps, segment.text) : segment.text))
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhHighlightProps = PropsOf<typeof XhHighlight>
