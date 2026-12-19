/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { Mark, Scene, TextMark } from '@xihan-ui/viz'
import type { ChartDatumRef } from '../shared/chart'
import type { GraphActive, GraphNavIntent } from './graph-chart.logic'
import type { GraphChartApi, GraphChartSchema } from './graph-chart.schema'
import type { GraphLegendItem, GraphMarkTag, GraphTooltipRow, GraphView } from './graph-chart.types'
import { contains, dataAttr, hasCommandModifier, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { wheelPixels } from '@xihan-ui/pointer'
import { createScene } from '@xihan-ui/viz'
import { chartClickPointerType, chartLegendPressHandlers, chartMarkPath, chartPlotNameAttrs, moveChartLegendFocus, placeChartTooltip, retainChartTooltip } from '../shared/chart'
import { graphChartAnatomy } from './graph-chart.anatomy'
import {
  graphActive,
  graphDetails,
  graphFirstRef,
  graphHitTest,
  graphLogicalViewOf,
  graphMarkKey,
  graphModelOf,
  graphNavTarget,
  graphNodeOf,
  graphNodeRef,
  graphOverlay,
  graphTooltip,
  graphTranslations,
  graphViewOf,
} from './graph-chart.logic'

const parts = graphChartAnatomy.build()

/** 图例项：方向键在活 DOM 上按文档序走，值取 data-value（分组）。 */
const LEGEND_ITEMS = { scope: graphChartAnatomy.name, part: 'legend-item' }

/** 尚未测量时的空场景：绘图区只输出空的 svg。 */
const EMPTY_SCENE: Scene = createScene({ version: 0, layers: {}, bounds: { x: 0, y: 0, width: 0, height: 0 } })

/** 文字基线的写法：场景里是 top / middle / bottom，SVG 的 dominant-baseline 各有对应。 */
const BASELINE = { top: 'hanging', middle: 'central', bottom: 'text-after-edge', alphabetic: 'alphabetic' } as const

/** 按键 → 走法；绘图区不随 RTL 镜像。 */
const NAV_KEYS: Readonly<Record<string, GraphNavIntent>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'first',
  End: 'last',
}

/** 缩放的范围与每一步的倍数。 */
const ZOOM_MIN = 1
const ZOOM_MAX = 8
const ZOOM_STEP = 1.25
/** 滚轮缩放：每像素的指数速率；按行、按页滚动时换算成像素。 */
const WHEEL_ZOOM_RATE = 0.002

/** 标记画成什么元素：分组是 g，文字是 text，其余几何一律是 path。 */
export function graphMarkTag(mark: Mark): GraphMarkTag {
  return mark.kind === 'group' ? 'g' : mark.kind === 'text' ? 'text' : 'path'
}

