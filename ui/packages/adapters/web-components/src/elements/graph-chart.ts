/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type {
  ChartActiveKeyChangeDetails,
  ChartDatumDetails,
  ChartHiddenSeriesChangeDetails,
  ChartKey,
  ChartMark,
  GraphChartApi,
  GraphChartSchema,
  GraphChartTranslations,
  GraphLayout,
  GraphLegendItem,
  GraphLinkDatum,
  GraphNodeDatum,
  GraphTooltipModel,
  GraphView,
  GraphViewChangeDetails,
  NumberFormatSpec,
} from '@xihan-ui/headless'
import type { KeyedChildren } from '../dom/generated-nodes'
import { connectGraphChart, graphChartAnatomy, graphChartMachine, graphChartMeta } from '@xihan-ui/headless'
import { ChartA11yPainter } from '../dom/chart-a11y'
import { BOOLEAN_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { createGeneratedElement, GEN_ATTR, generatedChildren, hasAuthorContent, reconcile, SVG_NS } from '../dom/generated-nodes'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'
import { MachineController } from '../runtime/machine-controller'

/**
 * `<xh-graph-chart>`：关系图宿主，用节点与连线看实体之间的连接关系、聚类与层级结构。
 *
 * 作者写外壳：root（`<figure>`）、caption、legend、viewport 与其中空的 `<svg data-xh-part="plot">`，
 * 可选 empty 与 tooltip。连线、箭头、节点与节点名由本元素按场景生成进 plot，按标记的 key 复用节点；
 * 图例项生成进 legend；tooltip 留空时写入缺省内容（节点名、数值与连线数），里面有作者写的节点时元素不碰它。
 * 摘要与数据表由元素追加在 root 末尾，视觉隐藏。
 *
 * 节点、连线与数值格式是对象或函数，只走 JS property。
 *
 * @customElement xh-graph-chart
 * @attr {'force'|'circular'|'tree'|'radial-tree'|'preset'} layout - 布局，默认 force；preset 按节点上写的 x / y 摆放
 * @attr {string} root - 树与径向树的根；不写时取没有入边的节点
 * @attr {boolean} directed - 有向：连线的目标一端画箭头
 * @attr {boolean} draggable-nodes - 力导布局下可以拖动节点，默认开；`draggable-nodes="false"` 时关掉
 * @attr {boolean} zoom - 画布可以平移缩放（Ctrl / ⌘ 加滚轮、拖动空白处、+ / − 键）
 * @fires view-change - 画布视图变化（缩放、平移、复位）；detail 为 `{ view }`，受控时由宿主写回 view property
 * @attr {boolean} loading - 数据重取中：保留上一帧、整体降低不透明度
 * @attr {boolean} animated - 播放过渡动画，默认开；`animated="false"` 时直接画终态
 * @attr {string} locale - 数字的格式；未提供时按全局配置，再按宿主语言；内建文案的语言由 translations 决定
 * @attr {string} active-key - 激活的节点（受控）：节点的身份
 * @fires hidden-series-change - 图例切换显隐；detail 为 `{ hiddenSeries: string[] }`
 * @fires active-key-change - 指针或键盘换了激活的节点；detail 为 `{ activeKey }`，收起时为 null
 * @fires datum-active - 悬停或聚焦到某个节点；detail 为节点详情，收起时为 null
 * @fires datum-press - 指针点击、Enter 或 Space 按在某个节点上；detail 为节点详情
 * @csspart root - `<figure>`，承载 loading 与错误状态
 * @csspart caption - `<figcaption>`，图表的可及名来源
 * @csspart legend - 图例工具条，项由元素生成
 * @csspart viewport - 尺寸观测的宿主
 * @csspart plot - 绘图区 `<svg>`，连线与节点由元素生成
 * @csspart tooltip - 提示框，留空时由元素写入缺省内容
 * @csspart empty - 没有可画的数据时显示
 */
export class XhGraphChartElement extends XhElement {
  static override partContract = {
    anatomy: graphChartAnatomy,
    meta: graphChartMeta,
    // plot 不是 <svg> 时 viewBox 会被小写成 viewbox 而静默失效，生成的图元也不显示
    tags: { plot: ['svg'] },
  }

  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    nodes: { attribute: false },
    links: { attribute: false },
    format: { attribute: false },
    hiddenSeries: { attribute: false },
    defaultHiddenSeries: { attribute: false },
    translations: { attribute: false },
    // 视图是对象，只走 property：给了即受控
    view: { attribute: false },
    defaultView: { attribute: false },
    layout: { converter: STRING_CONVERTER },
    root: { converter: STRING_CONVERTER },
    directed: { converter: BOOLEAN_CONVERTER },
    draggableNodes: { converter: BOOLEAN_CONVERTER, attribute: 'draggable-nodes' },
    zoom: { converter: BOOLEAN_CONVERTER },
    activeKey: { converter: STRING_CONVERTER, attribute: 'active-key' },
    loading: { converter: BOOLEAN_CONVERTER },
    animated: { converter: BOOLEAN_CONVERTER },
    locale: { converter: STRING_CONVERTER },
  }

  declare nodes?: readonly GraphNodeDatum[]
  declare links?: readonly GraphLinkDatum[]
  declare format?: NumberFormatSpec | ((value: number) => string)
  declare hiddenSeries?: string[]
  declare defaultHiddenSeries?: string[]
  declare translations?: Partial<GraphChartTranslations>
  declare layout?: GraphLayout
  declare root?: string
  declare directed?: boolean
  declare draggableNodes?: boolean
  declare zoom?: boolean
  declare view?: GraphView
  declare defaultView?: GraphView
  declare activeKey?: ChartKey | null
  declare loading?: boolean
  declare animated?: boolean
  declare locale?: string

  private readonly notifyHidden = (details: ChartHiddenSeriesChangeDetails): void => {
    emitEvent(this, 'hidden-series-change', details)
  }

  private readonly notifyKey = (details: ChartActiveKeyChangeDetails): void => {
    emitEvent(this, 'active-key-change', details)
  }

  private readonly notifyActive = (details: ChartDatumDetails | null): void => {
    emitEvent(this, 'datum-active', details)
  }

  private readonly notifyView = (details: GraphViewChangeDetails): void => {
    emitEvent(this, 'view-change', details)
  }

  private readonly notifyPress = (details: ChartDatumDetails): void => {
    emitEvent(this, 'datum-press', details)
  }

  private readonly ctrl = new MachineController<GraphChartSchema>(
    this,
    graphChartMachine,
    () => this.machineProps(),
    { onBuilt: svc => this.injectRefs(svc) },
  )

  /** 把元素上的响应式属性整理成机器入参；通知回调指向元素自己的派发方法。 */
  private machineProps(): Partial<GraphChartSchema['props']> {
    return {
      nodes: this.nodes,
      links: this.links,
      layout: this.layout,
      root: this.root,
      directed: this.directed,
      draggableNodes: this.draggableNodes,
      zoom: this.zoom,
      view: this.view,
      defaultView: this.defaultView,
      onViewChange: this.notifyView,
      format: this.format,
      hiddenSeries: this.hiddenSeries,
      defaultHiddenSeries: this.defaultHiddenSeries,
      activeKey: this.activeKey,
      loading: this.loading,
      animated: this.animated,
      locale: this.locale,
      translations: this.translations,
      onHiddenSeriesChange: this.notifyHidden,
      onActiveKeyChange: this.notifyKey,
      onDatumActive: this.notifyActive,
      onDatumPress: this.notifyPress,
    }
  }

  // onBuilt 在 ctrl 构造期就跑；取值口惰性读，角色节点要等首次 updated 才发现得到
  private injectRefs(svc: Service<GraphChartSchema>): void {
    svc.refs.set('getRootEl', () => this.getPart('root'))
    svc.refs.set('getViewportEl', () => this.getPart('viewport'))
  }

  /** 连接层的产出：下面这些只读口都从这里取，机器尚未建立时为 null。 */
  private api(): GraphChartApi | null {
    return this.ctrl.service ? connectGraphChart(this.ctrl.service, wcNormalize) : null
  }

  /** 图例项：一个分组一项，带色槽与显隐；自行铺图例时照它生成节点。 */
  get legendItems(): readonly GraphLegendItem[] {
    return this.api()?.legendItems ?? []
  }

  /** 激活的节点（悬停或聚焦）；没有时为 null。 */
  get active(): ChartDatumDetails | null {
    return this.api()?.active ?? null
  }

  /** 提示框的缺省内容模型；收起时为 null。 */
  get tooltip(): GraphTooltipModel | null {
    return this.api()?.tooltip ?? null
  }

  /** 没有可画的数据。 */
  get empty(): boolean {
    return this.api()?.empty ?? true
  }

  /** 数据表模型：与根里视觉隐藏的那张表同一份，要可见的表格视图时交给表格组件。 */
  get table(): GraphChartApi['table'] {
    return this.api()?.table ?? { columns: [], rows: [] }
  }

  /** 此刻隐藏的分组。hiddenSeries 是作者递进来的受控值，非受控时读这里。 */
  get currentHiddenSeries(): string[] {
    return this.api()?.hiddenSeries ?? []
  }

  /** 此刻激活的键。activeKey 是作者递进来的受控值，非受控时读这里。 */
  get currentActiveKey(): ChartKey | null {
    return this.api()?.activeKey ?? null
  }

  /** 切换某个分组的显隐，与点图例项同一条路。 */
  toggleSeries(id: string): void {
    this.api()?.toggleSeries(id)
  }

  /** 画布此刻的平移缩放。view 是作者递进来的受控值，非受控时读这里。 */
  get currentView(): GraphView {
    return this.api()?.view ?? { k: 1, x: 0, y: 0 }
  }

  /** 按倍数缩放，锚点缺省是绘图区中心；zoom 关掉时不动。 */
  zoomBy(factor: number, at?: { x: number, y: number }): void {
    this.api()?.zoomBy(factor, at)
  }

  /** 回到不缩放、不平移。 */
  resetView(): void {
    this.api()?.resetView()
  }

  /** 移动键盘锚点：只改锚点，不移动 DOM 焦点，也不派发事件。 */
  setFocusedDatum(ref: { seriesId: string, index: number } | null): void {
    this.api()?.setFocusedDatum(ref)
  }

  /** 生成节点的 key 表。 */
  readonly #keys: KeyedChildren = new WeakMap()
  /** 上一次写进提示框与数据表的内容：没变就不重建。 */
  #tooltipKey = ''
  readonly #a11y = new ChartA11yPainter()

  /** 每轮渲染：按 connect 的属性写回各部件，再补图例、绘图区、提示框、空态与读屏摘要。 */
  protected wire(): void {
    const api = connectGraphChart(this.ctrl.service, wcNormalize)
    const root = this.put('root', api.getRootProps())
    this.put('caption', api.getCaptionProps())
    this.put('viewport', api.getViewportProps())

    const legend = this.put('legend', api.getLegendProps())
    // 图例部件在场才生成按钮
    if (legend)
      this.#paintLegend(legend, api)

    const plot = this.put('plot', api.getPlotProps())
    // 绘图区在场才画：数据层、前景层与焦点环叠成一组 SVG 标记
    if (plot)
      this.#paintMarks(plot, [...api.scene.layers.data, ...api.scene.layers.front, ...api.overlay.over], api)

    const tooltip = this.put('tooltip', api.getTooltipProps())
    // 提示框部件在场才补缺省内容
    if (tooltip)
      this.#paintTooltip(tooltip, api)

    const empty = this.put('empty', api.getEmptyProps())
    // 空态只在作者没写内容时补文字（取数中是「加载中」）
    if (empty && !hasAuthorContent(empty)) {
      const [own] = generatedChildren(empty)
      const span = own ?? empty.appendChild(createGeneratedElement(empty.ownerDocument, 'span'))
      // 文字没变就不写，免得无谓改 DOM
      if (span.textContent !== api.emptyText)
        span.textContent = api.emptyText
    }

    // 根在场才补读屏用的摘要与数据表
    if (root)
      this.#a11y.paint(root, api, this.spreader)
  }

  /** 场景标记画成 SVG 图元：createElementNS 建节点，SVG 图元挂在非 SVG 命名空间下不会显示。 */
  #paintMarks(parent: Element, marks: readonly ChartMark[], api: GraphChartApi): void {
    reconcile(parent, marks, this.#keys, mark => mark.key, (mark, reuse) => this.#paintMark(parent.ownerDocument, mark, reuse, api))
  }

  /** 画一个标记：同标签的旧节点直接复用，否则新建 SVG 元素，再写上属性。 */
  #paintMark(doc: Document, mark: ChartMark, reuse: Element | undefined, api: GraphChartApi): Element {
    const tag = api.markTag(mark)
    const node = reuse?.localName === tag ? reuse : doc.createElementNS(SVG_NS, tag)
    node.setAttribute(GEN_ATTR, '')
    this.spreader.spread(node as HTMLElement, api.getMarkProps(mark))
    // 分组标记递归画子标记；文字标记写入文字，文字没变就不重写
    if (mark.kind === 'group')
      this.#paintMarks(node, mark.children, api)
    else if (mark.kind === 'text' && node.textContent !== mark.text)
      node.textContent = mark.text
    return node
  }

  /** 图例项：一个分组一个按钮，色标与名字各一个 span。 */
  #paintLegend(legend: Element, api: GraphChartApi): void {
    const doc = legend.ownerDocument
    reconcile(legend, api.legendItems, this.#keys, item => item.id, (item, reuse) => {
      const button = reuse instanceof HTMLButtonElement ? reuse : createGeneratedElement(doc, 'button')
      // 新建的按钮补上色标与名字两个 span，复用的已经有了
      if (!reuse)
        button.append(doc.createElement('span'), doc.createElement('span'))
      const [swatch, label] = Array.from(button.children) as HTMLElement[]
      this.spreader.spread(button, api.getLegendItemProps(item))
      this.spreader.spread(swatch!, api.getLegendSwatchProps(item))
      this.spreader.spread(label!, api.getLegendLabelProps(item))
      // 名字没变就不重写
      if (label!.textContent !== item.name)
        label!.textContent = item.name
      return button
    })
  }

  /** 提示框留空时写缺省内容：头部是节点名，下面是数值与连线数；激活的节点换了就重写。 */
  #paintTooltip(tooltip: HTMLElement, api: GraphChartApi): void {
    // 作者自己写了提示框内容：库不覆盖
    if (hasAuthorContent(tooltip))
      return
    const model = api.tooltip
    const key = model ? JSON.stringify([model.header, api.active?.key ?? null, model.rows.map(row => [row.key, row.value, row.name])]) : ''
    // 内容键没变，且「有没有生成内容」与「有没有激活的节点」一致：不用重画
    if (key === this.#tooltipKey && (generatedChildren(tooltip).length > 0) === (model != null))
      return
    this.#tooltipKey = key
    // 先清掉上一轮生成的节点，作者的节点不动
    for (const node of generatedChildren(tooltip)) node.remove()
    // 没有激活的节点：清完即止，不再重建
    if (!model)
      return
    const doc = tooltip.ownerDocument
    const header = createGeneratedElement(doc, 'div')
    this.spreader.spread(header, api.getTooltipHeaderProps())
    header.textContent = model.header
    const rows = model.rows.map((row) => {
      const line = createGeneratedElement(doc, 'div')
      this.spreader.spread(line, api.getTooltipRowProps(row))
      const value = doc.createElement('span')
      this.spreader.spread(value, api.getTooltipValueProps(row))
      value.textContent = row.value
      const name = doc.createElement('span')
      this.spreader.spread(name, api.getTooltipNameProps(row))
      name.textContent = row.name
      line.append(value, name)
      return line
    })
    tooltip.append(header, ...rows)
  }
}
