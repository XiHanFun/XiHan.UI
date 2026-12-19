/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Placement, Size } from '@xihan-ui/core'
import type { CitationPreviewMode, CitationPreviewProps, CitationSchema, CitationSource, CitationSourceItemProps } from '@xihan-ui/headless'
import type { PropType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { citationSourceTitle } from '@xihan-ui/headless'
import { computed, defineComponent, h, mergeProps } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { XhPortal } from '../../runtime/portal'
import { slotPaints } from '../../runtime/slot-content'
import { provideCitation, provideCitationSource, useCitationContext, useCitationSource } from './context'
import { useCitation } from './use-citation'

type CitationProps = CitationSchema['props']

export const XhCitationRoot = defineComponent({
  name: 'XhCitationRoot',
  props: {
    sources: { type: Array as PropType<CitationSource[]> },
    activeSourceId: { type: String as PropType<string | null> },
    defaultActiveSourceId: { type: String as PropType<string | null> },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    disabled: Boolean,
    loop: { type: Boolean, default: undefined },
    dir: { type: String as PropType<Direction> },
    size: { type: String as PropType<Size> },
    previewMode: { type: String as PropType<CitationPreviewMode> },
    openDelay: { type: Number },
    closeDelay: { type: Number },
    skipDelay: { type: Number },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    translations: { type: Object as PropType<CitationProps['translations']> },
  },
  emits: {
    'active-source-change': (_details: PayloadOf<CitationProps, 'onActiveSourceChange'>) => true,
    'update:activeSourceId': (_sourceId: string | null) => true,
    'open-change': (_details: PayloadOf<CitationProps, 'onOpenChange'>) => true,
    'update:open': (_open: boolean) => true,
    'source-open': (_details: PayloadOf<CitationProps, 'onSourceOpen'>) => true,
  },
  // setup：先接上 fieldset 禁用，建机器并把三路通知各自转成 emit（含 update: 双向绑定），
  // 向后代提供上下文，最后返回渲染根容器的函数
  setup(props, { emit, slots }) {
    // props 原样交进去、在取值器里展开：在这里展开会把首帧的值冻住，受控写回与改档都传不进机器
    useFieldsetDisabled()
    const context = useCitation(withXhConfig('citation', props) as CitationProps, {
      onActiveSourceChange: (details) => {
        emit('active-source-change', details)
        emit('update:activeSourceId', details.sourceId)
      },
      onOpenChange: (details) => {
        emit('open-change', details)
        emit('update:open', details.open)
      },
      onSourceOpen: details => emit('source-open', details),
    })
    provideCitation(context)
    return () => h('div', {
      ...context.api.value.getRootProps(),
      ref: (el: unknown) => { context.rootRef.value = el as HTMLElement | null },
    }, slots.default?.())
  },
})

export const XhCitationText = defineComponent({
  name: 'XhCitationText',
  // 正文里的引用文字
  setup(_, { slots }) {
    const { api } = useCitationContext()
    return () => h('span', api.value.getTextProps(), slots.default?.())
  },
})

export const XhCitationTrigger = defineComponent({
  name: 'XhCitationTrigger',
  props: {
    /** 这一处引用的来源；一处引多个来源时改写 sourceIds，两者只写一个。 */
    sourceId: String,
    /** 一处引用多个来源，预览里可以在它们之间轮换。 */
    sourceIds: { type: Array as PropType<readonly string[]> },
    citationId: String,
    anchorIndex: Number,
    disabled: Boolean,
  },
  // 行内引用钮：单来源写 sourceId，一处多源写 sourceIds，其余交给 connect 处理
  setup(props, { slots }) {
    const { api } = useCitationContext()
    return () => h('button', api.value.getTriggerProps(props), slots.default?.())
  },
})

/**
 * hover 档的浮层定位壳：预览放进它里面，锚定到当前那处引用旁并搬到 portal 落点。
 * inline 档不搬家，皮肤把它排成 display: contents，里面的预览照常在正文流里。
 */
export const XhCitationPositioner = defineComponent({
  name: 'XhCitationPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // hover 档的根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住
  inheritAttrs: false,
  // 定位壳：先取 connect 给的属性并合上作者的 class / style，再按预览档决定要不要搬到 portal 落点
  setup(props, { slots, attrs }) {
    const ctx = useCitationContext()
    return () => {
      const positioner = ctx.api.value.getPositionerProps()
      const shell = h('div', {
        ...mergeProps(positioner, attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement | null },
      }, slots.default?.())
      // inline 档不搬家：定位壳留在正文流里
      if (ctx.api.value.previewMode !== 'hover')
        return shell
      // 卡片没渲染（没展开，退场也播完）时定位壳是 hidden，不建视觉桥：正文里引用多，每处一台
      return h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.rootRef, present: positioner.hidden !== true }, () => [shell])
    }
  },
})

export const XhCitationPreview = defineComponent({
  name: 'XhCitationPreview',
  props: {
    sourceId: { type: String, required: true },
    anchorIndex: Number,
  },
  // 预览卡片：作者写了内容就用作者的，没写就铺默认的标题、来源、引文与打开链接
  setup(props, { slots }) {
    const { api } = useCitationContext()
    return () => {
      const authored = slots.default?.()
      const item: CitationPreviewProps = props
      return h('section', api.value.getPreviewProps(item), slotPaints(authored)
        ? authored
        : renderPreview(api.value, item))
    }
  },
})

export const XhCitationSourceLink = defineComponent({
  name: 'XhCitationSourceLink',
  // 来源列表里的一行按钮
  setup(_, { slots }) {
    const { api } = useCitationContext()
    const item = useCitationSource()
    return () => h('button', api.value.getSourceLinkProps(item.value), slots.default?.())
  },
})

