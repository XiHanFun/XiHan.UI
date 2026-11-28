/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 日期选择器与日期范围选择器两个元素的共同底座：共用的 scope 与定位引擎、面板挂卸、
// 分段输入与内嵌日历的接线、浮层收尾与进出文档的生命周期。
// 它只收两个元素逐字相同的那几段：属性由 connect 算，元素自己解剖里的部件接哪个 getter、
// 浮层登记与自绘条照旧写在各自的元素文件里——门禁按元素文件逐个对账，挪进来就核不到了。
// 编排机、浮层控制器与 Portal 由子类给出，面板下标怎么解析经参数传入，底座不按组件名分支。

import type { IdGenerator, MachineSchema, PositionEnginePort } from '@xihan-ui/core'
import type { CalendarPickerApi, CalendarRangePickerApi, DateFieldSegmentProps, DatePickerFieldApi, DatePickerTimeUnit, DateSegmentType } from '@xihan-ui/headless'
import type { AnchoredPortalController } from './anchored-portal-controller'
import type { MachineController } from './machine-controller'
import type { OverlayController, OverlayRefs } from './overlay-controller'
import type { OverlayScrollbarsController } from './overlay-scrollbars-controller'
import { createCounterIdGenerator, createScope } from '@xihan-ui/core'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { LazyContent } from './lazy-content'
import { XhPortalHostElement } from './portal-host'

/** 面板下标的解析：作者写的 index 原文（已去空白，没写为 undefined）与退回的组内文档序。两个组件各给自己那份。 */
type DatePickerPanelIndexResolver = (raw: string | undefined, position: number) => number

/** 两个组件内嵌的日历：选择模型不同，接线用到的那些部件与派生值两边同形。 */
type DatePickerCalendarApi = CalendarPickerApi | CalendarRangePickerApi

/** 编排机要的 refs：配置、登记函数与 presence 之外，再交定位引擎与三个节点。 */
interface DatePickerRootRefs {
  set: OverlayRefs['set']
    & ((key: 'position', value: PositionEnginePort) => void)
    & ((key: 'getAnchorEl' | 'getFloatingEl' | 'getContentEl', value: () => HTMLElement | null) => void)
}

/** 一轮收尾要读的展开态：此刻开没开，以及按可见与否该不该挂面板。 */
interface DatePickerPresenceApi {
  open: boolean
  isContentMounted: (present: boolean) => boolean
}

/** 九个段位的名字，按段名声明时据此识别。 */
const SEGMENT_TYPES: readonly DateSegmentType[] = [
  'year',
  'quarter',
  'month',
  'week',
  'day',
  'hour',
  'minute',
  'second',
  'dayPeriod',
]

/**
 * 作者写在段位上的声明：`segment="quarter"` 按段名识别，否则按下标（默认退回组内文档序）。
 * 段名写错时视为未写，退回下标路径。
 */
function declaredSegment(el: HTMLElement, position: number, resolveIndex: DatePickerPanelIndexResolver): DateFieldSegmentProps {
  const raw = el.getAttribute('segment')?.trim()
  if (raw && (SEGMENT_TYPES as readonly string[]).includes(raw))
    return { segment: raw as DateSegmentType }
  return { index: declaredIndex(el, position, resolveIndex) }
}

const TIME_UNITS: readonly DatePickerTimeUnit[] = ['hour', 'minute', 'second', 'dayPeriod']

/** 时间列自报的单位；缺席或写错时按时列处理。 */
export function declaredTimeUnit(el: HTMLElement | null): DatePickerTimeUnit {
  const raw = el?.getAttribute('unit')?.trim()
  return raw && (TIME_UNITS as readonly string[]).includes(raw) ? raw as DatePickerTimeUnit : 'hour'
}

/** 取作者写在段位上的 index，缺席或写坏了退回组内文档序。 */
function declaredIndex(el: HTMLElement, position: number, resolveIndex: DatePickerPanelIndexResolver): number {
  const raw = el.getAttribute('index')
  return resolveIndex(raw == null ? undefined : raw.trim(), position)
}

/**
 * `<xh-date-picker>` 与 `<xh-date-range-picker>` 的共同底座。子类给出编排机、浮层控制器与 Portal，
 * 在自己的 wire() 里先接自己解剖里的部件，再调 wireSegments / wireCalendar 接分段输入与内嵌日历，
 * 最后调 syncPresence 收尾。
 */
export abstract class XhDatePickerBaseElement<Root extends MachineSchema> extends XhPortalHostElement {
  /** 两个子类都在 static properties 里声明了这两条；建闸门那一刻的展开态从它们读。 */
  declare open?: boolean
  declare defaultOpen?: boolean

