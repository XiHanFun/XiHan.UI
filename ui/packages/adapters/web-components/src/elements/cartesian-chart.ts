/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type {
  CartesianAnnotation,
  CartesianAxis,
  CartesianBrush,
  CartesianBrushSelection,
  CartesianBrushSelectionChangeDetails,
  CartesianChartApi,
  CartesianChartSchema,
  CartesianChartTranslations,
  CartesianFollowChangeDetails,
  CartesianLegendItem,
  CartesianOrientation,
  CartesianRenderer,
  CartesianSeries,
  CartesianTooltipModel,
  CartesianTooltipOrder,
  CartesianTrigger,
  CartesianWindow,
  CartesianWindowChangeDetails,
  CartesianZoom,
  ChartActiveKeyChangeDetails,
  ChartDatumDetails,
  ChartHiddenSeriesChangeDetails,
  ChartKey,
  ChartMark,
  ChartPalette,
  ChartRow,
  ColumnSource,
} from '@xihan-ui/headless'
import type { KeyedChildren } from '../dom/generated-nodes'
import { cartesianChartAnatomy, cartesianChartMachine, cartesianChartMeta, connectCartesianChart } from '@xihan-ui/headless'
import { ChartA11yPainter } from '../dom/chart-a11y'
import { BOOLEAN_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { createGeneratedElement, GEN_ATTR, generatedChildren, hasAuthorContent, reconcile, SVG_NS } from '../dom/generated-nodes'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'
import { MachineController } from '../runtime/machine-controller'

/** 纹理定义在绘图区生成节点里的 key：标记的 key 都带前缀或是部件名，不会与它相同。 */
const DEFS_KEY = 'defs'

/** 画布模式下元素在绘图区前面生成的两个节点：垫层 svg 与画布。 */
const UNDERLAY = 'underlay'
const CANVAS = 'canvas'

// 属性缺席翻成 undefined，缺省值由机器与 connect 决定。

/**
 * `<xh-cartesian-chart>`：直角坐标图宿主，柱、折线与散点共用一根自变量轴与一根数值轴。
 *
 * 作者写外壳：root（`<figure>`）、caption、legend、viewport 与其中空的 `<svg data-xh-part="plot">`、tooltip，
 * 可选 empty。几何是从数据算出来的，作者写不出：网格、坐标轴、系列与前景层由本元素按场景生成进 plot，
 * 按标记的 key 复用节点，只写变化的属性；图例项与按值着色时的色阶生成进 legend；tooltip 留空时写入缺省内容，
 * 作者也可以自行填充（监听 `datum-active`），里面有作者写的节点时元素不碰它。
 * 摘要与数据表由元素追加在 root 末尾，视觉隐藏。
 * 数据层画在画布上时（renderer 解析为 canvas），元素在绘图区前面生成垫层 `<svg>`（网格、坐标轴、参考带、准线）
 * 与 `<canvas>`，作者不用写；切回 svg 时撤掉。
 *
 * 数据、系列、坐标轴与注释是对象，只走 JS property。
 *
 * @customElement xh-cartesian-chart
 * @attr {'vertical'|'horizontal'} orientation - 朝向，默认 vertical；horizontal 即条形图
 * @attr {'svg'|'canvas'|'auto'} renderer - 数据层画在哪，默认 auto：数据层逐个成节点的标记超过节点预算时改用画布
 * @attr {'axis'|'item'} trigger - 提示框汇报什么；默认含柱或折线时 axis（同一个键上的全部系列），只有散点时 item
 * @attr {'none'|'x'|'y'|'xy'} zoom - 缩放的方向，默认 none；开启后 Ctrl（⌘）滚轮、捏合、键盘 + / − 缩放，放大后拖动平移
 * @attr {'none'|'x'|'y'|'xy'} brush - 刷选的方向，默认 none；开启后在绘图区拖动即刷选，Shift + 方向键从锚点起扩展，Escape 清掉
 * @attr {'red'|'orange'|'amber'|'yellow'|'lime'|'green'|'teal'|'cyan'|'blue'|'indigo'|'purple'|'pink'|'gray'} palette - 顺序色阶的色板：按值着色的点与色阶图例换到这个色相上
 * @attr {boolean} totals - 堆叠柱的合计：每个堆叠组在最外端写出合计
 * @attr {'series'|'descending'|'ascending'} tooltip-order - 提示框里各系列的行序，默认 series（按图例次序）
 * @attr {boolean} follow - 缩放窗口跟随最新的数据（受控）：窗口右端贴着数据末端时，新数据到来窗口随之右移；未提供该属性即非受控
 * @attr {boolean} default-follow - 非受控时初始是否跟随，默认 true
 * @attr {boolean} loading - 数据重取中：保留上一帧、整体降低不透明度
 * @attr {boolean} animated - 播放过渡动画，默认开；`animated="false"` 时直接画终态
 * @attr {string} locale - 数字与日期的格式；未提供时按全局配置，再按宿主语言；内建文案的语言由 translations 决定
 * @attr {string} active-key - 激活的类目键（受控）；数值与日期键走 activeKey property
 * @fires hidden-series-change - 图例切换显隐；detail 为 `{ hiddenSeries: string[] }`
 * @fires active-key-change - 指针或键盘换了激活的键；detail 为 `{ activeKey }`，收起时为 null
 * @fires window-change - 滚轮、捏合、拖动、键盘或缩放条改了缩放窗口；detail 为 `{ window }`
 * @fires follow-change - 用户把窗口拖离或拖回数据末端，跟随的开关变了；detail 为 `{ follow }`
 * @fires brush-selection-change - 刷选范围变了（指针松手时一次，键盘每按一次）；detail 为 `{ selection, data }`
 * @fires datum-active - 悬停或聚焦到某个数据；detail 为数据详情，收起时为 null
 * @fires datum-press - 指针点击、Enter 或 Space 按在某个数据上；detail 为数据详情
 * @csspart root - `<figure>`，承载 orientation、loading 与错误状态
 * @csspart caption - `<figcaption>`，图表的可及名来源
 * @csspart legend - 图例工具条，项与色阶由元素生成
 * @csspart viewport - 尺寸观测的宿主
 * @csspart plot - 绘图区 `<svg>`，标记由元素生成
 * @csspart underlay - 画布模式下垫在画布之下的 `<svg>`，由元素生成
 * @csspart canvas - 画布模式下的数据层 `<canvas>`，由元素生成
 * @csspart zoom-slider - 缩放条外壳，轨道、窗口、两端的手柄与缩略线由元素生成
 * @csspart tooltip - 提示框，留空时由元素写入缺省内容
 * @csspart empty - 没有可画的数据时显示
 */
export class XhCartesianChartElement extends XhElement {
  static override partContract = {
    anatomy: cartesianChartAnatomy,
    meta: cartesianChartMeta,
    // plot 不是 <svg> 时 viewBox 会被小写成 viewbox 而静默失效，生成的图元也不显示
    tags: { plot: ['svg'] },
  }

  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    data: { attribute: false },
    series: { attribute: false },
    xAxis: { attribute: false },
    yAxis: { attribute: false },
    hiddenSeries: { attribute: false },
    defaultHiddenSeries: { attribute: false },
    activeKey: { converter: STRING_CONVERTER, attribute: 'active-key' },
    translations: { attribute: false },
    annotations: { attribute: false },
    window: { attribute: false },
    defaultWindow: { attribute: false },
    zoom: { converter: STRING_CONVERTER },
    follow: { converter: BOOLEAN_CONVERTER },
    defaultFollow: { converter: BOOLEAN_CONVERTER, attribute: 'default-follow' },
    brush: { converter: STRING_CONVERTER },
    brushSelection: { attribute: false },
    defaultBrushSelection: { attribute: false },
    orientation: { converter: STRING_CONVERTER },
    renderer: { converter: STRING_CONVERTER },
    trigger: { converter: STRING_CONVERTER },
    totals: { converter: BOOLEAN_CONVERTER },
    tooltipOrder: { converter: STRING_CONVERTER, attribute: 'tooltip-order' },
    palette: { converter: STRING_CONVERTER },
    loading: { converter: BOOLEAN_CONVERTER },
    animated: { converter: BOOLEAN_CONVERTER },
    locale: { converter: STRING_CONVERTER },
  }

  declare data?: readonly ChartRow[] | ColumnSource
  declare series?: readonly CartesianSeries[]
  declare xAxis?: CartesianAxis
  declare yAxis?: CartesianAxis
  declare hiddenSeries?: string[]
  declare defaultHiddenSeries?: string[]
  declare activeKey?: ChartKey | null
  declare translations?: Partial<CartesianChartTranslations>
  declare annotations?: readonly CartesianAnnotation[]
  declare window?: CartesianWindow
  declare defaultWindow?: CartesianWindow
  declare zoom?: CartesianZoom
  declare follow?: boolean
  declare defaultFollow?: boolean
  declare brush?: CartesianBrush
  declare brushSelection?: CartesianBrushSelection | null
  declare defaultBrushSelection?: CartesianBrushSelection | null
  declare orientation?: CartesianOrientation
  declare renderer?: CartesianRenderer
  declare trigger?: CartesianTrigger
  declare totals?: boolean
  declare tooltipOrder?: CartesianTooltipOrder
  declare palette?: ChartPalette
  declare loading?: boolean
  declare animated?: boolean
  declare locale?: string

  private readonly notifyHidden = (details: ChartHiddenSeriesChangeDetails): void => {
    emitEvent(this, 'hidden-series-change', details)
  }

  private readonly notifyKey = (details: ChartActiveKeyChangeDetails): void => {
    emitEvent(this, 'active-key-change', details)
  }

  private readonly notifyWindow = (details: CartesianWindowChangeDetails): void => {
    emitEvent(this, 'window-change', details)
  }

  private readonly notifyFollow = (details: CartesianFollowChangeDetails): void => {
    emitEvent(this, 'follow-change', details)
  }

  private readonly notifyBrush = (details: CartesianBrushSelectionChangeDetails): void => {
    emitEvent(this, 'brush-selection-change', details)
  }

  private readonly notifyActive = (details: ChartDatumDetails | null): void => {
    emitEvent(this, 'datum-active', details)
  }

  private readonly notifyPress = (details: ChartDatumDetails): void => {
    emitEvent(this, 'datum-press', details)
  }

  private readonly ctrl = new MachineController<CartesianChartSchema>(
    this,
    cartesianChartMachine,
    () => this.machineProps(),
    { onBuilt: svc => this.injectRefs(svc) },
  )

  /** 把元素上的属性与回调汇成机器的 props；每次宿主属性变化时重新取一遍。 */
  private machineProps(): Partial<CartesianChartSchema['props']> {
    return {
      data: this.data,
      series: this.series,
      xAxis: this.xAxis,
      yAxis: this.yAxis,
      orientation: this.orientation,
      renderer: this.renderer,
      trigger: this.trigger,
      totals: this.totals,
      tooltipOrder: this.tooltipOrder,
      palette: this.palette,
      annotations: this.annotations,
      zoom: this.zoom,
      window: this.window,
      defaultWindow: this.defaultWindow,
      follow: this.follow,
      defaultFollow: this.defaultFollow,
      brush: this.brush,
      brushSelection: this.brushSelection,
      defaultBrushSelection: this.defaultBrushSelection,
      hiddenSeries: this.hiddenSeries,
      defaultHiddenSeries: this.defaultHiddenSeries,
      activeKey: this.activeKey,
      loading: this.loading,
      animated: this.animated,
      locale: this.locale,
      translations: this.translations,
      onHiddenSeriesChange: this.notifyHidden,
      onActiveKeyChange: this.notifyKey,
      onWindowChange: this.notifyWindow,
      onFollowChange: this.notifyFollow,
      onBrushSelectionChange: this.notifyBrush,
      onDatumActive: this.notifyActive,
      onDatumPress: this.notifyPress,
    }
  }

  // onBuilt 在 ctrl 构造期就跑；取值口惰性读，角色节点要等首次 updated 才发现得到
  private injectRefs(svc: Service<CartesianChartSchema>): void {
    svc.refs.set('getRootEl', () => this.getPart('root'))
    svc.refs.set('getViewportEl', () => this.getPart('viewport'))
    svc.refs.set('getCanvasEl', () => this.#canvas)
  }

  /** 连接层的产出：下面这些只读口都从这里取，机器尚未建立时为 null。 */
  private api(): CartesianChartApi | null {
    return this.ctrl.service ? connectCartesianChart(this.ctrl.service, wcNormalize) : null
  }

  /** 图例项：一个系列一项，带色槽、语气、标记与显隐；自行铺图例时照它生成节点。 */
  get legendItems(): readonly CartesianLegendItem[] {
    return this.api()?.legendItems ?? []
  }

  /** 激活的数据（悬停或聚焦），axis 模式带同一个键上的全部系列；没有时为 null。 */
  get active(): ChartDatumDetails | null {
    return this.api()?.active ?? null
  }

  /** 提示框的缺省内容模型：头部与逐系列的行；收起时为 null。 */
  get tooltip(): CartesianTooltipModel | null {
    return this.api()?.tooltip ?? null
  }

  /** 没有可画的数据。 */
  get empty(): boolean {
    return this.api()?.empty ?? true
  }

  /** 数据表模型：与根里视觉隐藏的那张表同一份，要可见的表格视图时交给表格组件。 */
  get table(): CartesianChartApi['table'] {
    return this.api()?.table ?? { columns: [], rows: [] }
  }

  /** 此刻隐藏的系列。hiddenSeries 是作者递进来的受控值，非受控时读这里。 */
  get currentHiddenSeries(): string[] {
    return this.api()?.hiddenSeries ?? []
  }

  /** 数据层此刻画在哪：renderer 是作者递进来的写法，auto 解析的结果读这里。 */
  get currentRenderer(): 'svg' | 'canvas' {
    return this.api()?.renderer ?? 'svg'
  }

  /** 此刻激活的键。activeKey 是作者递进来的受控值，非受控时读这里。 */
  get currentActiveKey(): ChartKey | null {
    return this.api()?.activeKey ?? null
  }

  /** 切换某个系列的显隐，与点图例项同一条路。 */
  toggleSeries(id: string): void {
    this.api()?.toggleSeries(id)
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
  /** 画布模式下生成的画布；svg 模式为 null。 */
  #canvas: HTMLCanvasElement | null = null

  /** 接线：连接层的属性字典逐个写到作者声明的部件节点上，再按部件补生成的子节点；作者没写的部件跳过。 */
  protected wire(): void {
    const api = connectCartesianChart(this.ctrl.service, wcNormalize)
    const root = this.put('root', api.getRootProps())
    this.put('caption', api.getCaptionProps())
    this.put('viewport', api.getViewportProps())

    const legend = this.put('legend', api.getLegendProps())
    // 图例：生成按钮与色阶
    if (legend)
      this.#paintLegend(legend, api)

    const plot = this.put('plot', api.getPlotProps())
    // 绘图区：先按渲染器补画布相关的垫层，再画纹理定义与场景标记
    if (plot) {
      this.#paintLayers(plot, api)
      this.#paintPlot(plot, api.layers.plot, api)
    }

    const slider = this.put('zoom-slider', api.getZoomSliderProps())
    // 缩放条：生成轨道、窗口与手柄
    if (slider)
      this.#paintZoomSlider(slider, api)

    const tooltip = this.put('tooltip', api.getTooltipProps())
    // 提示框：作者没填内容时写缺省内容
    if (tooltip)
      this.#paintTooltip(tooltip, api)

    const empty = this.put('empty', api.getEmptyProps())
    // 空态：作者没填内容时写缺省文字
    if (empty)
      this.#paintOwnText(empty, api.emptyText)

    // 根上追加读屏摘要与数据表
    if (root)
      this.#a11y.paint(root, api, this.spreader)
  }

  /**
   * 画布模式：绘图区前面依次是垫层 svg 与画布，都是生成节点，与绘图区同一个父节点；svg 模式撤掉。
   * 画布的后备尺寸由机器按视口与 DPR 设，这里只写部件属性。
   */
  #paintLayers(plot: Element, api: CartesianChartApi): void {
    const parent = plot.parentElement
    // 绘图区还没挂进文档，没有可插入的位置
    if (!parent)
      return
    const doc = plot.ownerDocument
    const own = generatedChildren(parent).filter(node => node.getAttribute(GEN_ATTR) === UNDERLAY || node.getAttribute(GEN_ATTR) === CANVAS)
    // 非画布模式：撤掉之前生成的垫层与画布
    if (api.renderer !== 'canvas') {
      // 逐个撤掉生成的垫层与画布
      for (const node of own)
        node.remove()
      this.#canvas = null
      return
    }
    let underlay = own.find(node => node.getAttribute(GEN_ATTR) === UNDERLAY)
    let canvas = own.find(node => node.getAttribute(GEN_ATTR) === CANVAS) as HTMLCanvasElement | undefined
    // 垫层 svg 与画布缺哪个补哪个
    if (!underlay) {
      underlay = doc.createElementNS(SVG_NS, 'svg')
      underlay.setAttribute(GEN_ATTR, UNDERLAY)
    }
    if (!canvas) {
      canvas = doc.createElement('canvas')
      canvas.setAttribute(GEN_ATTR, CANVAS)
    }
    // 顺序不对（或刚建出来）就重新插到绘图区前面，保证垫层、画布、绘图区依次排列
    if (underlay.nextElementSibling !== canvas || canvas.nextElementSibling !== plot) {
      parent.insertBefore(underlay, plot)
      parent.insertBefore(canvas, plot)
    }
    this.spreader.spread(underlay as HTMLElement, api.getUnderlayProps())
    this.spreader.spread(canvas, api.getCanvasProps())
    this.#paintMarks(underlay, api.layers.underlay, api)
    this.#canvas = canvas
  }

  /** 绘图区：纹理定义排在最前，其后是场景标记；两者同一次排序，重画时一起复用。 */
  #paintPlot(plot: Element, marks: readonly ChartMark[], api: CartesianChartApi): void {
    reconcile<ChartMark | null>(plot, [null, ...marks], this.#keys, mark => mark?.key ?? DEFS_KEY, (mark, reuse) =>
      mark == null ? this.#paintDefs(plot.ownerDocument, reuse, api) : this.#paintMark(plot.ownerDocument, mark, reuse, api))
  }

  /** 场景标记画成 SVG 图元：createElementNS 建节点，SVG 图元挂在非 SVG 命名空间下不会显示。 */
  #paintMarks(parent: Element, marks: readonly ChartMark[], api: CartesianChartApi): void {
    reconcile(parent, marks, this.#keys, mark => mark.key, (mark, reuse) => this.#paintMark(parent.ownerDocument, mark, reuse, api))
  }

  /** 一个场景标记对应一个 SVG 图元：标签不同就重建，相同就复用旧节点；分组递归画子标记，文字标记写文字。 */
  #paintMark(doc: Document, mark: ChartMark, reuse: Element | undefined, api: CartesianChartApi): Element {
    const tag = api.markTag(mark)
    const node = reuse?.localName === tag ? reuse : doc.createElementNS(SVG_NS, tag)
    node.setAttribute(GEN_ATTR, '')
    this.spreader.spread(node as HTMLElement, api.getMarkProps(mark))
    // 分组画子标记；文字标记只在文字变了时才写，避免无谓的重排
    if (mark.kind === 'group')
      this.#paintMarks(node, mark.children, api)
    else if (mark.kind === 'text' && node.textContent !== mark.text)
      node.textContent = mark.text
    return node
  }

  /** 纹理定义：每种纹理一个 pattern、里面一条线。 */
  #paintDefs(doc: Document, reuse: Element | undefined, api: CartesianChartApi): Element {
    const defs = reuse?.localName === 'defs' ? reuse : doc.createElementNS(SVG_NS, 'defs')
    defs.setAttribute(GEN_ATTR, '')
    this.spreader.spread(defs as HTMLElement, api.getDefsProps())
    // 纹理之后是缩放后的裁剪区：窗外的系列与注释按它裁掉
    const entries: (CartesianChartApi['patterns'][number] | null)[] = [...api.patterns, ...(api.clip ? [null] : [])]
    reconcile(defs, entries, this.#keys, pattern => pattern?.id ?? 'clip', (pattern, old) => {
      // null 是裁剪区的占位：画 clipPath；其余是纹理
      if (!pattern)
        return this.#paintClip(doc, old, api)
      const node = old ?? doc.createElementNS(SVG_NS, 'pattern')
      node.setAttribute(GEN_ATTR, '')
      this.spreader.spread(node as HTMLElement, api.getPatternProps(pattern))
      let line = generatedChildren(node)[0]
      // 纹理里的那条线，第一次才建
      if (!line) {
        line = doc.createElementNS(SVG_NS, 'path')
        line.setAttribute(GEN_ATTR, '')
        node.append(line)
      }
      this.spreader.spread(line as HTMLElement, api.getPatternLineProps(pattern))
      return node
    })
    return defs
  }

  /** 裁剪区：一个 clipPath 里一个矩形。 */
  #paintClip(doc: Document, reuse: Element | undefined, api: CartesianChartApi): Element {
    const node = reuse?.localName === 'clipPath' ? reuse : doc.createElementNS(SVG_NS, 'clipPath')
    node.setAttribute(GEN_ATTR, '')
    this.spreader.spread(node as HTMLElement, api.getClipPathProps())
    let rect = generatedChildren(node)[0]
    // 裁剪矩形，第一次才建
    if (!rect) {
      rect = doc.createElementNS(SVG_NS, 'rect')
      rect.setAttribute(GEN_ATTR, '')
      node.append(rect)
    }
    this.spreader.spread(rect as HTMLElement, api.getClipRectProps())
    return node
  }

  /** 缩放条：轨道里一个窗口，窗口两端各一个手柄；作者只写外壳。 */
  #paintZoomSlider(slider: Element, api: CartesianChartApi): void {
    const doc = slider.ownerDocument
    let track = generatedChildren(slider)[0] as HTMLElement | undefined
    // 第一次接线才建轨道、窗口、手柄与缩略线，之后只刷新属性
    if (!track) {
      track = createGeneratedElement(doc, 'div')
      const win = createGeneratedElement(doc, 'div')
      win.append(createGeneratedElement(doc, 'span'), createGeneratedElement(doc, 'span'))
      // 缩略线跟在窗口后面：画在窗口的淡底之上、手柄之下；SVG 图元要在 SVG 命名空间里建
      const preview = doc.createElementNS(SVG_NS, 'svg')
      const line = doc.createElementNS(SVG_NS, 'path')
      preview.setAttribute(GEN_ATTR, '')
      line.setAttribute(GEN_ATTR, '')
      preview.append(line)
      track.append(win, preview)
      slider.append(track)
    }
    const [win, preview] = generatedChildren(track) as HTMLElement[]
    const [start, end] = generatedChildren(win!) as HTMLElement[]
    this.spreader.spread(track, api.getZoomTrackProps())
    this.spreader.spread(win!, api.getZoomWindowProps())
    this.spreader.spread(start!, api.getZoomHandleProps('start'))
    this.spreader.spread(end!, api.getZoomHandleProps('end'))
    this.spreader.spread(preview!, api.getZoomPreviewProps())
    this.spreader.spread(generatedChildren(preview!)[0] as HTMLElement, api.getZoomPreviewLineProps())
  }

  /** 图例项：一个系列一个按钮，色标与名字各一个 span；末尾是色阶，没有按值着色时收起，节点常在。 */
  #paintLegend(legend: Element, api: CartesianChartApi): void {
    const doc = legend.ownerDocument
    const entries: (CartesianLegendItem | null)[] = [...api.legendItems, null]
    reconcile(legend, entries, this.#keys, item => (item ? `item:${item.id}` : 'scale'), (item, reuse) => {
      // null 是末尾色阶的占位
      if (!item)
        return this.#paintLegendScale(reuse ?? createGeneratedElement(doc, 'div'), api)
      const button = reuse instanceof HTMLButtonElement ? reuse : createGeneratedElement(doc, 'button')
      // 新建的按钮补上色标与文字两个 span
      if (!reuse) {
        button.append(doc.createElement('span'), doc.createElement('span'))
      }
      const [marker, label] = Array.from(button.children) as HTMLElement[]
      this.spreader.spread(button, api.getLegendItemProps(item))
      this.spreader.spread(marker!, api.getLegendSwatchProps(item))
      this.spreader.spread(label!, api.getLegendLabelProps(item))
      // 文字没变就不写
      if (label!.textContent !== item.name)
        label!.textContent = item.name
      return button
    })
  }

  /** 色阶：名字、低端的值、渐变条、高端的值。 */
  #paintLegendScale(node: Element, api: CartesianChartApi): Element {
    const doc = node.ownerDocument
    this.spreader.spread(node as HTMLElement, api.getLegendScaleProps())
    const scale = api.legendScale
    // 没有按值着色：清空色阶内容，节点保留
    if (!scale) {
      node.replaceChildren()
      return node
    }
    // 节点不是四段（刚建出来）就补齐：名字、低端值、渐变条、高端值
    if (node.children.length !== 4)
      node.replaceChildren(...Array.from({ length: 4 }, () => doc.createElement('span')))
    const [name, min, bar, max] = Array.from(node.children) as HTMLElement[]
    this.spreader.spread(name!, api.getLegendScaleNameProps())
    this.spreader.spread(min!, api.getLegendScaleValueProps('min'))
    this.spreader.spread(bar!, api.getLegendScaleBarProps())
    this.spreader.spread(max!, api.getLegendScaleValueProps('max'))
    // 三段文字只在变化时才写
    for (const [el, text] of [[name!, scale.name], [min!, scale.min], [max!, scale.max]] as const) {
      // 文字没变就不写
      if (el.textContent !== text)
        el.textContent = text
    }
    return node
  }

  /** 提示框留空时写缺省内容：头部是自变量，每个系列一行（色标、数值、系列名）。 */
  #paintTooltip(tooltip: HTMLElement, api: CartesianChartApi): void {
    // 作者自己填了内容就归作者
    if (hasAuthorContent(tooltip))
      return
    const model = api.tooltip
    // 行上带着激活系列的标记，激活的系列换了也要重建
    const key = model ? JSON.stringify([model.header, api.active?.seriesId, model.rows.map(row => [row.seriesId, row.value, row.name, row.slot, row.tone])]) : ''
    // 提示内容与上次一样，且生成节点的有无与模型一致：不重建
    if (key === this.#tooltipKey && (generatedChildren(tooltip).length > 0) === (model != null))
      return
    this.#tooltipKey = key
    // 先清掉上次生成的节点
    for (const node of generatedChildren(tooltip)) node.remove()
    // 提示框收起（没有模型）：只清不建
    if (!model)
      return
    const doc = tooltip.ownerDocument
    const header = createGeneratedElement(doc, 'div')
    this.spreader.spread(header, api.getTooltipHeaderProps())
    header.textContent = model.header
    const rows = model.rows.map((row) => {
      const line = createGeneratedElement(doc, 'div')
      this.spreader.spread(line, api.getTooltipRowProps(row))
      const marker = doc.createElement('span')
      this.spreader.spread(marker, api.getTooltipSwatchProps(row))
      const value = doc.createElement('span')
      this.spreader.spread(value, api.getTooltipValueProps(row))
      value.textContent = row.value
      const name = doc.createElement('span')
      this.spreader.spread(name, api.getTooltipNameProps(row))
      name.textContent = row.name
      line.append(marker, value, name)
      return line
    })
    tooltip.append(header, ...rows)
  }

  /** 作者没写内容的部件里放一段缺省文字。 */
  #paintOwnText(host: HTMLElement, text: string): void {
    // 作者自己写了内容就归作者
    if (hasAuthorContent(host))
      return
    const [own] = generatedChildren(host)
    const span = own ?? host.appendChild(createGeneratedElement(host.ownerDocument, 'span'))
    // 文字没变就不写
    if (span.textContent !== text)
      span.textContent = text
  }
}
