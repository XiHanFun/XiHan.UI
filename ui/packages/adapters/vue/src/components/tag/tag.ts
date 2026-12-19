/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size, Tone } from '@xihan-ui/core'
import type { TagSchema, TagTranslations, TagVariant } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { slotIsPlainText } from '../../runtime/slot-content'
import { provideTag, useTagContext } from './context'
import { useTag } from './use-tag'

type TagProps = TagSchema['props']

export const XhTagLabel = defineComponent({
  name: 'XhTagLabel',
  // 渲染标签文字所在的 span
  setup(_, { slots }) {
    const ctx = useTagContext()
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhTagRoot = defineComponent({
  name: 'XhTagRoot',
  props: {
    variant: String as PropType<TagVariant>,
    tone: String as PropType<Tone>,
    size: String as PropType<Size>,
    // 三态：不传即由 connect 决定缺省，传 false 才真的关掉
    closable: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    translations: Object as PropType<Partial<TagTranslations>>,
  },
  // open-change 携带 { open }，update:open 携带裸布尔
  emits: {
    'open-change': (_details: PayloadOf<TagProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<TagProps, 'onOpenChange'>['open']) => true,
  },
  // 把开合通知转成 open-change 与 update:open，提供上下文；默认插槽只有纯文字时包一层 label
  setup(props, { slots, emit }) {
    const notify: TagProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    const ctx = useTag(withXhConfig('tag', props) as TagProps, notify, useFieldsetDisabled())
    provideTag(ctx)
    // 标签随文排，根用 span 才能落在一行文字里
    return () => {
      const content = slots.default?.()
      // 默认插槽里只有文字时替它包一层 label：截断规则挂在 label 上，
      // 直接摊在 root 上的文字过长会把关闭钮挤出去。作者自己写了节点就原样放行
      const children = slotIsPlainText(content) ? [h(XhTagLabel, null, () => content)] : content
      return h('span', ctx.api.value.getRootProps(), children)
    }
  },
})

export const XhTagCloseTrigger = defineComponent({
  name: 'XhTagCloseTrigger',
  // 渲染关闭钮
  setup(_, { slots }) {
    const ctx = useTagContext()
    // 用原生 button，Enter/Space 的激活交给平台
    return () => h('button', ctx.api.value.getCloseTriggerProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhTagCloseTriggerProps = PropsOf<typeof XhTagCloseTrigger>
export type XhTagLabelProps = PropsOf<typeof XhTagLabel>
export type XhTagRootProps = PropsOf<typeof XhTagRoot>