  protected readonly idGen: IdGenerator = createCounterIdGenerator()
  // 编排机与内嵌的日历、分段输入共用一份 scope，part id 里带组件名故不相撞
  protected readonly pickerScope = createScope(() => this, this.idGen)
  protected readonly positionEngine: PositionEnginePort = createDeferredPositionEngine()

  /** 编排机的控制器：机器与 props 各组件不同，由子类建；离场时按它的状态节点决定收不收 content。 */
  protected abstract readonly rootCtrl: MachineController<Root>
  /** 浮层控制器由子类连同层登记一起建：层分支写在元素文件里，门禁才核得到壳记没记进去。 */
  protected abstract readonly overlay: OverlayController
  /** 把 positioner 搬进 Portal 的那份租约，由子类建：诊断里的组件名各不相同。 */
  protected abstract readonly portal: AnchoredPortalController

  /** content 里 `<template>` 写的面板按 headless 的挂卸判定克隆进来或撤走；没写模板的作者节点照旧常驻 */
  protected readonly lazyContent = new LazyContent({ stash: false })

  /** 时间格、小标题与 +N 标签这类节点上的文字是否归元素填，首次见到该节点时定。 */
  private readonly ownsText = new WeakMap<HTMLElement, boolean>()

  protected override externalPartRoots(): readonly HTMLElement[] {
    return this.portal.roots
  }

  // onBuilt 在 ctrl 构造期就跑，service 由参数传入。
  protected injectRefs(svc: { readonly refs: DatePickerRootRefs }): void {
    this.overlay.inject(svc.refs, (this.open ?? this.defaultOpen) ?? false)
    svc.refs.set('position', this.positionEngine)
    svc.refs.set('getAnchorEl', () => this.getPart('control'))
    svc.refs.set('getFloatingEl', () => this.getPart('positioner'))
    svc.refs.set('getContentEl', () => this.getPart('content'))
  }

  /** 提前发现一次角色节点：default-open 时焦点域在 hostConnected 当场要去 content 里找聚焦日那一格。 */
  override connectedCallback(): void {
    this.refreshParts()
    super.connectedCallback()
  }

  /** 打一个角色节点；作者没写就跳过。 */
  protected putPart(name: string, props: Record<string, unknown>): void {
    const el = this.getPart(name)
    if (el)
      this.spreader.spread(el, props)
  }

  /** 面板并排时这几层每页各写一份，产出与页无关，逐个打同一份 */
  protected putParts(name: string, props: Record<string, unknown>): void {
    for (const el of this.getParts(name))
      this.spreader.spread(el, props)
  }

  /** 填节点上的文字，归属只在第一次见到这个节点时定一次。 */
  protected fillText(el: HTMLElement, text: string): void {
    let owned = this.ownsText.get(el)
    if (owned === undefined) {
      owned = (el.textContent ?? '').trim() === ''
      this.ownsText.set(el, owned)
    }
    if (!owned || el.textContent === text)
      return
    el.textContent = text
  }

  /** 取 owner 子树内指定名字的角色节点。 */
  protected partsIn(owner: HTMLElement, name: string): HTMLElement[] {
    return this.getParts(name).filter(el => owner.contains(el))
  }

  /** 打一组段位：下标在组内从 0 数起，段位文字与收起态一并落。 */
  protected wireSegments(owner: HTMLElement, field: DatePickerFieldApi, resolveIndex: DatePickerPanelIndexResolver): void {
    // wire 跑在事件之前，换段时 data-scope/data-part 已在 DOM 上供现查
    this.partsIn(owner, 'segment').forEach((el, position) => {
      const declared = declaredSegment(el, position, resolveIndex)
      this.spreader.spread(el, field.getSegmentProps(declared))
      const state = field.segmentOf(declared)
      // 段位文字归元素写，比对后再赋值
      const text = state?.text ?? ''
      if (el.textContent !== text)
        el.textContent = text
      // 用内联 display 收起（作者层的 display 声明会盖过 [hidden]）
      this.setPartHidden(el, state == null)
    })
  }

