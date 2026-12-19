/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size } from '@xihan-ui/core'
import type { DescriptionsApi, DescriptionsColumns, DescriptionsNode, DescriptionsPlacement, DescriptionsProps } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import { connectDescriptions, descriptionsAnatomy, descriptionsMeta, descriptionsStructure } from '@xihan-ui/headless'
import { STRING_CONVERTER } from '../dom/converters'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'

/**
 * `<xh-descriptions>`：Light-DOM 行为宿主，无状态机，把 connectDescriptions 产出接到各角色节点。
 * 排版使用 CSS Grid，columns 写为列数。
 *
 * 标签由作者决定，root 写 `<dl>`、label 写 `<dt>`、value 写 `<dd>` 时标签与取值天然成对；
 * 组件不补 role，也不使用 `<table>`：这是一份描述列表，不是数据表。
 *
 * 不写部件（或只写 root）时元素按标准结构生成：`<dl>` 里 collection 的每一组一个 `<div>` 格子（写着 span），
 * 里面是 `<dt>` 标签与 `<dd>` 取值；某一格的取值可用宿主直接子节点 `slot="value:<身份>"` 接管（没写 value 的组按下标）。
 * 头部排在根之外，要头部时手写结构。
 *
 * @customElement xh-descriptions
 * @attr {1|2|3|4|5|6} columns - 每行放置几组，如实写为根上的 data-columns；未提供时每行一组
 * @attr {'outline'|'subtle'|'ghost'} variant - 形态：ghost 不画壳，outline 绘制外框并在格与格之间补网格线，subtle 淡底；默认 ghost
 * @attr {'top'|'left'} placement - 标签在上还是在左；未提供时在上
 * @attr {'sm'|'md'|'lg'} size - 尺寸，决定每格的内边距、组与组的间距与整体字号
 * @csspart root - 网格容器，承载 data-columns / data-placement / data-size / data-variant
 * @csspart header - 列表之前的头部，写成 root 的前一个兄弟（root 常是 dl，里面只能放成对的 dt / dd）
 * @csspart title - 头部左侧的标题，作者按页面层级选标题标签
 * @csspart extra - 头部右侧的附加内容：操作或状态
 * @csspart item - 一组标签与取值，占网格中的一格；作者在此写 span（该格横跨的列数，窄档不采用）
 * @csspart label - 标签
 * @csspart value - 取值
 */
export class XhDescriptionsElement extends XhElement {
  static override partContract = { anatomy: descriptionsAnatomy, meta: descriptionsMeta }

  static override structure: ElementStructure<XhDescriptionsElement> = {
    rootTag: 'dl',
    build: host => descriptionsStructure(host.api(), { slotted: (name, key) => host.slotted(name, key) }),
  }

  // 描述符逐个写全，CEM 分析器读不了对象展开
  static override properties = {
    columns: { type: Number },
    variant: { converter: STRING_CONVERTER },
    placement: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    // 各组的数据是数组，只走 property
    collection: { attribute: false },
  }

  /** 各组的数据：不写部件（或只写 root）时按它生成标准结构；手写结构时不读。 */
  declare collection?: readonly DescriptionsNode[]
  declare columns?: DescriptionsColumns
  declare variant?: ControlVariant
  declare placement?: DescriptionsPlacement
  declare size?: Size

  /** 连接层的这一帧：读响应式 property，不回读 DOM 特性。 */
  private api(): DescriptionsApi {
    return connectDescriptions(this.configured('descriptions', {
      collection: this.collection,
      columns: this.columns,
      variant: this.variant,
      placement: this.placement,
      size: this.size,
    } satisfies DescriptionsProps), wcNormalize)
  }

  /** 连接：用 props 算出 api，把属性铺到作者写的根、每一格、标签、取值与头部三个节点上。 */
  protected wire(): void {
    const api = this.api()

    const root = this.getPart('root')
    // 作者没写根节点就跳过
    if (root)
      this.spreader.spread(root, api.getRootProps())

    // 每一组都会出现多次，逐个打
    const putAll = (name: string, attrs: Record<string, unknown>): void => {
      // 没有这一类部件时什么也不做
      for (const el of this.getParts(name))
        this.spreader.spread(el, attrs)
    }

    // 跨列数写在格子自己的 span 特性上，类型系统够不着；写了非数字即当作没写
    for (const el of this.getParts('item')) {
      const raw = Number(el.getAttribute('span'))
      const span = Number.isFinite(raw) && raw > 0 ? raw : undefined
      this.spreader.spread(el, api.getItemProps({ span }))
    }
    putAll('label', api.getLabelProps())
    putAll('value', api.getValueProps())

    // 头部排在根之外（根常写成 dl），作者把它写成根的前一个兄弟
    const header = this.getPart('header')
    // 没有头部就不铺
    if (header)
      this.spreader.spread(header, api.getHeaderProps())
    const title = this.getPart('title')
    // 没有标题就不铺
    if (title)
      this.spreader.spread(title, api.getTitleProps())
    const extra = this.getPart('extra')
    // 没有附加内容区就不铺
    if (extra)
      this.spreader.spread(extra, api.getExtraProps())
  }
}
