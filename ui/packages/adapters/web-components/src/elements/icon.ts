/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, IconNode, IconRecord, Tone } from '@xihan-ui/core'
import type { IconApi, IconFlip, IconProps, IconSize, IconWeight } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import { DIAGNOSTIC_CODES, reportDiagnostic } from '@xihan-ui/core'
import { connectIcon, iconAnatomy, iconMeta, iconStructure } from '@xihan-ui/headless'
import { STRING_CONVERTER } from '../dom/converters'
import { GEN_ATTR } from '../dom/generated-nodes'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'

const SVG_NS = 'http://www.w3.org/2000/svg'

/** 自带可及名字的控件；图标落在它们里面时名字该写在控件上。 */
const NAMED_CONTROLS = 'button, a[href], [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="option"]'

/**
 * 按记录建一棵 SVG 子树。
 * 走 createElementNS + setAttribute，全程不碰 HTML 解析器；SVG 命名空间下属性名大小写原样保留。
 */
function buildNode(doc: Document, node: IconNode): SVGElement {
  const el = doc.createElementNS(SVG_NS, node.tag)
  // 按记录写属性，再递归建子节点
  for (const [key, value] of Object.entries(node.attrs ?? {}))
    el.setAttribute(key, value)
  for (const child of node.children ?? [])
    el.appendChild(buildNode(doc, child))
  return el
}

/**
 * `<xh-icon>`：图标宿主，无状态机，把命名与档位写到 root 上，把图元铺进 glyph 空壳。
 *
 * 作者在 `<svg data-xh-part="root">` 中留一个空的 `<g data-xh-part="glyph"></g>` 即授权本元素
 * 在其内部铺设图元；在 root 里写了几何（手写内联 SVG 或 `<use>`）而没写 glyph 时元素不修改任何节点，
 * 命名与档位照常写在 root 上。只写一个空的 root 时，元素在里面生成 glyph 空壳；一个部件都不写时连 `<svg>` 根一起生成。
 *
 * 图标记录是对象，只能通过 property 设置：`el.icon = checkIcon`。
 *
 * @customElement xh-icon
 * @attr {string} label - 可及名；非空白时输出 role=img + aria-label，否则输出 aria-hidden=true
 * @attr {'text'|'sm'|'md'|'lg'|'xl'|'2xl'|'3xl'|'4xl'} size - 直径档位，默认 md；text 跟随相邻文字的字号
 * @attr {'light'|'regular'|'bold'} weight - 描边粗细档位，默认 regular
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 颜色；加了底框时同时决定框的配色
 * @attr {'solid'|'subtle'|'outline'|'ghost'} frame - 底框，不写即无框；框只是外观，不改可及名
 * @attr {'90'|'180'|'270'} rotate - 旋转档位，不旋转时不写
 * @attr {'horizontal'|'vertical'|'both'} flip - 翻转轴，不翻转时不写
 * @csspart root - 根 `<svg>`，承载 viewBox / data-icon / 命名属性 / data-size / data-weight / data-tone / data-frame / data-rotate / data-flip
 * @csspart glyph - 作者留出的空 `<g>`，图元铺设在其内部
 */
export class XhIconElement extends XhElement {
  static override partContract = {
    anatomy: iconAnatomy,
    meta: iconMeta,
    // root 不是 <svg> 时 viewBox 会被小写化而静默失效；glyph 不是 <g> 时铺进去的图元挂在 HTML 元素下，什么都不显示
    tags: { root: ['svg'], glyph: ['g'] },
  }