  /** 内嵌日历的角色节点：行为取自本元素持有的那台日历机器。 */
  protected wireCalendar(calendar: DatePickerCalendarApi, resolveIndex: DatePickerPanelIndexResolver): void {
    this.putParts('header', calendar.getHeaderProps())
    // 四颗翻页钮：作者在按钮上写了名字时以作者的为准
    for (const [name, props] of [
      ['prev-year-trigger', calendar.getPrevYearTriggerProps()],
      ['prev-trigger', calendar.getPrevTriggerProps()],
      ['next-trigger', calendar.getNextTriggerProps()],
      ['next-year-trigger', calendar.getNextYearTriggerProps()],
    ] as const) {
      for (const el of this.getParts(name))
        this.spreader.spread(el, this.withAuthoredName(el, props))
    }
    // 面板逐个打：下标取作者写的 index，没写就按文档序（第 N 张就是第 N 个面板）
    this.getParts('heading').forEach((el, position) => {
      this.spreader.spread(el, calendar.getHeadingProps({ index: declaredIndex(el, position, resolveIndex) }))
    })
    // 标题里的年与月两个钮：属性由 connect 打，文字归元素填
    this.getParts('heading-year-trigger').forEach((el, position) => {
      const index = declaredIndex(el, position, resolveIndex)
      this.spreader.spread(el, calendar.getHeadingYearTriggerProps({ index }))
      const text = calendar.panels[index]?.headingYear ?? ''
      if (el.textContent !== text)
        el.textContent = text
    })
    this.getParts('heading-month-trigger').forEach((el, position) => {
      const index = declaredIndex(el, position, resolveIndex)
      this.spreader.spread(el, calendar.getHeadingMonthTriggerProps({ index }))
      const text = calendar.panels[index]?.headingMonth ?? ''
      if (el.textContent !== text)
        el.textContent = text
      // connect 已置 hidden，但作者若设了 display 就会盖过 UA 的 [hidden]{display:none}
      this.setPartHidden(el, !calendar.canZoomOutMonth)
    })
    this.getParts('grid').forEach((el, position) => {
      this.spreader.spread(el, calendar.getGridProps({ index: declaredIndex(el, position, resolveIndex) }))
    })
    this.putParts('grid-head', calendar.getGridHeadProps())
    this.putParts('grid-body', calendar.getGridBodyProps())

    // 表头行与日期行共用 role=row，一并打
    // 周序号格：身份取行首那天，文字由元素填
    for (const el of this.getParts('week-number')) {
      const value = el.getAttribute('value') ?? ''
      this.spreader.spread(el, calendar.getWeekNumberProps({ value }))
      // 文字归元素写，比对后再赋值（与段位那处同一套写法）
      const text = calendar.getWeekNumberText({ value })
      if (el.textContent !== text)
        el.textContent = text
    }

    for (const el of this.getParts('week-row'))
      this.spreader.spread(el, calendar.getWeekRowProps())

    // 列头身份取作者写的 value（列序 0-6）；漏写给 NaN，不写 aria-label
    for (const el of this.getParts('week-day')) {
      const raw = el.getAttribute('value')
      const index = raw == null || raw === '' ? Number.NaN : Number(raw)
      this.spreader.spread(el, calendar.getWeekDayProps({ value: index }))
    }

    // 日期格逐个打，身份取 cell 上的 value，格内 trigger 跟着同一份声明走
    const gridEls = this.getParts('grid')
    for (const el of this.getParts('cell')) {
      // 格子归哪个面板：找它所在的那张 grid，取 grid 的下标（作者不必逐格再写一遍）
      const owner = gridEls.findIndex(grid => grid.contains(el))
      const ownerGrid = owner < 0 ? null : gridEls[owner]!
      const cell = {
        value: el.getAttribute('value') ?? '',
        index: ownerGrid ? declaredIndex(ownerGrid, owner, resolveIndex) : 0,
      }
      this.spreader.spread(el, calendar.getCellProps(cell))
      for (const trigger of this.partsIn(el, 'cell-trigger'))
        this.spreader.spread(trigger, calendar.getCellTriggerProps(cell))
    }
  }

  /** wire() 的收尾：content 的显隐跟着退场闸门走，面板随之挂卸，再接自绘条、同步 Portal。 */
  protected syncPresence(api: DatePickerPresenceApi, scrollbars: readonly OverlayScrollbarsController[]): void {
    // 节点常驻，用内联 display 收起（作者层的 display 声明会盖过 [hidden]）
    // 退场动画播完之前先别收：presence 读 content 的 animationName 决定要不要多留一会儿。
    // 必须排在 putPart('content') 之后——data-state 得先落进 DOM，探测器才读得到退场那支动画
    const visible = this.overlay.sync(api.open, this.getPart('content'))
    this.setPartHidden(this.getPart('content'), !visible, { attribute: true })
    // 手写在 content 里 <template> 中的面板按 headless 的判定克隆或撤走；新挂上的部件由部件观察器补一轮 wire 接上属性
    this.lazyContent.sync(this.getPart('content'), api.isContentMounted(visible))

    for (const bars of scrollbars)
      bars.wire()
    this.portal.sync(visible)
  }

  override disconnectedCallback(): void {
    this.portal.dispose()
    super.disconnectedCallback()
    // 退场没播完就离场：立刻结清并收起，否则作者的节点会带着已被撤掉的 data-state 留在页面上
    this.overlay.dispose()
    if (this.rootCtrl.service.state.get() !== 'open')
      this.setPartHidden(this.getPart('content'), true, { attribute: true })
    // 层随机器停机一并撤掉，此处不再管
  }
}
