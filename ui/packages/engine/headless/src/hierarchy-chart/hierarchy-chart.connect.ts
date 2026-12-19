/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { Mark, Scene, TextMark } from '@xihan-ui/viz'
import type { ChartDatumRef } from '../shared/chart'
import type { HierarchyActive } from './hierarchy-chart.logic'
import type { HierarchyTreeNode } from './hierarchy-chart.model'
import type { HierarchyChartApi, HierarchyChartSchema } from './hierarchy-chart.schema'
import type { HierarchyLegendScale, HierarchyMarkTag, HierarchyPathItem, HierarchyTooltipRow } from './hierarchy-chart.types'
import { contains, createPressTracker, dataAttr, hasCommandModifier, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { createScene } from '@xihan-ui/viz'
import { chartMarkPath, chartPlotNameAttrs, chartSequentialStop, placeChartTooltip, retainChartTooltip } from '../shared/chart'
import { hierarchyChartAnatomy } from './hierarchy-chart.anatomy'
import {
  hierarchyActive,
  hierarchyDetails,
  hierarchyFirstRef,
  hierarchyHitTest,
  hierarchyInHole,
  hierarchyLegendScales,
  hierarchyLevelMax,
  hierarchyMarkKey,
  hierarchyModelOf,
  hierarchyNavTarget,
  hierarchyOverlay,
  hierarchyPath,
  hierarchyRefOf,
  hierarchyTooltip,
  hierarchyTranslations,
  hierarchyVisible,
} from './hierarchy-chart.logic'

const parts = hierarchyChartAnatomy.build()

/** 尚未测量时的空场景：绘图区只输出空的 svg。 */
const EMPTY_SCENE: Scene = createScene({ version: 0, layers: {}, bounds: { x: 0, y: 0, width: 0, height: 0 } })

/** 文字基线的写法：场景里是 top / middle / bottom，SVG 的 dominant-baseline 各有对应。 */
const BASELINE = { top: 'hanging', middle: 'central', bottom: 'text-after-edge', alphabetic: 'alphabetic' } as const

/** 按键 → 树上的走法；带修饰键的按键不归绘图区。 */
const NAV_KEYS: Readonly<Record<string, 'next' | 'prev' | 'child' | 'parent' | 'first' | 'last'>> = {
  ArrowRight: 'next',
  ArrowLeft: 'prev',
  ArrowDown: 'child',
  ArrowUp: 'parent',
  Home: 'first',
  End: 'last',
}

/** 标记画成什么元素：分组是 g，文字是 text，其余几何一律是 path。 */
export function hierarchyMarkTag(mark: Mark): HierarchyMarkTag {
  return mark.kind === 'group' ? 'g' : mark.kind === 'text' ? 'text' : 'path'
}

/** 把机器状态与整条管线的结果翻译成各部件的属性与事件：先算当前根、激活节点、提示框与下钻路径，再给出各部件的 props。 */
export function connectHierarchyChart<T extends PropTypes>(
  service: Service<HierarchyChartSchema>,
  normalize: NormalizeProps<T>,
): HierarchyChartApi<T> {
  const { context, prop, send, scope } = service
  const ids = scope.ids('hierarchy-chart', 'caption', 'summary', 'plot')
  const model = hierarchyModelOf(service)
  const translations = hierarchyTranslations(prop('translations'))
  const size = context.get('size')
  const measured = size != null && model.scene != null
  // 过渡中画正在显示的那一帧；拾取、焦点与提示框仍按目标场景算
  const frame = context.get('frame')
  const scene = frame?.scene ?? model.scene?.scene ?? EMPTY_SCENE
  const invalid = model.issues.length > 0
  const empty = !invalid && model.derived.visible.length === 0
  const current = model.derived.current
  const rootKey = context.get('rootKey') ?? null

  const focused = context.get('focused')
  const focusWithin = context.get('focusWithin')
  const anchor = hierarchyVisible(model, focused) ? focused : hierarchyFirstRef(model)
  const anchorKey = anchor ? hierarchyMarkKey(model, anchor) : null

  const active: HierarchyActive | null = hierarchyActive(model, {
    hover: context.get('hover'),
    focused,
    focusWithin,
    dismissed: context.get('dismissed'),
    activeKey: context.get('activeKey'),
  })
  const details = active ? hierarchyDetails(model, active.ref) : null
  const tooltip = hierarchyTooltip(model, active, translations)
  const overlay = hierarchyOverlay(model, focusWithin && focused != null ? { ref: focused, ring: context.get('focusVisible') } : null)
  const path = hierarchyPath(model)
  const activeNode = active ? model.spec.byKey.get(active.ref.seriesId) : undefined
  // 指着一个节点时，与它不在同一条祖孙链上的节点淡出
  const related = new Set<HierarchyTreeNode>()
  // 有激活节点：它的祖先与子孙算相关，其余节点会被淡出
  if (activeNode) {
    activeNode.ancestors().forEach(n => related.add(n))
    activeNode.descendants().forEach(n => related.add(n))
  }
  // 按值着色：同一层里按最大值归一，色阶只用从 30% 起的一段；图例每层一条色阶
  const levelMax = hierarchyLevelMax(model)
  const legendScales = invalid ? [] : hierarchyLegendScales(model, translations, levelMax)
  // 节点的颜色：按值着色取同层归一后的色阶位置，否则取分支色槽或统一色槽
  const toneOf = (node: HierarchyTreeNode): Record<string, unknown> => {
    // 按值着色：值占同层最大值的比例定位置；同层全是 0 时取色阶起点
    if (model.colorBy === 'value') {
      const max = levelMax.get(node.depth) ?? 0
      const stop = chartSequentialStop(0.3 + 0.7 * (max > 0 ? (node.value ?? 0) / max : 0))
      return { 'data-stop': stop.seg, 'style': { '--xh-_chart-p': stop.p } }
    }
    const slot = model.colorBy === 'uniform' ? 1 : model.spec.meta.get(node)?.slot
    return { 'data-xh-chart-slot': slot == null ? undefined : String(slot) }
  }

  /** 提示框的落点：指针触发时取指针位置，键盘与联动取节点的锚点。 */
  const tip = ((): ReturnType<typeof placeChartTooltip> | null => {
    // 没有激活的节点或还没量出绘图区尺寸：没有落点
    if (!details || !size)
      return null
    const hover = context.get('hover')
    const point = active?.source === 'pointer' && hover ? { x: hover.x, y: hover.y } : details.point
    return placeChartTooltip(point, size, context.get('offset'))
  })()

  /** 指针在绘图区里的坐标：按绘图区的实际显示尺寸换算，祖先有缩放时也对得上。 */
  const pointerAt = (event: PointerEvent | MouseEvent): { x: number, y: number } | null => {
    const el = event.currentTarget as Element | null
    // 事件目标不在或还没量出尺寸：换算不了
    if (!el || !size)
      return null
    const rect = el.getBoundingClientRect()
    // 绘图区被隐藏（宽高为 0）：换算不了
    if (rect.width === 0 || rect.height === 0)
      return null
    return {
      x: (event.clientX - rect.left) * (size.width / rect.width),
      y: (event.clientY - rect.top) * (size.height / rect.height),
    }
  }

  const focusTo = (ref: ChartDatumRef, visible: boolean, focus: boolean): void => {
    send({ type: 'DATUM.FOCUS', ref, key: ref.seriesId, focus, visible })
  }

  /** 下钻到一个有子节点的节点：键盘带过来时焦点落到它的第一个子节点上。 */
  const drillInto = (node: HierarchyTreeNode, moveFocus: boolean): void => {
    // 叶子没有可下钻的子节点
    if (!node.children)
      return
    send({ type: 'ROOT.SET', key: model.spec.meta.get(node)!.key })
    // 键盘下钻：焦点落到第一个子节点上
    if (moveFocus)
      focusTo(hierarchyRefOf(model, node.children[0]!), true, true)
  }
  /** 上钻一层：键盘带过来时焦点落回刚才的根上。 */
  const drillUp = (moveFocus: boolean): void => {
    // 已在最顶层：没有可上钻的
    if (!current?.parent)
      return
    const parent = current.parent
    // 上钻到最顶层时根键写 null
    send({ type: 'ROOT.SET', key: parent.parent ? model.spec.meta.get(parent)!.key : null })
    // 键盘上钻：焦点落回刚才的根上
    if (moveFocus)
      focusTo(hierarchyRefOf(model, current), true, true)
  }

  // 下钻路径的按下态借用图例按下的那一格：层级图没有图例，两者不会同时在场
  const pathHandlers = (item: HierarchyPathItem): Record<string, unknown> => {
    const press = createPressTracker({
      isPressed: () => context.get('legendPressed') === (item.key ?? ''),
      onChange: down => send({ type: 'LEGEND.PRESS', id: down ? item.key ?? '' : null }),
    })
    return {
      'data-pressed': dataAttr(context.get('legendPressed') === (item.key ?? '') && !item.current),
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
    }
  }

  // 取数中、还没有可画的节点：空态写「加载中」并转圈，不先报「没有数据」
  const loading = prop('loading') === true && empty

  // 提示框隐去时留着上一回露面的内容与落点，退场淡出途中不先变空、不跳回原点
  const shownTooltip = retainChartTooltip(service, tooltip, tip)

  return {
    model,
    scene,
    overlay,
    measured,
    empty,
    path,
    legendScales,
    rootKey,
    active: details,
    tooltip: shownTooltip.tooltip,
    summary: model.summary,
    table: model.table,
    emptyText: loading ? translations.loadingText : translations.emptyText,
    tableCaption: translations.tableCaption,
    activeKey: context.get('activeKey'),
    drillTo: key => send({ type: 'ROOT.SET', key }),
    drillUp: () => drillUp(false),
    setFocusedDatum: ref => send({ type: 'FOCUS.SET', ref }),
    markTag: hierarchyMarkTag,

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-xh-chart-part': 'root',
      // 规格不合法时不画：诊断通道报出原因，根上留一个可观察的状态
      'data-state': invalid ? 'error' : undefined,
      'data-loading': dataAttr(prop('loading') === true),
      'aria-busy': prop('loading') === true ? 'true' : undefined,
      'data-palette': model.colorBy === 'value' ? prop('palette') : undefined,
    }),

    getCaptionProps: () => normalize.element({
      ...parts.caption.attrs,
      'data-xh-chart-part': 'caption',
      'id': ids.caption,
    }),

    // 下钻路径：还在最顶层时收起；项归 Collection Item 的导航语境，与面包屑的链接同一身份
    getPathProps: () => normalize.element({
      ...parts.path.attrs,
      'aria-label': translations.pathLabel,
      'hidden': path.length < 2 || undefined,
    }),

    getPathItemProps: item => normalize.button({
      ...parts['path-item'].attrs,
      'type': 'button',
      'aria-current': item.current ? 'location' : undefined,
      'aria-disabled': item.current ? 'true' : undefined,
      'data-current': dataAttr(item.current),
      'data-xh-collection-item': '',
      'data-xh-collection-size': 'sm',
      'data-xh-collection-context': 'nav',
      'data-xh-collection-terminal': dataAttr(item.current),
      ...pathHandlers(item),
      // 当前这一项不响应；点其余祖先回到那一层
      'onClick': () => {
        if (!item.current)
          send({ type: 'ROOT.SET', key: item.key })
      },
    }),

    // 图例只给眼睛看：每个节点的可及名与数据表里都有它的值。没有色阶时收起
    getLegendProps: () => normalize.element({
      ...parts.legend.attrs,
      'data-xh-chart-part': 'legend',
      'aria-hidden': true,
      'hidden': legendScales.length === 0 || undefined,
    }),

    getLegendScaleProps: (scale: HierarchyLegendScale) => normalize.element({
      ...parts['legend-scale'].attrs,
      'data-level': scale.level,
    }),

    getLegendScaleNameProps: () => normalize.element({
      ...parts['legend-scale-name'].attrs,
    }),

    getLegendScaleBarProps: () => normalize.element({
      ...parts['legend-scale-bar'].attrs,
    }),

    getLegendScaleValueProps: edge => normalize.element({
      ...parts['legend-scale-value'].attrs,
      'data-edge': edge,
    }),

    getViewportProps: () => normalize.element({
      ...parts.viewport.attrs,
      'data-xh-chart-part': 'viewport',
    }),

    getPlotProps: () => normalize.element({
      ...parts.plot.attrs,
      'data-xh-chart-part': 'plot',
      'id': ids.plot,
      'role': 'tree',
      // 绘图区按树导航（方向键展开、收起），角色说明得留着「树」字，读屏才不会把操作提示一并盖掉
      'aria-roledescription': translations.chartRoleDescription,
      ...chartPlotNameAttrs(context.get('plotName'), ids.caption),
      'aria-describedby': ids.summary,
      // 节点自己占 Tab 位，绘图区不占
      'tabindex': -1,
      'width': size?.width,
      'height': size?.height,
      'viewBox': size ? `0 0 ${size.width} ${size.height}` : undefined,
      // 指针移动：命中某个节点就设为悬停，落在空白处清掉悬停
      'onPointerMove': (event: PointerEvent) => {
        const at = pointerAt(event)
        const hit = at ? hierarchyHitTest(model, at.x, at.y) : null
        // 没命中任何节点：确有悬停才清，免得空发事件
        if (!hit || !at) {
          if (context.get('hover') != null)
            send({ type: 'HOVER.CLEAR' })
          return
        }
        send({ type: 'HOVER', hover: { ref: hit, x: at.x, y: at.y }, key: hit.seriesId })
      },
      'onPointerLeave': () => send({ type: 'HOVER.CLEAR' }),
      // 指针被系统收走（拖拽、右键菜单）时也要收起，否则提示框会一直挂着
      'onPointerCancel': () => send({ type: 'HOVER.CLEAR' }),
      // 点有子节点的节点下钻、点叶子报告按下；旭日图点空洞上钻。
      // 指针正悬停着就取悬停的节点；触屏点按没有悬停（抬手时 pointerleave 先到），按点击的位置重新拾取
      'onClick': (event: MouseEvent) => {
        const at = pointerAt(event)
        // 旭日图点中间的空洞：上钻一层
        if (at && hierarchyInHole(model, at.x, at.y)) {
          drillUp(false)
          return
        }
        const ref = context.get('hover')?.ref ?? (at ? hierarchyHitTest(model, at.x, at.y) : null)
        const node = ref ? model.spec.byKey.get(ref.seriesId) : undefined
        // 没点在节点上：不处理
        if (!ref || !node)
          return
        // 有子节点的下钻
        if (node.children) {
          drillInto(node, false)
          return
        }
        // 叶子：报告按下，载荷与悬停详情同源
        const pressed = hierarchyDetails(model, ref)
        if (pressed)
          send({ type: 'PRESS', details: pressed })
      },
      // Escape 收起提示框；Enter 下钻或按下，Space 按下，Backspace 上钻，方向键等在树上走，其余键不管
      'onKeyDown': (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          // 不 preventDefault：外层浮层的关闭仍归它自己
          if (details)
            send({ type: 'DISMISS' })
          return
        }
        // 带命令修饰键的组合留给宿主
        if (hasCommandModifier(event))
          return
        const from = focused && focusWithin ? focused : anchor
        const node = from ? model.spec.byKey.get(from.seriesId) : undefined
        // Enter 下钻，叶子上报告按下；Space 总是报告按下
        if (event.key === 'Enter' || event.key === ' ') {
          // 没有可操作的节点
          if (!node || !from)
            return
          event.preventDefault()
          // Enter 且有子节点：下钻并把焦点带到第一个子节点；否则按叶子处理，报告按下
          if (event.key === 'Enter' && node.children) {
            drillInto(node, true)
            return
          }
          const own = hierarchyDetails(model, from)
          // 报告这一节点的按下
          if (own)
            send({ type: 'PRESS', details: own })
          return
        }
        if (event.key === 'Backspace') {
          // 已在最顶层：Backspace 留给宿主
          if (!current?.parent)
            return
          event.preventDefault()
          drillUp(true)
          return
        }
        const intent = NAV_KEYS[event.key]
        // 不归绘图区管的键绝不 preventDefault：页面滚动与读屏要用
        if (!intent || !from)
          return
        event.preventDefault()
        const next = hierarchyNavTarget(model, from, intent)
        // 到头了就原地不动
        if (next)
          focusTo(next, true, true)
      },
      // 焦点落到某个节点上：记下焦点，仅 :focus-visible 时才画焦点环；节点必须是看得见的
      'onFocusIn': (event: FocusEvent) => {
        const target = event.target as Element
        const visible = typeof target.matches === 'function' && target.matches(':focus-visible')
        const key = target.getAttribute('data-key')
        const node = key?.startsWith('node:') ? model.spec.byKey.get(key.slice('node:'.length)) : undefined
        if (node && model.derived.visibleSet.has(node))
          focusTo(hierarchyRefOf(model, node), visible, false)
      },
      // 焦点离开绘图区：通知机器收尾
      'onFocusOut': (event: FocusEvent) => {
        // 绘图区内部换焦点不算离场，提示框要跟着焦点继续显示
        if (contains(event.currentTarget as Element, event.relatedTarget as Node | null))
          return
        send({ type: 'PLOT.BLUR', settle: event.relatedTarget == null })
      },
    }),

    // 一个场景标记的属性：文字标记是节点名字，节点标记带树项语义与着色，其余（如焦点环）对读屏隐藏
    getMarkProps: (mark) => {
      const part = parts[mark.part as keyof typeof parts]
      // 焦点环由 Chart 家族配方画：投影家族部件名
      const base = part ? { ...part.attrs, 'data-xh-chart-part': mark.part === 'focus-ring' ? mark.part : undefined } : {}
      // 文字标记：位置与对齐取自场景，颜色按所属节点的层与着色方式
      if (mark.kind === 'text') {
        const text = mark as TextMark
        const node = model.spec.byKey.get(mark.key.slice('label:'.length))
        const geometry = node ? model.scene?.layout.byKey.get(model.spec.meta.get(node)!.key) : undefined
        return normalize.element({
          ...base,
          'x': text.x,
          'y': text.y,
          'text-anchor': text.anchor,
          'dominant-baseline': BASELINE[text.baseline],
          'opacity': mark.opacity,
          'aria-hidden': true,
          // 名字压在节点的颜色上：按层与着色方式取前景色
          'data-level': geometry ? String(Math.min(geometry.level, 4)) : undefined,
          ...(node ? toneOf(node) : {}),
          'data-dimmed': dataAttr(activeNode != null && node != null && !related.has(node)),
        })
      }
      const props: Record<string, unknown> = {
        ...base,
        d: chartMarkPath(mark),
        opacity: mark.opacity,
      }
      // 节点标记：着色、层号与树项语义
      if (mark.part === 'node') {
        const key = mark.datum?.seriesId
        const node = key == null ? undefined : model.spec.byKey.get(key)
        const geometry = key == null ? undefined : model.scene?.layout.byKey.get(key)
        // 对应节点还在树里：按节点着色并记层号；否则退回标记自带的色槽
        if (node) {
          Object.assign(props, toneOf(node))
          // 层按当前的根数：下钻之后看得见的第一层照样是满色
          props['data-level'] = String(Math.min(geometry?.level ?? node.depth, 4))
        }
        else if (mark.paint?.slot != null) {
          props['data-xh-chart-slot'] = String(mark.paint.slot)
        }
        // 正在退场或没有几何的节点：对读屏隐藏，不当作树项
        if (mark.exiting || !node || !geometry) {
          props['aria-hidden'] = true
        }
        else {
          const siblings = (node.parent?.children ?? [node]).filter(n => model.derived.visibleSet.has(n))
          const own = hierarchyDetails(model, mark.datum!)
          props.role = 'treeitem'
          props['aria-label'] = own ? translations.datumLabel(own) : undefined
          props['aria-level'] = geometry.level
          props['aria-setsize'] = siblings.length
          props['aria-posinset'] = siblings.indexOf(node) + 1
          // 有子节点：容器（子节点看得见）是展开的，到了可见层数的底是收起的，下钻才看得到
          props['aria-expanded'] = node.children ? (geometry.group ? 'true' : 'false') : undefined
          props['data-key'] = mark.key
          props.tabindex = mark.key === anchorKey ? 0 : -1
          props['data-dimmed'] = dataAttr(activeNode != null && !related.has(node))
        }
      }
      else {
        props['aria-hidden'] = true
      }
      return normalize.element(props)
    },

    // 提示框不进读屏：每个节点的可及名已经念全了名字、数值与占比，再念一遍是重复
    getTooltipProps: () => normalize.element({
      ...parts.tooltip.attrs,
      'data-xh-chart-part': 'tooltip',
      'aria-hidden': true,
      'data-state': tooltip ? 'visible' : 'hidden',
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

    getTooltipRowProps: () => normalize.element({
      ...parts['tooltip-row'].attrs,
      'data-xh-chart-part': 'tooltip-row',
    }),

    // 数值那一行的色标画成节点自己的颜色；两种占比不画色标
    getTooltipSwatchProps: (row: HierarchyTooltipRow) => normalize.element({
      ...parts['tooltip-swatch'].attrs,
      'data-xh-chart-part': 'tooltip-swatch',
      'hidden': row.key !== 'value' || !activeNode || undefined,
      ...(row.key === 'value' && activeNode ? toneOf(activeNode) : {}),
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