  // 作者在 root 里写了几何就不往里生成 glyph；root 是空的时在里面生成 glyph 空壳，一个部件都不写时连 <svg> 根一起生成
  static override structure: ElementStructure<XhIconElement> = {
    rootTag: 'svg',
    build: (host) => {
      const root = host.querySelector(`:scope > [data-xh-part='root']:not([${GEN_ATTR}])`)
      return root && Array.from(root.children).some(child => !child.hasAttribute(GEN_ATTR)) ? [] : iconStructure()
    },
  }

  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    label: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    weight: { converter: STRING_CONVERTER },
    tone: { converter: STRING_CONVERTER },
    frame: { converter: STRING_CONVERTER },
    rotate: { converter: STRING_CONVERTER },
    flip: { converter: STRING_CONVERTER },
    // 记录是对象，只走 property
    icon: { attribute: false },
  }

  declare label?: string
  declare size?: IconSize
  declare weight?: IconWeight
  declare tone?: Tone
  declare frame?: ActionVariant
  declare rotate?: string
  declare flip?: IconFlip
  declare icon?: IconRecord

  /** 一个 glyph 节点归谁，首次见到时定死。 */
  readonly #glyphOwned = new WeakMap<Element, boolean>()

  /** 上一次铺进哪个 glyph 节点、铺的是哪条记录。 */
  #painted?: { host: Element, record: IconRecord }

  /** 每次更新后：写好 root 与 glyph 的属性，把图元铺进 glyph 空壳，并报出两类静默走偏的用法。 */
  protected wire(): void {
    const props: IconProps = {
      icon: this.icon,
      label: this.label,
      size: this.size,
      weight: this.weight,
      tone: this.tone,
      frame: this.frame,
      rotate: this.rotate,
      flip: this.flip,
    }
    const api = connectIcon(this.configured('icon', props), wcNormalize)

    const root = this.getPart('root')
    const glyph = this.getPart('glyph')
    // 所有权在写 root 之前定：本次 wire 刚写上的 data-icon 会把首次客户端渲染也算成服务端画过
    const owned = glyph ? this.#ownsGlyph(glyph, root) : false

    // root 与 glyph 作者可能没写，写了才接属性
    if (root)
      this.spreader.spread(root, api.getRootProps())
    if (glyph)
      this.spreader.spread(glyph, api.getGlyphProps())

    this.#paint(glyph, owned, api.content)
    this.#report(root, glyph, owned, api)
  }

  /**
   * 一个 glyph 节点归谁，首次见到时定死：
   * 空壳 = 授权；非空但 root 上已有 data-icon = 服务端渲染出来的、也是本元素的产出。
   * data-icon 只由 connect 写出。
   */
  #ownsGlyph(host: Element, root: Element | null): boolean {
    let owned = this.#glyphOwned.get(host)
    // 首次见到这个 glyph：定下归属并缓存
    if (owned === undefined) {
      owned = host.childElementCount === 0 || root?.hasAttribute('data-icon') === true
      this.#glyphOwned.set(host, owned)
    }
    return owned
  }

  /**
   * 把记录的图元铺进 glyph。
   * 除了按标准结构生成的 <svg> 根与 glyph 空壳，本元素只在这里往节点里写内容：图元是计算得出的派生数据，
   * 作者无法自行编写，且铺设范围限定在 glyph 空壳中。
   * 内容判据是记录的引用相等：记录是模块级常量，同一个图标永远是同一个对象。
   * childElementCount 一条覆盖外部代码清空过 glyph 的情形。
   */
  #paint(host: Element | null, owned: boolean, record: IconRecord | undefined): void {
    // 没有 glyph 或没有图标记录：清掉绘制记忆，不铺
    if (!host || !record) {
      this.#painted = undefined
      return
    }
    // glyph 里是作者自己写的内容：不改写
    if (!owned)
      return
    // 同一个 glyph、同一份记录且内容还在：不重铺
    if (this.#painted?.host === host && this.#painted.record === record && host.childElementCount > 0)
      return
    this.#painted = { host, record }

    const doc = host.ownerDocument
    const frame = doc.createDocumentFragment()
    // 按记录建一棵 SVG 子树铺进去
    for (const node of record.nodes)
      frame.appendChild(buildNode(doc, node))
    host.replaceChildren(frame)
  }

  /** 传了图标却铺不上、以及在自带名字的控件里又给图标命名，两类都会静默走偏，报出来。 */
  #report(root: Element | null, glyph: Element | null, owned: boolean, api: IconApi): void {
    const scope = iconAnatomy.name
    // 传了图标却没有 glyph 空壳
    if (api.content && !glyph) {
      reportDiagnostic({
        code: DIAGNOSTIC_CODES.warn,
        level: 'warn',
        message: '传了 icon 却没有 data-xh-part="glyph" 空壳，图元无处可铺；要么补上空的 <g data-xh-part="glyph">，要么自己把几何写进 root',
        scope,
        part: 'glyph',
        node: this,
      })
    }
    else if (api.content && glyph && !owned) {
      reportDiagnostic({
        code: DIAGNOSTIC_CODES.warn,
        level: 'warn',
        message: 'glyph 里已有作者写的内容，这些节点不会被改写，传入的 icon 不生效',
        scope,
        part: 'glyph',
        node: glyph,
      })
    }
    // 在带名字的可聚焦控件里又给图标命名：读屏会念两遍
    if (api.label !== undefined && root?.closest(NAMED_CONTROLS)) {
      reportDiagnostic({
        code: DIAGNOSTIC_CODES.warn,
        level: 'warn',
        message: '可聚焦控件内部的图标应当是装饰态，名字写在控件上，否则读屏会念两遍',
        scope,
        part: 'root',
        node: root,
      })
    }
  }
}
