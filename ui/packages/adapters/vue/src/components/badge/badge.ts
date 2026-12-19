/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size, Tone } from '@xihan-ui/core'
import type { BadgeApi, BadgePlacement, BadgeProps } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { createScope } from '@xihan-ui/core'
import { badgeMachine, connectBadge } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'
import { provideBadge, useBadgeContext } from './context'

const badgeProps = {
  tone: String as PropType<Tone>,
  size: String as PropType<Size>,
  /** 挂在哪个角上，默认 top-end。 */
  placement: String as PropType<BadgePlacement>,
  /** 计数：提供后角标自行显示数字，超过 max 时显示为「max+」。 */
  count: { type: Number },
  /** 计数上限，默认 99。 */
  max: { type: Number },
  /** 计数为 0 时是否仍然显示，默认不显示。 */
  showZero: { type: Boolean, default: undefined },
  /** 只显示一个点，不显示数字。 */
  dot: { type: Boolean, default: undefined },
  /** 圆点呼吸：表达正在进行、给不出进度的状态。只在 dot 模式下生效。 */
  pulse: { type: Boolean, default: undefined },
  /** 读屏朗读该角标的方式，例如「3 条未读」。 */
  label: { type: String },
} as const

/**
 * 锚点：被标记的元素（按钮、头像、标签页）写进默认插槽，角标另起一层贴在它的角上。
 *
 * 角标是挂在其他元素角上的标记，不是可以单独放置的药丸：
 * 行内的状态药丸请使用 tag。
 */
export const XhBadgeRoot = defineComponent({
  name: 'XhBadgeRoot',
  props: badgeProps,
  // 合并全局配置后起机器并提供上下文，根渲染为包住被标记元素的 span
  setup(props, { slots }) {
    // withXhConfig 只能在 setup 期调，连接层在渲染期读这份代理
    const configured = withXhConfig('badge', props)
    const scope = createScope(null, createVueIdGenerator())
    const service = useMachine(badgeMachine, () => ({ ...configured }) as BadgeProps, scope)
    const api = computed(() => connectBadge(service, vueNormalize))
    provideBadge({ api })
    return () => h('span', api.value.getRootProps(), slots.default?.())
  },
})

/** 计数逐位排出：数字各位排进 value，「+」排在它后面；换数时变了的那几位由皮肤滚过去。 */
function renderCount(api: BadgeApi): VNode[] {
  // 没有可排的位，也没有「+」：不渲染计数
  if (!api.glyphs.length && !api.suffix)
    return []
  const value = h('span', api.getValueProps(), api.glyphs.map(glyph => h('span', { key: glyph.key, ...api.getGlyphProps(glyph) }, glyph.char)))
  return api.suffix ? [value, h('span', { key: api.suffix.key, ...api.getSuffixProps(api.suffix) }, api.suffix.char)] : [value]
}

/** 角标本身，绝对定位在锚点的某个角上。未提供内容时逐位写出计算得出的计数。 */
export const XhBadgeIndicator = defineComponent({
  name: 'XhBadgeIndicator',
  slots: Object as SlotsType<{ default?: (props: { text: string }) => VNode[] }>,
  // 角标：默认插槽有内容就用它，否则逐位写出计算出的计数
  setup(_, { slots }) {
    const ctx = useBadgeContext()
    return () => h(
      'span',
      ctx.api.value.getIndicatorProps(),
      slots.default?.({ text: ctx.api.value.text }) ?? renderCount(ctx.api.value),
    )
  },
})

/**
 * 一步到位的写法：默认插槽放被标记的元素，角标自动跟随。
 *
 * 需要在角标中放置自定义内容（例如一个小图标）时改用 XhBadgeRoot + XhBadgeIndicator。
 */
export const XhBadge = defineComponent({
  name: 'XhBadge',
  props: badgeProps,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  // 组合写法：被标记元素放进根，末尾自动跟一个角标
  setup(props, { slots }) {
    return () => h(XhBadgeRoot, props, () => [slots.default?.(), h(XhBadgeIndicator)])
  },
})

// 各组件接受的 props，与 React 同名
export type XhBadgeProps = PropsOf<typeof XhBadge>
export type XhBadgeIndicatorProps = PropsOf<typeof XhBadgeIndicator>
export type XhBadgeRootProps = PropsOf<typeof XhBadgeRoot>