export const XhCitationSourceIndex = defineComponent({
  name: 'XhCitationSourceIndex',
  // 来源序号：作者没写内容时显示它在 sources 里的位置（从 1 起）
  setup(_, { slots }) {
    const { api } = useCitationContext()
    const item = useCitationSource()
    return () => h('span', api.value.getSourceIndexProps(item.value), slots.default?.() ?? `${api.value.sources.findIndex(source => source.sourceId === item.value.sourceId) + 1}`)
  },
})

/** 来源标题 / 出处两个部件共用：作者没写内容时取来源的标题或出处文字。 */
function sourcePart(
  name: 'getSourceTitleProps' | 'getSourceMetaProps',
  slots: { default?: () => VNode[] },
): () => VNode {
  const { api } = useCitationContext()
  const item = useCitationSource()
  return () => {
    const current = api.value.sources.find(source => source.sourceId === item.value.sourceId)
    const text = name === 'getSourceTitleProps' ? citationSourceTitle(current) : api.value.sourceMetaText(current)
    return h('span', api.value[name](item.value), slots.default?.() ?? text)
  }
}

export const XhCitationSourceTitle = defineComponent({
  name: 'XhCitationSourceTitle',
  // 来源标题
  setup(_, { slots }) {
    return sourcePart('getSourceTitleProps', slots)
  },
})

export const XhCitationSourceMeta = defineComponent({
  name: 'XhCitationSourceMeta',
  // 来源出处
  setup(_, { slots }) {
    return sourcePart('getSourceMetaProps', slots)
  },
})

export const XhCitationSource = defineComponent({
  name: 'XhCitationSource',
  props: {
    sourceId: { type: String, required: true },
    disabled: Boolean,
  },
  // 来源列表的一行：向后代提供当前来源，作者没写内容时铺默认的序号、标题与出处
  setup(props, { slots }) {
    const { api } = useCitationContext()
    const item = computed<CitationSourceItemProps>(() => ({ sourceId: props.sourceId, disabled: props.disabled }))
    provideCitationSource(item)
    return () => h('li', api.value.getSourceProps(item.value), slots.default?.() ?? [
      h(XhCitationSourceLink, null, () => [h(XhCitationSourceIndex), h('span', null, [h(XhCitationSourceTitle), h(XhCitationSourceMeta)])]),
    ])
  },
})

export const XhCitationList = defineComponent({
  name: 'XhCitationList',
  // 来源列表：作者没写内容时按 sources 逐条铺出
  setup(_, { slots }) {
    const { api } = useCitationContext()
    return () => {
      const authored = slots.default?.()
      return h('ol', api.value.getListProps(), slotPaints(authored)
        ? authored
        : api.value.sources.map(source => h(XhCitationSource, { key: source.sourceId, sourceId: source.sourceId })))
    }
  },
})

/** 默认预览卡片：标题与出处、一处多源的翻页、引文、打开链接；来源已不在 sources 里时不渲。 */
function renderPreview(api: ReturnType<typeof useCitationContext>['api']['value'], item: CitationPreviewProps): VNode[] {
  const current = api.sources.find(source => source.sourceId === item.sourceId)
  // 预览对应的来源已不存在：不渲任何内容
  if (!current)
    return []
  // 取引文的锚点：预览的就是当前来源时以机器记下的锚点为准，否则用传入的，都没有取第一个
  const anchorIndex = api.activeSourceId === item.sourceId ? api.activeAnchorIndex ?? item.anchorIndex ?? 0 : item.anchorIndex ?? 0
  const quote = current.anchors?.[anchorIndex]?.quote
  // 网页来源渲成链接，文档来源渲成按钮（点击由机器通知宿主去打开）
  const linkTag = current.type === 'source-url' ? 'a' : 'button'
  const at = api.getPreviewPosition(item)
  return [
    h('header', api.getPreviewHeaderProps(item), [
      h('span', null, [
        h('strong', api.getPreviewTitleProps(item), citationSourceTitle(current)),
        h('span', api.getPreviewMetaProps(item), api.sourceMetaText(current)),
      ]),
      // 一处多源的轮换：只有一个来源时这三件带 hidden
      h('button', api.getPrevTriggerProps(item)),
      h('span', api.getPreviewIndexProps(item), at ? `${at.index} / ${at.total}` : ''),
      h('button', api.getNextTriggerProps(item)),
      h('button', api.getCloseTriggerProps(item)),
    ]),
    h('blockquote', api.getQuoteProps(item), quote),
    h(linkTag, api.getPreviewLinkProps(item), api.previewLinkText(item)),
  ]
}

// 各组件接受的 props，与 React 同名
export type XhCitationListProps = PropsOf<typeof XhCitationList>
export type XhCitationPositionerProps = PropsOf<typeof XhCitationPositioner>
export type XhCitationPreviewProps = PropsOf<typeof XhCitationPreview>
export type XhCitationRootProps = PropsOf<typeof XhCitationRoot>
export type XhCitationSourceProps = PropsOf<typeof XhCitationSource>
export type XhCitationSourceIndexProps = PropsOf<typeof XhCitationSourceIndex>
export type XhCitationSourceLinkProps = PropsOf<typeof XhCitationSourceLink>
export type XhCitationSourceMetaProps = PropsOf<typeof XhCitationSourceMeta>
export type XhCitationSourceTitleProps = PropsOf<typeof XhCitationSourceTitle>
export type XhCitationTextProps = PropsOf<typeof XhCitationText>
export type XhCitationTriggerProps = PropsOf<typeof XhCitationTrigger>