/** 把机器状态与管线模型投成各部件的属性与交互处理，每次渲染重新调用。 */
export function connectGraphChart<T extends PropTypes>(
  service: Service<GraphChartSchema>,
  normalize: NormalizeProps<T>,
): GraphChartApi<T> {
  const { context, prop, send, scope, refs } = service
  const ids = scope.ids('graph-chart', 'caption', 'summary', 'plot')
  const model = graphModelOf(service)
  const translations = graphTranslations(prop('translations'))
  const size = context.get('size')
  const hidden = context.get('hiddenSeries')
  const measured = size != null && model.scene != null
  // 过渡中画正在显示的那一帧；拾取、焦点与提示框仍按目标场景算
  const frame = context.get('frame')
  const scene = frame?.scene ?? model.scene?.scene ?? EMPTY_SCENE
  const invalid = model.issues.length > 0
  const empty = !invalid && model.derived.nodes.length === 0
  const layout = model.scene?.layout
  // 逻辑视图：事件、data-zoomed 与下一档缩放按它算；画面视图（键盘缩放补间途中是半路那个）给拖动当起点
  const view: GraphView = graphLogicalViewOf(prop, context)
  const shown: GraphView = graphViewOf(prop, context)
  const drag = context.get('drag')
  const zoomable = prop('zoom') === true
  const draggable = model.layout === 'force' && prop('draggableNodes') !== false

  const focused = context.get('focused')
  const focusWithin = context.get('focusWithin')
  const anchor = graphNodeOf(model, focused) ? focused : graphFirstRef(model)
  const anchorKey = anchor ? graphMarkKey(model, anchor) : null

  const active: GraphActive | null = graphActive(model, {
    hover: context.get('hover'),
    focused,
    focusWithin,
    dismissed: context.get('dismissed'),
    activeKey: context.get('activeKey'),
  })
  const details = active ? graphDetails(model, active.ref) : null
  const tooltip = graphTooltip(model, active, translations)
  const overlay = graphOverlay(model, focusWithin && focused != null ? { ref: focused, ring: context.get('focusVisible') } : null)

  // 强调：指着一个节点时它、它的邻居与连着它的线留着，线换成它的颜色；悬停图例项时那一组的节点与连着它们的线留着。其余淡出
  const legendHover = context.get('legendHover')
  const activeNode = active ? graphNodeOf(model, active.ref) : undefined
  const keptNodes = new Set<string>()
  const keptLinks = new Set<number>()
  // 指着一个节点：保留它、与它相连的线，以及这些线另一端的节点
  if (activeNode) {
    keptNodes.add(activeNode.node.id)
    // 找出连着激活节点的线
    for (const l of model.derived.links) {
      if (l.source === activeNode.node.id || l.target === activeNode.node.id) {
        keptLinks.add(l.index)
        keptNodes.add(l.source)
        keptNodes.add(l.target)
      }
    }
  }
  else if (legendHover != null) {
    // 悬停着图例项：保留这一组的节点
    for (const n of model.derived.nodes) {
      if (n.group === legendHover)
        keptNodes.add(n.id)
    }
    // 以及至少一端在这一组里的连线
    for (const l of model.derived.links) {
      if (keptNodes.has(l.source) || keptNodes.has(l.target))
        keptLinks.add(l.index)
    }
  }
  const emphasis = activeNode != null || legendHover != null

  const legendItems: GraphLegendItem[] = model.spec.groups.map(g => ({ id: g.id, name: g.id, slot: g.slot, hidden: hidden.includes(g.id) }))
  const legendAnchor = legendItems.some(item => item.id === context.get('legendFocus'))
    ? context.get('legendFocus')
    : legendItems[0]?.id ?? null

  /** 提示框的落点：指针触发时取指针位置，键盘与联动取节点中心。 */
  const tip = ((): ReturnType<typeof placeChartTooltip> | null => {
    // 没有激活的节点、还没量过尺寸，或正在拖动：不给提示框落点
    if (!details || !size || drag)
      return null
    const hover = context.get('hover')
    const point = active?.source === 'pointer' && hover ? { x: hover.x, y: hover.y } : details.point
    return placeChartTooltip(point, size, context.get('offset'))
  })()

  /** 指针在绘图区里的坐标：按绘图区的实际显示尺寸换算，祖先有缩放时也对得上。 */
  const pointerAt = (event: PointerEvent | MouseEvent): { x: number, y: number } | null => {
    const el = event.currentTarget as Element | null
    // 取不到当前元素，或还没量过尺寸：换算不了
    if (!el || !size)
      return null
    const rect = el.getBoundingClientRect()
    // 绘图区被隐藏（宽或高为 0）：没法按比例换算
    if (rect.width === 0 || rect.height === 0)
      return null
    return {
      x: (event.clientX - rect.left) * (size.width / rect.width),
      y: (event.clientY - rect.top) * (size.height / rect.height),
    }
  }

  /** 把焦点锚点移到某节点；visible 决定画不画焦点环，focus 为 true 时机器还要把真实焦点移过去。 */
  const focusTo = (ref: ChartDatumRef, visible: boolean, focus: boolean): void => {
    const g = graphNodeOf(model, ref)
    // 节点已不在图里：不移动
    if (g)
      send({ type: 'DATUM.FOCUS', ref, key: g.node.id, focus, visible })
  }

  /**
   * 缩放一档，锚点下的内容不动；回到 1 倍时平移归零。
   * at 给了是跟手的滚轮（以指针为中心、当场落定），没给是键盘（以绘图区中心、补间过去）。
   */
  const zoomBy = (factor: number, at?: { x: number, y: number }): void => {
    // 没开缩放或还没量过尺寸：不缩放
    if (!zoomable || !size)
      return
    const k = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, view.k * factor))
    // 倍数已到上下限、没有变化：不发事件
    if (k === view.k)
      return
    // 滚轮以指针为锚点，键盘以绘图区中心为锚点
    const p = at ?? { x: size.width / 2, y: size.height / 2 }
    // 回到最小倍数时平移归零，否则让锚点下的内容不动
    const next = k === ZOOM_MIN ? { k, x: 0, y: 0 } : { k, x: p.x - (p.x - view.x) * (k / view.k), y: p.y - (p.y - view.y) * (k / view.k) }
    // 滚轮跟手：当场落定（VIEW.SET）；键盘缩放走补间（VIEW.ANIMATE）
    send(at ? { type: 'VIEW.SET', view: next } : { type: 'VIEW.ANIMATE', view: next })
  }

  /** 图例项的按压反馈：按下记入 legendPressed，松开清掉；按着的那一项带 data-pressed。 */
  const legendHandlers = (item: GraphLegendItem): Record<string, unknown> => ({
    'data-pressed': dataAttr(context.get('legendPressed') === item.id),
    ...chartLegendPressHandlers(
      () => context.get('legendPressed') === item.id,
      down => send({ type: 'LEGEND.PRESS', id: down ? item.id : null }),
    ),
  })

  /** 结束拖动：只认开始拖动的那根指针，别的指针抬起不管。 */
  const endPointer = (event: PointerEvent): void => {
    if (drag && drag.pointerId === event.pointerId)
      send({ type: 'DRAG.END' })
  }

  // 取数中、还没有可画的数据：空态写「加载中」并转圈，不先报「没有数据」
  const loading = prop('loading') === true && empty

  // 提示框隐去时留着上一回露面的内容与落点，退场淡出途中不先变空、不跳回原点
  const shownTooltip = retainChartTooltip(service, tooltip, tip)

  return {
    model,
    scene,
    overlay,
    measured,
    empty,
    legendItems,
    active: details,
    tooltip: shownTooltip.tooltip,
    summary: model.summary,
    table: model.table,
    emptyText: loading ? translations.loadingText : translations.emptyText,
    tableCaption: translations.tableCaption,
    activeKey: context.get('activeKey'),
    hiddenSeries: hidden,
    view,
    toggleSeries: id => send({ type: 'LEGEND.TOGGLE', id }),
    zoomBy,
    resetView: () => send({ type: 'VIEW.SET', view: { k: 1, x: 0, y: 0 } }),
    setFocusedDatum: ref => send({ type: 'FOCUS.SET', ref }),
    markTag: graphMarkTag,

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-xh-chart-part': 'root',
      // 规格不合法时不画：诊断通道报出原因，根上留一个可观察的状态
      'data-state': invalid ? 'error' : undefined,
      'data-loading': dataAttr(prop('loading') === true),
      'aria-busy': prop('loading') === true ? 'true' : undefined,
    }),

    getCaptionProps: () => normalize.element({
      ...parts.caption.attrs,
      'data-xh-chart-part': 'caption',
      'id': ids.caption,
    }),

    // 图例是工具条：整体一个 Tab 位，左右键在项之间走；图例随文字方向镜像，左右跟随视觉次序
    getLegendProps: () => normalize.element({
      ...parts.legend.attrs,
      'data-xh-chart-part': 'legend',
      'role': 'toolbar',
      'aria-label': translations.legendLabel,
      // 没有分组或只有一组时颜色不区分任何东西，图例整条收起
      'hidden': legendItems.length < 2 || undefined,
      'onKeyDown': (event: KeyboardEvent) => moveChartLegendFocus(event, LEGEND_ITEMS, legendAnchor, id => send({ type: 'LEGEND.FOCUS', id, focus: true })),
    }),

    // 图例项是开关：开是常态，按下切换这一组的显隐；按 Action Control 的 text profile、ghost、xs 档接家族
    getLegendItemProps: item => normalize.button({
      ...parts['legend-item'].attrs,
      'data-xh-chart-part': 'legend-item',
      'type': 'button',
      'aria-pressed': item.hidden ? 'false' : 'true',
      'tabindex': item.id === legendAnchor ? 0 : -1,
      'data-value': item.id,
      'data-xh-chart-slot': String(item.slot),
      'data-xh-chart-pattern': String(item.slot),
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-size': 'xs',
      ...legendHandlers(item),
      'onClick': () => send({ type: 'LEGEND.TOGGLE', id: item.id }),
      'onPointerEnter': () => send({ type: 'LEGEND.HOVER', id: item.id }),
      'onPointerLeave': () => send({ type: 'LEGEND.HOVER', id: null }),
      'onFocus': () => send({ type: 'LEGEND.FOCUS', id: item.id }),
    }),

    // 色标只给眼睛看：名字由项里的文字承担
    getLegendSwatchProps: () => normalize.element({
      ...parts['legend-swatch'].attrs,
      'data-xh-chart-part': 'legend-swatch',
      'aria-hidden': true,
    }),

    getLegendLabelProps: () => normalize.element({
      ...parts['legend-label'].attrs,
    }),

    getViewportProps: () => normalize.element({
      ...parts.viewport.attrs,
      'data-xh-chart-part': 'viewport',
    }),

    getPlotProps: () => normalize.element({
      ...parts.plot.attrs,
      'data-xh-chart-part': 'plot',
      'id': ids.plot,
      'role': 'graphics-document',
      'aria-roledescription': translations.chartRoleDescription,
      ...chartPlotNameAttrs(context.get('plotName'), ids.caption),
      'aria-describedby': ids.summary,
      // 节点自己占 Tab 位，绘图区不占
      'tabindex': -1,
      'width': size?.width,
      'height': size?.height,
      'viewBox': size ? `0 0 ${size.width} ${size.height}` : undefined,
      'data-draggable': dataAttr(draggable),
      'data-dragging': dataAttr(drag != null),
      'data-zoomed': dataAttr(view.k > 1),
      // 滚轮：Ctrl / ⌘ + 滚轮以指针为中心缩放
      'onWheel': (event: WheelEvent) => {
        // 滚轮只在按住 Ctrl（⌘）时缩放：不按时让页面照常滚动
        if (!zoomable || !(event.ctrlKey || event.metaKey))
          return
        const at = pointerAt(event)
        // 指针坐标换算不出来：忽略这次滚轮
        if (!at)
          return
        event.preventDefault()
        // 滚轮向上（位移为负）放大，向下缩小，按位移量指数缩放
        const delta = wheelPixels(event).y
        zoomBy(Math.exp(-delta * WHEEL_ZOOM_RATE), at)
      },
      // 左键按下：点在可拖动节点上就开始拖节点；点在空白且已放大就开始平移画布
      'onPointerDown': (event: PointerEvent) => {
        // 不是左键，或还没排好版：不处理
        if (event.button !== 0 || !layout)
          return
        // 新的一次按下：上一次拖动留下的标记作废
        refs.set('dragMoved', false)
        const at = pointerAt(event)
        // 坐标换算不出来：不处理
        if (!at)
          return
        const hit = graphHitTest(model, at.x, at.y, event.pointerType)
        const node = hit ? graphNodeOf(model, hit) : undefined
        const target = event.currentTarget as Element
        // 按在节点上且布局允许拖（仅力导向）：接管指针并开始拖节点
        if (node && draggable) {
          target.setPointerCapture?.(event.pointerId)
          send({ type: 'DRAG.START', drag: { pointerId: event.pointerId, id: node.node.id, from: at, view: shown }, at })
          return
        }
        // 空白处按下：放大过才能平移
        if (!node && zoomable && shown.k > 1) {
          // 拦下按下：拖动时不选中页面文字
          event.preventDefault()
          target.setPointerCapture?.(event.pointerId)
          send({ type: 'DRAG.START', drag: { pointerId: event.pointerId, id: null, from: at, view: shown }, at })
        }
      },
      'onPointerUp': endPointer,
      // 指针移动：正在拖动就移动节点或平移画布，否则按悬停处理
      'onPointerMove': (event: PointerEvent) => {
        const at = pointerAt(event)
        // 这根指针正是开始拖动的那根
        if (drag && drag.pointerId === event.pointerId) {
          // 坐标换算不出来：忽略
          if (!at)
            return
          // 拖的是节点：交给机器移动节点；否则是平移画布，从按下时的视图加上指针位移
          if (drag.id != null)
            send({ type: 'DRAG.MOVE', at })
          else
            send({ type: 'VIEW.SET', view: { k: drag.view.k, x: drag.view.x + at.x - drag.from.x, y: drag.view.y + at.y - drag.from.y } })
          return
        }
        const hit = at ? graphHitTest(model, at.x, at.y, event.pointerType) : null
        const node = hit ? graphNodeOf(model, hit) : undefined
        // 指针没落在任何节点上：已有悬停才清除
        if (!hit || !at || !node) {
          if (context.get('hover') != null)
            send({ type: 'HOVER.CLEAR' })
          return
        }
        send({ type: 'HOVER', hover: { ref: hit, x: at.x, y: at.y }, key: node.node.id })
      },
      'onPointerLeave': () => send({ type: 'HOVER.CLEAR' }),
      // 指针被系统收走（拖拽、右键菜单）时也要收起，否则提示框会一直挂着
      'onPointerCancel': (event: PointerEvent) => {
        endPointer(event)
        send({ type: 'HOVER.CLEAR' })
      },
      // 点击：指针正悬停着就取悬停的节点；触屏点按没有悬停，可拖的节点按下时也已清掉悬停，都按点击的位置重新拾取
      'onClick': (event: MouseEvent) => {
        // 拖动过节点或画布：松手后浏览器补派的 click 不算按下
        if (refs.get('dragMoved'))
          return
        const at = pointerAt(event)
        const ref = context.get('hover')?.ref ?? (at ? graphHitTest(model, at.x, at.y, chartClickPointerType(event)) : null)
        const pressed = ref ? graphDetails(model, ref) : null
        // 点中的节点还在图里才报
        if (pressed)
          send({ type: 'PRESS', details: pressed })
      },
      // 键盘：Escape 收起提示；+ / - / 0 缩放；Enter / 空格按下节点；方向键与 Home / End 在节点间移动焦点
      'onKeyDown': (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          // 不 preventDefault：外层浮层的关闭仍归它自己
          if (details)
            send({ type: 'DISMISS' })
          return
        }
        // 带命令修饰键的组合不归绘图区管
        if (hasCommandModifier(event))
          return
        // 开了缩放：+ / = 放大，- / _ 缩小，0 回到原样
        if (zoomable && (event.key === '+' || event.key === '=' || event.key === '-' || event.key === '_' || event.key === '0')) {
          event.preventDefault()
          // 0：补间回到 1 倍
          if (event.key === '0')
            send({ type: 'VIEW.ANIMATE', view: { k: 1, x: 0, y: 0 } })
          else
            zoomBy(event.key === '-' || event.key === '_' ? 1 / ZOOM_STEP : ZOOM_STEP)
          return
        }
        const from = focused && focusWithin && graphNodeOf(model, focused) ? focused : anchor
        // Enter / 空格：按下当前聚焦的节点（没聚焦时取 Tab 锚点）；没有可按的节点就放行
        if (event.key === 'Enter' || event.key === ' ') {
          const own = from ? graphDetails(model, from) : null
          if (!own)
            return
          event.preventDefault()
          send({ type: 'PRESS', details: own })
          return
        }
        const intent = NAV_KEYS[event.key]
        // 不归绘图区管的键绝不 preventDefault：页面滚动与读屏要用
        if (!intent || !from)
          return
        event.preventDefault()
        const next = graphNavTarget(model, from, intent)
        // 该方向没有可去的节点：焦点原地不动
        if (next)
          focusTo(next, true, true)
      },
      // 焦点落到某个节点上：记为锚点，并按 :focus-visible 决定要不要画焦点环
      'onFocusIn': (event: FocusEvent) => {
        const target = event.target as Element
        const visible = typeof target.matches === 'function' && target.matches(':focus-visible')
        const key = target.getAttribute('data-key')
        const g = key?.startsWith('node:') ? layout?.byId.get(key.slice('node:'.length)) : undefined
        // 落点不是节点元素：不处理
        if (g)
          focusTo(graphNodeRef(g), visible, false)
      },
      // 焦点离开绘图区：收起提示与高亮
      'onFocusOut': (event: FocusEvent) => {
        // 绘图区内部换焦点不算离场，提示框要跟着焦点继续显示
        if (contains(event.currentTarget as Element, event.relatedTarget as Node | null))
          return
        send({ type: 'PLOT.BLUR', settle: event.relatedTarget == null })
      },
    }),

    // 把场景标记投成 SVG 属性：文字标记、连线与箭头、节点各一路，其余是装饰
    getMarkProps: (mark) => {
      const part = parts[mark.part as keyof typeof parts]
      // 焦点环由 Chart 家族配方画：投影家族部件名
      const base = part ? { ...part.attrs, 'data-xh-chart-part': mark.part === 'focus-ring' ? mark.part : undefined } : {}
      // 文字标记（节点名或连线文字）：只给眼睛看，强调时没被保留的一并淡出
      if (mark.kind === 'text') {
        const text = mark as TextMark
        // 连线上的字随它那条线淡出，节点名字随它的节点淡出
        const dimmed = mark.part === 'link-label'
          ? !keptLinks.has(Number(mark.key.slice('link-label:'.length)))
          : !keptNodes.has(mark.key.slice('label:'.length))
        return normalize.element({
          ...base,
          'x': text.x,
          'y': text.y,
          'text-anchor': text.anchor,
          'dominant-baseline': BASELINE[text.baseline],
          'opacity': mark.opacity,
          'aria-hidden': true,
          'data-dimmed': dataAttr(emphasis && dimmed),
        })
      }
      const props: Record<string, unknown> = {
        ...base,
        d: chartMarkPath(mark),
        opacity: mark.opacity,
      }
      // 连线与箭头：只是装饰，随强调高亮或淡出
      if (mark.part === 'link' || mark.part === 'arrow') {
        const index = mark.datum?.index ?? -1
        const g = layout?.links.find(l => l.link.index === index)
        const kept = keptLinks.has(index)
        props['aria-hidden'] = true
        // 指着一个节点时连着它的线换成它的颜色
        props['data-xh-chart-slot'] = kept && activeNode ? String(activeNode.node.slot) : undefined
        props['data-highlighted'] = dataAttr(kept)
        props['data-dimmed'] = dataAttr(emphasis && !kept)
        // 有权重时线宽按权重：写进私有槽，皮肤取它当描边宽
        if (mark.part === 'link' && g?.width != null)
          props.style = { '--xh-_graph-link-width': `${g.width}px` }
        return normalize.element(props)
      }
      // 节点：在场的有角色、可及名与 Tab 位
      if (mark.part === 'node') {
        const g = graphNodeOf(model, mark.datum)
        // 退场中的替身，或节点已不在布局里：对读屏隐藏、不可聚焦
        if (mark.exiting || !g) {
          props['aria-hidden'] = true
          props['data-xh-chart-slot'] = mark.paint?.slot == null ? undefined : String(mark.paint.slot)
          return normalize.element(props)
        }
        const own = graphDetails(model, graphNodeRef(g))
        props.role = 'graphics-symbol'
        props['aria-label'] = own ? translations.datumLabel(own) : undefined
        props['data-key'] = mark.key
        props.tabindex = mark.key === anchorKey ? 0 : -1
        props['data-xh-chart-slot'] = String(g.node.slot)
        props['data-dimmed'] = dataAttr(emphasis && !keptNodes.has(g.node.id))
        return normalize.element(props)
      }
      props['aria-hidden'] = true
      return normalize.element(props)
    },

    // 提示框不进读屏：节点的可及名已经念全了名字、数值与连线数
    getTooltipProps: () => normalize.element({
      ...parts.tooltip.attrs,
      'data-xh-chart-part': 'tooltip',
      'aria-hidden': true,
      'data-state': tooltip && tip ? 'visible' : 'hidden',
      // 落在锚点的哪个角：绘图区不随 RTL 镜像，左右是物理方向
      'data-placement': shownTooltip.tip ? `${shownTooltip.tip.block === 'above' ? 'top' : 'bottom'}-${shownTooltip.tip.side === 'end' ? 'right' : 'left'}` : undefined,
      // 量过才给这个键：给 undefined 会把作者写在提示框上的整条内联样式删掉
      ...(shownTooltip.tip == null
        ? {}
        : { style: { '--xh-_chart-tip-x': `${shownTooltip.tip.x}px`, '--xh-_chart-tip-y': `${shownTooltip.tip.y}px` } }),
    }),

    getTooltipHeaderProps: () => normalize.element({
      ...parts['tooltip-header'].attrs,
      'data-xh-chart-part': 'tooltip-header',
    }),

    getTooltipRowProps: (_row: GraphTooltipRow) => normalize.element({
      ...parts['tooltip-row'].attrs,
      'data-xh-chart-part': 'tooltip-row',
    }),

    getTooltipValueProps: () => normalize.element({
      ...parts['tooltip-value'].attrs,
      'data-xh-chart-part': 'tooltip-value',
    }),

    getTooltipNameProps: () => normalize.element({
      ...parts['tooltip-name'].attrs,
      'data-xh-chart-part': 'tooltip-name',
    }),

    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      'data-xh-chart-part': 'empty',
      'hidden': !empty || undefined,
      'data-state': loading ? 'loading' : undefined,
      // 取数中那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
    }),

    getSummaryProps: () => normalize.element({
      ...parts.summary.attrs,
      id: ids.summary,
      style: VISUALLY_HIDDEN_STYLE,
    }),

    getTableRegionProps: () => normalize.element({
      ...parts['table-region'].attrs,
      style: VISUALLY_HIDDEN_STYLE,
    }),

    getTableProps: () => normalize.element(parts.table.attrs),
  }
}
