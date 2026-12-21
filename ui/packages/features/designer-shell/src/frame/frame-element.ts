/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// <xh-designer-frame>：设计器外框。按命名区布局：最上的菜单栏，下面一条（工具栏），中间一行左、中、右三栏，
// 中间一列的下方一栏，最下一条状态栏。F10 把焦点交给菜单栏，再按 F10 或 Esc 回到进来前的地方。区名由产品登记，作者内容用 slot="<区名>" 放进对应的区，没写 slot 的放进中间区。
// 左、右、下三栏各是一个面板，停在一栏里的区都是它的选项卡：按布局（layout）停在哪一栏、先后、翻开哪一页、显隐、浮出成小窗，
// 改了就派发 layout-change。选项卡行右侧是翻开那一页的副标题、操作区、帮助与「更多」，下栏还有收起；按住选项卡可以拖到别的栏或画布上。
// 画布浮动件（position 为 overlay）按 anchor 放进画布区的角上，只能显示或隐藏。
// 区间用 <xh-splitter>，宽度可拖；中间一列登记了几个区时上下排开，之间也有分隔条，缺省等分。
// 视口窄于 --xh-breakpoint-md 时进窄屏：中间一列占满整行，左右两栏收进从两边滑出的抽屉，缺省收着，由「面板」开关；浮出的面板按停靠显示。

import type { IconRecord } from '@xihan-ui/core'
import type { PropertyValues } from '@xihan-ui/web-components/authoring'
import type { XhMenuElement } from '@xihan-ui/web-components/define'
import type { DesignerFrameTranslations } from '../translations'
import type { MenuNode } from './frame-card'
import type { DockParts } from './frame-dock'
import type { PanelDragPayload, PanelDrop } from './frame-drop'
import type { FloatDragPoint, FrameFloat } from './frame-float'
import type { CardParts, DrawerPosition, FrameDrawer, Parts, RegionParts } from './frame-parts'
import type { FramePanel, FrameSplitter, FrameSplitterTarget, FrameTriggerRef, Plan } from './frame-plan'
import type { DesignerLayout, DesignerLayoutDock, DesignerLayoutPolicy, DesignerLayoutRect, ResolvedDesignerLayout } from './layout'
import type { DesignerCanvasTool, DesignerFrameRegion } from './types'
import { announce as announceToPage, getLayerRegistry } from '@xihan-ui/core'
import { BOOLEAN_CONVERTER, createAuthoredElement, emitEvent, setAttributes, setText, XhConfigController, XhReactiveElement } from '@xihan-ui/web-components/authoring'
import { registerDropTarget, startDrag } from '../drag/drag'
import { panelActionsOverflow } from '../extensions/panel-actions-overflow'
import { adoptSlots } from '../internal/slots'
import { defineFrameElements } from '../internal/ui-elements'
import { ACTION_PREFIX, fitActions, fromControl, menuItems, overflowedActions, placeCard } from './frame-card'
import { createDockParts, docksTabbed, paintDock, syncDock, tabLabelOf } from './frame-dock'
import { showDrop } from './frame-drop'
import { clampFloat, createFloatParts, defaultFloatRect, FLOAT_SETTLE, floatSize, paintFloats, placeFloats } from './frame-float'
import { fitMenubarCenter, menubarEntry } from './frame-menubar'
import { createDrawerParts, createFrameParts, createRegionParts, DEFAULT_ZONE, regionKindOf, SCOPE, ZONED_POSITIONS } from './frame-parts'
import { CENTER_MIN_SIZE, COLLAPSED_SIZE, createSplitter, DEFAULT_MIN_SIZE, foldedDockHeight, MIN_SIZE_EPSILON, normalizeShares, placeOverlays, planFrame, stackMinSize } from './frame-plan'
import {
  defaultDesignerLayout,
  DESIGNER_LAYOUT_DOCKS,
  designerLayoutEquals,
  designerPanelAbilities,
  designerPanelDock,
  isDesignerDockRegion,
  resolveDesignerLayout,
  withDesignerDockSize,
  withDesignerPanelActive,
  withDesignerPanelFloating,
  withDesignerPanelMinimized,
  withDesignerPanelMoved,
  withDesignerPanelShares,
  withDesignerPanelVisible,
} from './layout'

export type { DesignerCanvasTool, DesignerFrameOverlayAnchor, DesignerFramePosition, DesignerFrameRegion } from './types'

/** 一栏里没有哪一页登记过大小时取它（百分比）。 */
const DEFAULT_DOCK_SIZE = 20

/** 进窄屏的断点令牌：视口窄于它就进窄屏。 */
const NARROW_BREAKPOINT = '--xh-breakpoint-md'

/** 可以拖动调整大小的位置，也就是三栏。 */
export type DesignerFrameResizable = DesignerLayoutDock

/** layout-change 的起因；activate 是翻到了另一页选项卡。 */
export type DesignerLayoutChangeReason = 'activate' | 'toggle' | 'move' | 'minimize' | 'float' | 'dock' | 'resize' | 'reset'

/** 面板菜单里的一项：能停靠的面板与画布浮动件。 */
export interface DesignerPanelEntry {
  readonly name: string
  /** 依次取 title、label、name。 */
  readonly label: string
  readonly icon?: IconRecord
  /** 此刻在选项卡里（或浮着）：没隐藏，所在栏没在分隔条上收起；窄屏时左右两栏的面板要抽屉开着、翻开的正是它。 */
  readonly shown: boolean
  /** 停在哪一栏；画布浮动件没有。 */
  readonly dock?: DesignerLayoutDock
  readonly minimized: boolean
  readonly floating: boolean
  /** 宿主锁定了这块面板或整份布局。 */
  readonly locked: boolean
  /** 此刻能换栏、调序（登记许可且没被锁定）；画布浮动件不能。 */
  readonly movable: boolean
  /** 此刻能浮出。 */
  readonly floatable: boolean
  /** 此刻能收起：浮出的小窗，或停在下栏、下栏的面板都允许收起。 */
  readonly minimizable: boolean
}

/** 外框派发的事件。 */
export interface DesignerFrameEventMap {
  /** 布局变了：layout 是改完的整份，外框已经换成它；拖分隔条只在松手时派发。 */
  'layout-change': CustomEvent<{ layout: ResolvedDesignerLayout, reason: DesignerLayoutChangeReason }>
  /** 画布上的工具换了（写 canvasTool、拖动工具命令或 Esc 退出拖动）。 */
  'canvas-tool-change': CustomEvent<{ tool: DesignerCanvasTool }>
  /** 菜单栏最右端的关闭钮按下了：外框不做别的，怎么关、要不要先问未保存的修改由宿主定。 */
  'close': CustomEvent<Record<string, never>>
}

/** 缺省的命名区：菜单栏、工具栏、物料、画布、属性、问题、状态栏。 */
export const DESIGNER_FRAME_REGIONS: readonly DesignerFrameRegion[] = [
  { name: 'menubar', position: 'menubar' },
  { name: 'toolbar', position: 'top' },
  { name: 'palette', position: 'start', size: 18 },
  { name: 'canvas', position: 'center' },
  { name: 'properties', position: 'end', size: 24 },
  { name: 'issues', position: 'bottom', size: 28 },
  { name: 'status', position: 'status' },
]

const DEFAULT_TRANSLATIONS: DesignerFrameTranslations = {
  layout: 'Designer layout',
  resize: label => `Resize ${label}`,
  resizeLeft: 'Resize left column',
  resizeRight: 'Resize right column',
  resizeBottom: 'Resize bottom area',
  panels: dock => `Panels: ${dock}`,
  close: 'Close',
  closePanel: label => `Close ${label}`,
  panelHelp: label => `About ${label}`,
  minimizePanel: label => `Collapse ${label}`,
  expandPanel: label => `Expand ${label}`,
  panelMenu: label => `More actions for ${label}`,
  dockPanel: label => `Dock ${label}`,
  moveLeft: 'Move to left side',
  moveRight: 'Move to right side',
  moveBottom: 'Move to bottom',
  moveUp: 'Move earlier',
  moveDown: 'Move later',
  float: 'Float',
  dock: 'Dock',
  minimize: 'Collapse',
  expand: 'Expand',
  hide: 'Hide',
  dockLeft: 'left side',
  dockRight: 'right side',
  dockBottom: 'bottom',
  announceMoved: (label, dock, position) => `${label} moved to ${dock}, position ${position}`,
  announceFloated: label => `${label} floated`,
  announceDocked: (label, dock) => `${label} docked to ${dock}`,
  announceMinimized: label => `${label} collapsed`,
  announceExpanded: label => `${label} expanded`,
  announceHidden: label => `${label} hidden`,
}

const TAG = 'xh-designer-frame'

export class XhDesignerFrameElement extends XhReactiveElement {
  static override properties = {
    regions: { attribute: false },
    layout: { attribute: false },
    defaultLayout: { attribute: false },
    layoutPolicy: { attribute: false },
    translations: { attribute: false },
    closable: { converter: BOOLEAN_CONVERTER },
  }

  /** 命名区，缺省为 DESIGNER_FRAME_REGIONS。 */
  declare regions: readonly DesignerFrameRegion[] | undefined
  /** 面板布局；不给即缺省布局。外框改了布局就换成改完的整份，并派发 layout-change。 */
  declare layout: DesignerLayout | undefined
  /** 宿主的缺省布局：用户没存过布局时用它，「恢复默认布局」也回到它；写了的字段整项覆盖内置缺省。 */
  declare defaultLayout: DesignerLayout | undefined
  /** 宿主对布局的管控，通常由 designerLayoutPolicy(settingsPolicy) 换算得来。 */
  declare layoutPolicy: DesignerLayoutPolicy | undefined
  /** 元素自己的文案，压在全局配置之上。 */
  declare translations: Partial<DesignerFrameTranslations> | undefined
  /** 在菜单栏最右端显示关闭钮，按下派发 close；缺省不显示。同名 attribute closable。 */
  declare closable: boolean | undefined

  /** 注册外框用到的库内元素。 */
  static defineDependencies(): void {
    defineFrameElements()
  }

  readonly #config = new XhConfigController(this)
  #parts: Parts | undefined
  readonly #regions = new Map<string, RegionParts>()
  readonly #floats = new Map<string, FrameFloat>()
  /** 三栏的面板，第一次排版时建；之后一直是这三份，只换里面的页。 */
  #docks: Readonly<Record<DesignerLayoutDock, DockParts>> | undefined
  /** 各面板「更多」菜单的宿主，第一次点开时建。 */
  readonly #menus = new Map<string, XhMenuElement>()
  #releaseSlots: (() => void) | undefined
  #slotsKey = ''
  #layoutKey = ''
  #splitters: FrameSplitter[] = []
  /** 这一轮渲染读到的书写方向；还没渲染过时为 undefined，用到时当场读。 */
  #dir: 'ltr' | 'rtl' | undefined
  /** 上次量菜单栏正中一段时关闭钮显示着没有。 */
  #closeFitted = false
  /** 此刻的整份布局：属性合成出来的，加上分隔条、小窗还没派发出去的改动。 */
  #state: ResolvedDesignerLayout | undefined
  /** 最后一次派发出去（或从属性收到）的那一份。 */
  #emitted: ResolvedDesignerLayout | undefined
  /** #state 是按哪一组 regions、layout、defaultLayout、layoutPolicy 算的。 */
  #inputs: readonly unknown[] | undefined
  /** 「全部隐藏」前隐藏着的面板，「全部显隐」再按一次时放回。 */
  #stash: readonly string[] | undefined
  /** 重排后要把焦点放回的分隔条。 */
  #refocus: FrameTriggerRef | undefined
  /** 尺寸槽折成的下限（百分比），量不出来时没有。 */
  #measuredMin: Partial<Record<DesignerFrameResizable, number>> = {}
  /** 只剩选项卡一行的下栏连同上下间距的像素高度，下栏收起时按它钉高度。 */
  #foldedHeight = 0
  /** 中间一行的像素高度，收起的下栏按它折百分比。 */
  #bodyHeight = 0
  #dirObserver: MutationObserver | undefined
  #zoneObserver: MutationObserver | undefined
  #resizeObserver: ResizeObserver | undefined
  /** 盯着三栏的选项卡行与操作区里的作者内容：宽度变了重算操作区放不放得下。 */
  #actionsObserver: ResizeObserver | undefined
  /** 各块面板的操作区里此刻盯着的作者节点。 */
  readonly #observedActions = new Map<CardParts, Set<Element>>()
  /** 盯着菜单栏与它的行首、正中、行尾三段：宽度变了重量正中一段。 */
  #centerResize: ResizeObserver | undefined
  /** 盯着菜单栏正中一段里的作者内容：文字与子节点变了重量。 */
  #centerMutation: MutationObserver | undefined
  /** 此刻盯着的菜单栏各部分。 */
  #centerWatched: readonly Element[] = []
  #releaseDrop: (() => void) | undefined
  /** 视口窄于断点：左右两栏收进抽屉。 */
  #narrow = false
  #narrowQuery: MediaQueryList | undefined
  /** 窄屏时开着的那一侧抽屉；同时只开一侧。 */
  #drawer: DrawerPosition | undefined
  readonly #drawers: Partial<Record<DrawerPosition, FrameDrawer>> = {}
  /** 拖面板时此刻的落点。 */
  #drop: PanelDrop | undefined
  #floatTimer: ReturnType<typeof setTimeout> | undefined
  /** 正在拖标题栏的小窗：拖动中画停靠条，松手时按落点吸回或派发挪动。 */
  #floatDrag: { readonly name: string, readonly payload: PanelDragPayload | undefined, readonly release: () => void } | undefined
  /** 正按着分隔条拖：拖动中的大小等松手再派发。 */
  #resizing = false
  #canvasTool: DesignerCanvasTool = 'select'
  /** 按 F10 进菜单栏之前持有焦点的元素，出菜单栏时回到它。 */
  #menubarReturn: HTMLElement | undefined
  /** 宽窄切换前焦点在菜单栏里：重排后落到此刻看得见的入口上。 */
  #menubarRefocus = false

  /**
   * 外框里的按键（里面的元件没接走的）：F10 进出菜单栏；焦点在菜单栏里时 Esc 回到进来前的地方；
   * 拖动工具开着时 Esc 退回点选。
   */
  readonly #onKeyDown = (event: KeyboardEvent): void => {
    // 事件已被里面的元件处理过：不再管
    if (event.defaultPrevented)
      return
    // 单独按 F10（不带修饰键）：在菜单栏与原来的焦点处之间切换；真的切换了才拦下事件
    if (event.key === 'F10' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      if (this.#toggleMenubarFocus())
        event.preventDefault()
      return
    }
    // 以下只处理 Esc
    if (event.key !== 'Escape')
      return
    // 焦点在菜单栏里：回到按 F10 进来前的地方
    if (this.#leaveMenubar()) {
      event.preventDefault()
      return
    }
    // 否则拖动工具开着时，Esc 退回点选工具
    if (this.#canvasTool !== 'pan')
      return
    this.canvasTool = 'select'
    event.preventDefault()
  }

  /** 窄屏断点的媒体查询变了：更新窄屏标志，收起抽屉；焦点原来在菜单栏里的，重排后落到此刻看得见的入口 */
  readonly #onNarrowChange = (): void => {
    const narrow = this.#narrowQuery !== undefined && !this.#narrowQuery.matches
    // 宽窄没变：不处理
    if (narrow === this.#narrow)
      return
    this.#narrow = narrow
    this.#drawer = undefined
    this.#menubarRefocus = this.#inMenubar(this.#activeElement())
    this.requestUpdate()
  }

  /** 指针抬起：分隔条拖动结束，把拖出的大小派发出去（布局锁定时不派发） */
  readonly #onPointerUp = (): void => {
    // 没在拖分隔条
    if (!this.#resizing)
      return
    this.#resizing = false
    if (!this.layoutPolicy?.locked)
      this.#flush('resize')
  }

  /** 页面滚动时小窗要重新落位，它是按视口坐标放的 */
  readonly #onScroll = (): void => {
    if (this.#floats.size > 0)
      this.#placeFloats()
  }

  /** 接入文档：建骨架、同步区、盯住 dir 与尺寸变化、登记成放置目标，再监听滚动、指针抬起、按键与窄屏媒体查询 */
  override connectedCallback(): void {
    super.connectedCallback()
    this.#ensureParts()
    this.#syncRegions()
    // 环境有 MutationObserver：盯 dir 属性，变了就重排
    if (typeof MutationObserver === 'function') {
      this.#dirObserver ??= new MutationObserver(() => this.requestUpdate())
      this.#dirObserver.observe(this, { attributes: true, attributeFilter: ['dir'] })
    }
    // 环境有 ResizeObserver：尺寸变了就重新量最小尺寸
    if (typeof ResizeObserver === 'function') {
      this.#resizeObserver ??= new ResizeObserver(() => this.#measure())
      this.#resizeObserver.observe(this)
    }
    // 重复接入时先释放上一次的放置目标登记
    this.#releaseDrop?.()
    this.#releaseDrop = registerDropTarget<unknown>(this, {
      over: (point, payload) => this.#dragOver(point, payload),
      drop: (point, payload) => this.#dragDrop(point, payload),
      leave: () => this.#dragLeave(),
    })
    this.#observeDocks()
    this.ownerDocument.addEventListener('scroll', this.#onScroll, { capture: true, passive: true })
    this.ownerDocument.addEventListener('pointerup', this.#onPointerUp, true)
    this.addEventListener('keydown', this.#onKeyDown)
    this.#watchNarrow()
  }

  /** 按断点令牌盯视口宽度；没有 matchMedia 或令牌缺席时不进窄屏。 */
  #watchNarrow(): void {
    const win = this.ownerDocument.defaultView
    const width = win?.getComputedStyle(this.ownerDocument.documentElement).getPropertyValue(NARROW_BREAKPOINT).trim()
    this.#narrowQuery?.removeEventListener('change', this.#onNarrowChange)
    this.#narrowQuery = width && typeof win?.matchMedia === 'function' ? win.matchMedia(`(min-width: ${width})`) : undefined
    this.#narrowQuery?.addEventListener('change', this.#onNarrowChange)
    this.#onNarrowChange()
  }

  /**
   * 画布上此刻的工具：select（缺省，点选与框选）或 pan（按住拖动平移画布）。画布区随之标上 data-canvas-tool，
   * 显示手形光标；换了就派发 canvas-tool-change。拖动开着时，外框里按 Esc 退回 select。怎么平移由各款在自己的画布上接。
   */
  get canvasTool(): DesignerCanvasTool {
    return this.#canvasTool
  }

  /** 画布工具只认 pan，其余一律当作 select；变了才写，并标记画布、派发 canvas-tool-change */
  set canvasTool(value: DesignerCanvasTool) {
    const next = value === 'pan' ? 'pan' : 'select'
    // 没变：不处理
    if (next === this.#canvasTool)
      return
    this.#canvasTool = next
    this.#paintCanvasTool()
    emitEvent(this, 'canvas-tool-change', { tool: next })
  }

  /** 画布区标上此刻的工具：拖动时写 data-canvas-tool="pan"，点选时不写。 */
  #paintCanvasTool(): void {
    // 只给中间的画布区写工具标记：拖动时写 data-canvas-tool="pan"，点选时去掉
    for (const region of this.#regionList()) {
      const element = region.position === 'center' ? this.#regions.get(region.name)?.element : undefined
      // 拖动工具：写标记；点选工具：去掉标记
      if (this.#canvasTool === 'pan')
        element?.setAttribute('data-canvas-tool', 'pan')
      else
        element?.removeAttribute('data-canvas-tool')
    }
  }

  /** 外框所在文档或影子根里此刻持有焦点的元素。 */
  #activeElement(): Element | null {
    return (this.getRootNode() as Document | ShadowRoot).activeElement
  }

  /** 元素在菜单栏区里。 */
  #inMenubar(element: Element | null): boolean {
    // 没有元素就不在菜单栏里
    if (element === null)
      return false
    return this.#regionList().some(region => region.position === 'menubar' && this.#regions.get(region.name)?.element.contains(element) === true)
  }

  /** 菜单栏里第一个看得见、能用 Tab 走到的元素（菜单栏本身，窄屏时是那颗「菜单」钮）；菜单栏没显示时没有。 */
  #menubarEntry(): HTMLElement | undefined {
    return menubarEntry(this.#plan().menubar.map(region => this.#regions.get(region.name)?.element))
  }

  /** F10：焦点不在菜单栏里就交给它的入口、记下原处；已经在菜单栏里就回到原处。菜单栏没显示时什么都不做，返回 false。 */
  #toggleMenubarFocus(): boolean {
    const active = this.#activeElement()
    // 焦点已经在菜单栏里：再按 F10 就是回到原处
    if (this.#inMenubar(active))
      return this.#leaveMenubar()
    const entry = this.#menubarEntry()
    // 菜单栏没显示：什么都不做
    if (!entry)
      return false
    // 记下 F10 之前的焦点处（页面 body 不算），之后好回去
    this.#menubarReturn = active instanceof HTMLElement && active !== this.ownerDocument.body ? active : undefined
    entry.focus()
    return true
  }

  /** 焦点在菜单栏里时回到按 F10 进来前的地方；没有可回的地方（Tab 进来的，或原处已经不在了）时返回 false。 */
  #leaveMenubar(): boolean {
    const target = this.#menubarReturn
    // 焦点不在菜单栏里，或没有可回的地方（Tab 进来的）
    if (!this.#inMenubar(this.#activeElement()) || target === undefined)
      return false
    this.#menubarReturn = undefined
    // 原来的地方已经不在文档里了
    if (!target.isConnected)
      return false
    target.focus()
    return true
  }

  /** 视口窄于断点（--xh-breakpoint-md）时为真：中间一列占满整行，左右两栏收进抽屉。 */
  get narrow(): boolean {
    return this.#narrow
  }

  /** 窄屏时开着的那侧抽屉（start 或 end），都收着时为 undefined；赋值开、关抽屉，不是窄屏时读出 undefined、赋值不起作用。 */
  get openDrawer(): 'start' | 'end' | undefined {
    return this.#narrow ? this.#drawer : undefined
  }

  /** 窄屏下手动开关某一侧的抽屉；undefined 表示全部收起。非窄屏或值没变时不动 */
  set openDrawer(value: 'start' | 'end' | undefined) {
    // 抽屉只在窄屏有效；值没变不动
    if (!this.#narrow || this.#drawer === value)
      return
    this.#drawer = value
    this.requestUpdate()
  }

  /** 断开：停掉所有观察器，撤掉放置目标登记与各处监听，释放窄屏查询与小窗拖动；还有没派发的小窗位置就立即派发 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#dirObserver?.disconnect()
    this.#zoneObserver?.disconnect()
    this.#zoneObserver = undefined
    this.#resizeObserver?.disconnect()
    this.#actionsObserver?.disconnect()
    this.#actionsObserver = undefined
    this.#observedActions.clear()
    this.#centerResize?.disconnect()
    this.#centerMutation?.disconnect()
    this.#centerWatched = []
    this.#releaseSlots?.()
    this.#releaseSlots = undefined
    this.#slotsKey = ''
    this.#releaseDrop?.()
    this.#releaseDrop = undefined
    this.ownerDocument.removeEventListener('scroll', this.#onScroll, { capture: true })
    this.ownerDocument.removeEventListener('pointerup', this.#onPointerUp, true)
    this.removeEventListener('keydown', this.#onKeyDown)
    this.#narrowQuery?.removeEventListener('change', this.#onNarrowChange)
    this.#narrowQuery = undefined
    this.#floatDrag?.release()
    this.#floatDrag = undefined
    // 小窗位置的派发还在等计时：取消计时并立刻派发
    if (this.#floatTimer !== undefined) {
      clearTimeout(this.#floatTimer)
      this.#floatTimer = undefined
      this.#flush('float')
    }
  }

  /** 此刻的整份布局：没连上文档前按属性现合成。 */
  get resolvedLayout(): ResolvedDesignerLayout {
    return this.#state !== undefined && !this.#inputsChanged() ? this.#state : this.#resolve()
  }

  /** 宿主赋过 regions、layout、defaultLayout 或 layoutPolicy，外框还没按它们更新。 */
  #inputsChanged(): boolean {
    const inputs = this.#inputs
    return inputs === undefined || inputs[0] !== this.regions || inputs[1] !== this.layout || inputs[2] !== this.defaultLayout || inputs[3] !== this.layoutPolicy
  }

  /** 记下这一轮用到的输入，下次据此分辨是宿主改了布局还是外框自己改的 */
  #recordInputs(): void {
    this.#inputs = [this.regions, this.layout, this.defaultLayout, this.layoutPolicy]
  }

  /**
   * 按此刻的区、布局、缺省布局与宿主管控解析出完整布局。
   * 布局里写了翻开哪一页就照它；没写，或布局锁定（翻页不派发，宿主存不下）时，沿用此刻翻开的页。
   */
  #resolve(): ResolvedDesignerLayout {
    const next = resolveDesignerLayout(this.#regionList(), this.layout, this.defaultLayout, this.layoutPolicy)
    const state = this.#state
    // 还没有此刻的布局，或以传入的为准
    if (state === undefined || (this.layout?.active !== undefined && this.layoutPolicy?.locked !== true))
      return next
    const pages = DESIGNER_LAYOUT_DOCKS.flatMap((dock) => {
      const kept = state.active[dock]
      const page = kept !== undefined && next.docks[dock].includes(kept) ? kept : next.active[dock]
      return page === undefined ? [] : [[dock, page]]
    })
    return { ...next, active: Object.fromEntries(pages) as ResolvedDesignerLayout['active'] }
  }

  /** 这个区是否显示：中间区与工具栏总是显示；菜单栏与状态栏看有没有内容；面板与画布浮动件看布局（浮出的也算）。 */
  showsPanel(name: string): boolean {
    const region = this.#regionList().find(item => item.name === name)
    // 没登记的区
    if (region === undefined)
      return false
    // 中间区与顶部工具栏总是显示
    if (region.position === 'center' || region.position === 'top')
      return true
    // 菜单栏与状态栏：有内容才显示
    if (region.position === 'menubar' || region.position === 'status')
      return this.#hasContent(name)
    // 宿主策略把这块面板藏掉了
    if (this.layoutPolicy?.panels?.[name] === 'hidden')
      return false
    return !this.resolvedLayout.hidden.includes(name)
  }

  /** 渲染入口：先确保骨架并同步各区，输入变了就重新解析布局，再按布局排版 */
  protected override update(changed: PropertyValues): void {
    super.update(changed)
    const parts = this.#ensureParts()
    this.#syncRegions()
    let external = false
    // 区、布局、缺省布局或策略任一变了（或首次）才重新解析布局
    if (this.#state === undefined || changed.has('regions') || changed.has('layout') || changed.has('defaultLayout') || changed.has('layoutPolicy')) {
      const next = this.#resolve()
      // 解析出的布局与当前不同才换上；是宿主改了 layout 引起的，要标记成外部变更，好强制重建结构
      if (this.#state === undefined || !designerLayoutEquals(next, this.#state)) {
        external = this.#state !== undefined && changed.has('layout')
        this.#state = next
      }
      // 宿主传入了 layout，或首次：把它当作已派发过的基线，免得把它再派发回去
      if (changed.has('layout') || this.#emitted === undefined)
        this.#emitted = this.#state
      this.#recordInputs()
    }
    this.#render(parts, external)
  }

  /** 方法改了布局：当场按新布局重排（rebuild 为真时签名没变也重建），已经画过一轮才做。 */
  #relayout(rebuild: boolean): void {
    // 还没画过一轮、没有排版签名或没接入文档：现在不用重排
    if (this.#parts === undefined || this.#layoutKey === '' || !this.isConnected)
      return
    this.#render(this.#parts, rebuild)
  }

  /** 按此刻的布局排版并画各区：排版的签名变了或 rebuild 为真时重建结构，焦点留在原来持有它的元素上。 */
  #render(parts: Parts, rebuild: boolean): void {
    const t = this.#translations()
    const plan = this.#plan()
    const folded = this.#folded(plan)
    const mins = (['start', 'end', 'bottom'] as const).map(position => Math.round((this.#measuredMin[position] ?? 0) / MIN_SIZE_EPSILON))
    const names = (regions: readonly DesignerFrameRegion[]): string[] => regions.map(region => `${region.name}=${this.#regions.get(region.name)!.signature}`)
    this.#dir = this.#readDirection()
    // 翻开哪一页不在签名里：换页只刷新选项卡，不重建结构
    const key = JSON.stringify([
      this.#dir,
      mins,
      this.#narrow,
      [plan.menubar, plan.top, plan.center, plan.status, plan.overlays, plan.floating, ...DESIGNER_LAYOUT_DOCKS.map(dock => plan.docks[dock])].map(names),
      folded ? [Math.round(this.#foldedHeight), Math.round(this.#bodyHeight / 8)] : 0,
    ])
    const rebuilt = key !== this.#layoutKey || rebuild
    let tabsLost: DesignerLayoutDock | undefined
    // 排版的签名变了或要求强制重建：重建结构，并让焦点留在原来的元素上
    if (rebuilt) {
      this.#layoutKey = key
      const active = this.#activeElement()
      const focused = active instanceof HTMLElement && this.contains(active) ? active : undefined
      const holder = DESIGNER_LAYOUT_DOCKS.find(dock => focused !== undefined && this.#docks?.[dock].list.contains(focused))
      this.#build(parts, plan)
      // 重建会搬动节点、焦点可能丢掉：元素还在文档里就把焦点还给它
      if (focused?.isConnected && this.#activeElement() !== focused)
        focused.focus({ preventScroll: true })
      // 焦点原来在一枚选项卡上、那一枚撤掉了（隐藏、浮出或换了栏）：等选项卡刷新完交给这一栏翻开的那一枚
      if (focused !== undefined && !focused.isConnected)
        tabsLost = holder
      this.#restoreFocus()
    }
    // 逐个区刷新操作钮与关闭钮的文案和显隐
    for (const region of this.#regionList()) {
      const parts = this.#regions.get(region.name)
      // 有标题的面板：刷新它的操作钮
      if (parts?.card)
        this.#paintCard(region, parts.card, t, plan)
      // 菜单栏的关闭钮：只在 closable 时显示
      if (parts?.close) {
        parts.close.hidden = this.closable !== true
        setAttributes(parts.close, { 'aria-label': t.close })
      }
    }
    this.#paintDocks(plan, folded, t)
    // 把焦点交给这一栏此刻翻开的那一枚选项卡
    if (tabsLost !== undefined)
      this.#ensureDocks()[tabsLost].pages.get(plan.pages[tabsLost] ?? '')?.trigger.focus({ preventScroll: true })
    paintFloats(plan.floating, this.#floats, this.resolvedLayout, this.layoutPolicy, t)
    this.#paintCanvasTool()
    const labelOf = (name: string): string => {
      const region = this.#regionList().find(item => item.name === name)
      return region?.label ?? region?.title ?? name
    }
    // 分隔条触发器的名字：只给区名的按区名；底栏叫「调整底栏大小」；左右栏按当前方向取「左 / 右」
    const nameOf = (target: FrameSplitterTarget | undefined): string => {
      // 没写目标，或目标就是区名：按区的名字
      if (target === undefined || typeof target === 'string')
        return t.resize(labelOf(target ?? ''))
      // 底部那一栏
      if (target.column === 'bottom')
        return t.resizeBottom
      return this.#sideOf(target.column) === 'left' ? t.resizeLeft : t.resizeRight
    }
    // 各分隔条的名字变了才写
    for (const splitter of this.#splitters) {
      const names = splitter.triggers.map(nameOf)
      const key = JSON.stringify([t.layout, names])
      // 名字没变，跳过
      if (splitter.names === key)
        continue
      splitter.names = key
      splitter.element.translations = { root: t.layout, resizeTrigger: index => names[index] ?? '' }
    }
    this.toggleAttribute('data-narrow', this.#narrow)
    if (this.#menubarRefocus) {
      // 宽窄一换，原来持有焦点的入口可能藏起来了：落到此刻看得见的那个
      this.#menubarRefocus = false
      this.#menubarEntry()?.focus()
    }
    // 窄屏：开着的那一侧抽屉按此刻的面板打开，其余收起
    for (const position of ['start', 'end'] as const) {
      const drawer = this.#drawers[position]
      // 这一侧还没建过抽屉（非窄屏，或这一侧从来没有面板）
      if (!drawer)
        continue
      const regions = plan.docks[position]
      // 开着的那侧没有面板了（最后一块被隐藏或挪走）就算收起
      if (this.#drawer === position && regions.length === 0)
        this.#drawer = undefined
      const open = this.#narrow && this.#drawer === position && regions.length > 0
      // 抽屉开关与目标不一致才写
      if (drawer.element.open !== open)
        drawer.element.open = open
      drawer.element.placement = this.#sideOf(position)
      drawer.content.setAttribute('aria-label', new Intl.ListFormat(this.#config.locale, { type: 'conjunction' }).format(regions.map(tabLabelOf)))
    }
    this.#watchMenubarCenter(rebuilt)
  }

  /**
   * 盯住此刻的菜单栏、它的三段、关闭钮与正中一段里的作者内容，变了就重量正中一段；换了区重新盯。
   * 当场量只在盯的部件换了、结构重建了（refit 为真）或关闭钮的显隐变了时做，其余交给观察器。
   */
  #watchMenubarCenter(refit: boolean): void {
    const watched = this.#menubarParts().flatMap(parts => [parts.element, ...Object.values(parts.zones), ...(parts.close ? [parts.close] : [])])
    const close = this.closable === true
    let changed = refit || close !== this.#closeFitted
    this.#closeFitted = close
    // 盯的部件变了：换新的观察对象，并要求重量
    if (watched.length !== this.#centerWatched.length || watched.some((node, index) => node !== this.#centerWatched[index])) {
      changed = true
      this.#centerWatched = watched
      this.#centerResize?.disconnect()
      this.#centerMutation?.disconnect()
      // 盯尺寸变化
      if (typeof ResizeObserver === 'function') {
        this.#centerResize ??= new ResizeObserver(() => this.#fitMenubarCenter())
        for (const node of watched)
          this.#centerResize.observe(node)
      }
      // 盯正中一段里作者内容的增删与文字变化
      if (typeof MutationObserver === 'function') {
        this.#centerMutation ??= new MutationObserver(() => this.#fitMenubarCenter())
        for (const parts of this.#menubarParts())
          this.#centerMutation.observe(parts.zones.center!, { childList: true, subtree: true, characterData: true })
      }
    }
    // 要重量就量一次
    if (changed)
      this.#fitMenubarCenter()
  }

  /** 登记了的菜单栏区。 */
  #menubarParts(): RegionParts[] {
    return this.#regionList()
      .filter(region => region.position === 'menubar')
      .flatMap(region => this.#regions.get(region.name)?.zones.center ? [this.#regions.get(region.name)!] : [])
  }

  /** 菜单栏正中一段按整条菜单栏的宽度居中，放不下时截短或藏起。 */
  #fitMenubarCenter(): void {
    fitMenubarCenter(this.ownerDocument.defaultView, this.#menubarParts())
  }

  /** 取外框的文案：元素自己给的压在全局配置之上 */
  #translations(): DesignerFrameTranslations {
    return this.#config.translations<DesignerFrameTranslations>(TAG, DEFAULT_TRANSLATIONS, this.translations)
  }

  /** 抽屉从哪条边滑出：行首一侧从左往右写时在左边。 */
  #sideOf(position: DrawerPosition): 'left' | 'right' {
    const rtl = this.#direction() === 'rtl'
    return (position === 'start') !== rtl ? 'left' : 'right'
  }

  /** 一侧的抽屉：局部、非模态，Esc 收起；第一次用到时建。 */
  #ensureDrawer(position: DrawerPosition): FrameDrawer {
    const existing = this.#drawers[position]
    // 这一侧抽屉已建过：直接复用
    if (existing)
      return existing
    const drawer = createDrawerParts(this.ownerDocument, this.#sideOf(position), () => {
      // 抽屉被自己收起（Esc、点外面）时同步状态，仍是这一侧才算
      if (this.#drawer === position) {
        this.#drawer = undefined
        this.requestUpdate()
      }
    })
    this.#drawers[position] = drawer
    return drawer
  }

  /** 外框所在的文字方向，交给分隔条换算左右键与指针位移的正负：取这一轮渲染读到的，还没渲染过时当场读。 */
  #direction(): 'ltr' | 'rtl' {
    return this.#dir ?? this.#readDirection()
  }

  /** 读此刻的书写方向（从右往左写时为 rtl） */
  #readDirection(): 'ltr' | 'rtl' {
    return this.ownerDocument.defaultView?.getComputedStyle(this).direction === 'rtl' ? 'rtl' : 'ltr'
  }

  /** 区清单：宿主给了就用宿主的，否则用内置的区 */
  #regionList(): readonly DesignerFrameRegion[] {
    return this.regions ?? DESIGNER_FRAME_REGIONS
  }

  /** 按名字找区，没登记返回 undefined */
  #regionOf(name: string): DesignerFrameRegion | undefined {
    return this.#regionList().find(region => region.name === name)
  }

  /** 菜单栏或状态栏的某一段有没有元素。 */
  #hasContent(name: string): boolean {
    const parts = this.#regions.get(name)
    return (parts?.close !== undefined && this.closable === true) || Object.values(parts?.zones ?? {}).some(zone => zone.childElementCount > 0)
  }

  /** 懒建骨架：骨架还在自己的子树里就复用，被清掉了才重建 */
  #ensureParts(): Parts {
    // 骨架还在自己的子树里：复用，被清掉了才重建
    if (this.#parts?.top.parentElement === this)
      return this.#parts
    this.#parts = createFrameParts(this)
    return this.#parts
  }

  /** 把尺寸槽给的下限（像素）折成占外框的百分比，量出选项卡一行与中间一行的高度；变化够大时重排。 */
  #measure(): void {
    const parts = this.#parts
    // 还没建骨架
    if (!parts)
      return
    // 有浮出的小窗时一并重新落位
    if (this.#floats.size > 0)
      this.#placeFloats()
    const width = parts.body.clientWidth
    const height = parts.body.clientHeight
    const next: Partial<Record<DesignerFrameResizable, number>> = {}
    // 把各栏尺寸槽给的像素下限折算成占外框的百分比，同时留出画布最小宽度
    for (const position of ['start', 'end', 'bottom'] as const) {
      const extent = position === 'bottom' ? height : width
      const size = position === 'bottom' ? parts.probes[position].offsetHeight : parts.probes[position].offsetWidth
      // 外框与探针都量得出尺寸才折算
      if (extent > 0 && size > 0)
        next[position] = Math.min(size / extent * 100, 100 - CENTER_MIN_SIZE)
    }
    const folded = foldedDockHeight(parts.probes.folded)
    const changed = (['start', 'end', 'bottom'] as const).some(position => Math.abs((next[position] ?? 0) - (this.#measuredMin[position] ?? 0)) >= MIN_SIZE_EPSILON)
    const heights = Math.abs(folded - this.#foldedHeight) >= 1 || Math.abs(height - this.#bodyHeight) >= 8
    this.#foldedHeight = folded
    this.#bodyHeight = height
    // 下限没变，且没有收起的面板要按新高度重排：不重排
    if (!changed && !(heights && (this.#state?.minimized.length ?? 0) > 0))
      return
    this.#measuredMin = next
    this.requestUpdate()
  }

  /** 撤掉一块面板的「更多」菜单（面板撤掉或重建时）。 */
  #removeMenu(name: string): void {
    this.#menus.get(name)?.remove()
    this.#menus.delete(name)
  }

  /** 一个区：结构由 createRegionParts 建，这里接上菜单栏的关闭钮，以及面板的收起与「更多」菜单。 */
  #createRegion(region: DesignerFrameRegion): RegionParts {
    const parts = createRegionParts(this.ownerDocument, region)
    parts.close?.addEventListener('click', () => emitEvent(this, 'close', {}))
    // 没有标题的区到此为止
    if (!parts.card)
      return parts
    const { actions, minimize, menuTrigger } = parts.card
    // 操作区里的命令条收起或放回了按钮：「更多」菜单与它的显隐跟着重算
    actions.addEventListener('overflow-change', () => this.requestUpdate())
    minimize.addEventListener('click', () => this.setPanelMinimized(region.name, !this.resolvedLayout.minimized.includes(region.name)))
    menuTrigger.addEventListener('click', () => {
      const menu = this.#menus.get(region.name)
      // 点「更多」钮：菜单开着就收起，否则打开
      if (menu?.open)
        menu.open = false
      else
        this.#openMenu(region.name, menuTrigger)
    })
    return parts
  }

  /** 打开一块面板的「更多」菜单：按此刻的状态刷新条目与名字。 */
  #openMenu(name: string, menuTrigger: HTMLElement): void {
    const menu = this.#ensureMenu(name, menuTrigger)
    menu.collection = this.#menuItems(name)
    menu.translations = { content: this.#translations().panelMenu(this.#labelOf(name)) }
    menu.open = true
  }

  /** 一块面板的「更多」菜单：第一次打开时才建（没有条目的 <xh-menu> 升级时会报缺部件），之后复用。 */
  #ensureMenu(name: string, menuTrigger: HTMLElement): XhMenuElement {
    const existing = this.#menus.get(name)
    // 菜单已经建过：复用
    if (existing)
      return existing
    const menu = createAuthoredElement(this.ownerDocument, 'xh-menu') as XhMenuElement
    menu.open = false
    menu.anchor = menuTrigger
    menu.collection = this.#menuItems(name)
    // 菜单自己收起（点外面、Esc 等）时按它要的开合写回
    menu.addEventListener('open-change', (event) => {
      // 只认菜单自己的开合
      if (event.target !== menu)
        return
      event.stopPropagation()
      // 受控：照菜单要的开合写回；aria-expanded 由菜单在展开期间写在锚点上，收起时还原
      menu.open = (event as CustomEvent<{ open: boolean }>).detail.open
    })
    menu.addEventListener('item-select', (event) => {
      event.stopPropagation()
      const value = (event as CustomEvent<{ value: string }>).detail.value
      // 窄屏时菜单开在抽屉那一层里：等菜单这一层释放了再动布局（隐藏最后一块面板会收起抽屉），焦点交回「更多」钮
      const layer = this.#narrow ? getLayerRegistry(this.ownerDocument).list().find(item => item.branches().includes(menuTrigger)) : undefined
      // 不在抽屉里：直接执行
      if (layer === undefined) {
        this.#runMenuAction(name, value)
        return
      }
      const registry = getLayerRegistry(this.ownerDocument)
      const off = registry.subscribe((layers) => {
        // 菜单所在的层还在：继续等
        if (layers.includes(layer))
          return
        off()
        queueMicrotask(() => {
          this.#runMenuAction(name, value)
          // 焦点交回「更多」钮（它还在文档里时）
          if (menuTrigger.isConnected)
            menuTrigger.focus()
        })
      })
    })
    this.#parts!.menus.append(menu)
    this.#menus.set(name, menu)
    return menu
  }

  /** 三栏的面板，第一次用到时建。 */
  #ensureDocks(): Readonly<Record<DesignerLayoutDock, DockParts>> {
    // 已经建过：一直用这三份
    if (this.#docks)
      return this.#docks
    this.#docks = { start: this.#createDock('start'), end: this.#createDock('end'), bottom: this.#createDock('bottom') }
    this.#observeDocks()
    return this.#docks
  }

  /** 一栏的面板：结构由 createDockParts 建，这里接上换页、按 Delete 隐藏、拖动、右键菜单、收起与抽屉的关闭钮。 */
  #createDock(dock: DesignerLayoutDock): DockParts {
    const parts = createDockParts(this.ownerDocument, dock)
    const { tabs, bar, list, close } = parts
    // 事件落在哪一枚选项卡上；不在选项卡上时为 undefined
    const tabAt = (event: Event): string | undefined => {
      const trigger = event.target instanceof Element ? event.target.closest('[data-xh-part="trigger"]') : null
      return trigger && list.contains(trigger) ? trigger.getAttribute('value') ?? undefined : undefined
    }
    // 点选项卡或用方向键走到另一枚：翻到那一页；只认这一栏自己的，页面里的控件也会冒上来同名事件
    tabs.addEventListener('value-change', (event) => {
      if (event.target !== tabs)
        return
      event.stopPropagation()
      const { value } = (event as CustomEvent<{ value: string | null }>).detail
      // 没有选中值不是用户换页
      if (value !== null)
        this.activatePanel(value)
    })
    // 焦点在选项卡上按 Delete 或 Backspace：隐藏那块面板；同样只认这一栏自己的
    tabs.addEventListener('tab-close', (event) => {
      if (event.target !== tabs)
        return
      event.stopPropagation()
      this.setPanelVisible((event as CustomEvent<{ value: string }>).detail.value, false)
    })
    // 整栏收成一行时点选项卡展开：点的正是翻开的那一枚时没有换页事件，在这里接
    list.addEventListener('click', (event) => {
      const name = tabAt(event)
      // 点在选项卡之间的空白处不算
      if (name !== undefined)
        this.activatePanel(name)
    })
    // 右键选项卡：翻到那一页，在它的「更多」钮上打开菜单
    list.addEventListener('contextmenu', (event) => {
      const name = event.defaultPrevented ? undefined : tabAt(event)
      const menuTrigger = name === undefined ? undefined : this.#regions.get(name)?.card?.menuTrigger
      // 不在选项卡上，或这块面板没有菜单：照浏览器的来
      if (name === undefined || !menuTrigger || this.#menuItems(name).length === 0)
        return
      event.preventDefault()
      this.activatePanel(name)
      this.#openMenu(name, menuTrigger)
    })
    // 按住选项卡拖那一块；按住这一行的空白处拖翻开的那一块，控件上不拖
    bar.addEventListener('pointerdown', (event) => {
      const name = tabAt(event) ?? (fromControl(event.target, bar) ? undefined : this.#plan().pages[dock])
      // 按在控件上，或这一栏没有页
      if (name !== undefined)
        this.#startPanelDrag(event, name, parts)
    })
    // 双击这一行的空白处：下栏收起或展开
    bar.addEventListener('dblclick', (event) => {
      const name = this.#plan().pages[dock]
      // 双击在控件上、没有页或此刻不能收起时不管
      if (name !== undefined && !fromControl(event.target, bar) && this.#canMinimize(name))
        this.setPanelMinimized(name, !this.resolvedLayout.minimized.includes(name))
    })
    close.addEventListener('click', () => {
      this.openDrawer = undefined
    })
    return parts
  }

  /** 刷新三栏的选项卡：文字、翻开的那一页、操作钮的显隐、收起状态与抽屉的关闭钮。 */
  #paintDocks(plan: Plan, folded: boolean, t: DesignerFrameTranslations): void {
    const docks = this.#ensureDocks()
    // 逐栏刷新
    for (const dock of DESIGNER_LAYOUT_DOCKS) {
      const page = plan.pages[dock]
      paintDock(docks[dock], this.#regions, {
        regions: plan.docks[dock],
        page,
        label: t.panels(this.#dockLabel(dock)),
        dir: this.#direction(),
        folded: folded && dock === 'bottom',
        // 窄屏时左右两栏在抽屉里，选项卡行最后带关闭钮
        close: this.#narrow && dock !== 'bottom' && page !== undefined ? t.closePanel(this.#labelOf(page)) : undefined,
        closable: name => this.#abilities(name)?.closable === true,
      })
    }
  }

  /** 下栏此刻能收成选项卡一行：停在里面的面板都允许收起。 */
  #foldable(plan: Plan): boolean {
    const regions = plan.docks.bottom
    return regions.length > 0 && regions.every(region => designerPanelAbilities(region, this.layoutPolicy).minimizable)
  }

  /** 下栏此刻收成了选项卡一行：有选项卡行，停在里面的面板都收着。 */
  #folded(plan: Plan): boolean {
    const regions = plan.docks.bottom
    return regions.length > 0 && docksTabbed(regions) && regions.every(region => this.resolvedLayout.minimized.includes(region.name))
  }

  /** 这块面板此刻能不能收起：浮出的小窗收成标题栏，停在下栏的连整栏一起收成一行；停在左右两栏的不能。 */
  #canMinimize(name: string): boolean {
    const layout = this.resolvedLayout
    // 登记不许收起，或被宿主锁定
    if (!this.#abilities(name)?.minimizable)
      return false
    // 浮出的小窗（窄屏时没有小窗，按停靠算）
    if (!this.#narrow && Object.hasOwn(layout.floating, name))
      return true
    return designerPanelDock(layout, name) === 'bottom' && this.#foldable(this.#plan())
  }

  /**
   * 按登记的区建好区容器，并把作者带 slot 的子节点搬进去；区的结构变了时连同已搬进的内容一起换到新容器。
   * 新结构里没有的段（去掉标题以后的操作区）里的作者内容放回宿主，等结构里再有这一段时由插槽重新领走。
   */
  #syncRegions(): void {
    const names = new Set<string>()
    const orphans: Element[] = []
    // 逐个登记的区：结构签名没变就沿用原容器，变了新建并把旧容器里的作者内容搬过来
    for (const region of this.#regionList()) {
      names.add(region.name)
      const existing = this.#regions.get(region.name)
      const signature = `${regionKindOf(region)}:${isDesignerDockRegion(region) && region.title !== undefined}`
      // 签名没变：沿用
      if (existing?.signature === signature)
        continue
      const next = this.#createRegion(region)
      // 结构换了：把旧容器里的作者内容搬进新容器，再替换到原来的位置
      if (existing) {
        const generated = new Set<Element>(Object.values(existing.zones))
        next.content.append(...Array.from(existing.content.children).filter(child => !generated.has(child)))
        // 各段里的内容搬到新结构里同名的段；新结构没有这一段的先收进 orphans
        for (const [zone, node] of Object.entries(existing.zones)) {
          const target = next.zones[zone]
          // 新结构里有同名的段
          if (target)
            target.append(...Array.from(node.children))
          else
            orphans.push(...Array.from(node.children))
        }
        existing.card?.tools.remove()
        existing.element.replaceWith(next.element)
        this.#removeMenu(region.name)
      }
      this.#regions.set(region.name, next)
    }
    // 登记里不再有的区：作者内容收进停放处，并撤掉区、它的操作钮、菜单与小窗
    for (const name of [...this.#regions.keys()]) {
      // 这个区已经不在登记里
      if (!names.has(name)) {
        // 撤掉的区里的作者内容收进停放处藏着，这个区再登记时由插槽重新领走
        const existing = this.#regions.get(name)!
        const generated = new Set<Element>(Object.values(existing.zones))
        orphans.push(...Array.from(existing.content.children).filter(child => !generated.has(child)))
        // 各段里的作者内容也一并收走
        for (const zone of Object.values(existing.zones))
          orphans.push(...Array.from(zone.children))
        existing.element.remove()
        existing.card?.tools.remove()
        this.#regions.delete(name)
        this.#removeMenu(name)
        this.#floats.get(name)?.element.remove()
        this.#floats.delete(name)
      }
    }
    if (orphans.length > 0) {
      // 先停掉按旧区领内容的观察，收起的节点才不会又被领进已经换下的旧段
      this.#releaseSlots?.()
      this.#releaseSlots = undefined
      this.#slotsKey = ''
      this.#ensureParts().parked.append(...orphans)
    }
    const center = this.#regionList().find(region => region.position === 'center')
    const signatures = [...this.#regions.entries()].map(([name, parts]) => `${name}=${parts.signature}`)
    const key = JSON.stringify([signatures, center?.name])
    // 没接入文档，或登记没变：不重新接插槽
    if (!this.isConnected || key === this.#slotsKey)
      return
    this.#slotsKey = key
    this.#releaseSlots?.()
    const targets: Record<string, HTMLElement> = {}
    // 给每个区算插槽落点：缺省段（没有分段的区取内容区）以及按「区名-段名」命名的各段
    for (const region of this.#regionList()) {
      const parts = this.#regions.get(region.name)!
      const fallbackZone = DEFAULT_ZONE[region.position]
      targets[region.name] = fallbackZone === undefined ? parts.content : parts.zones[fallbackZone]!
      // 各段另以「区名-段名」为名可单独领内容
      for (const [zone, node] of Object.entries(parts.zones))
        targets[`${region.name}-${zone}`] = node
    }
    this.#releaseSlots = adoptSlots(this, targets, center === undefined ? undefined : this.#regions.get(center.name)!.content, this.#ensureParts().parked)
    this.#observeZones()
  }

  /** 各段与面板操作区的内容变了就重排：状态栏有没有内容决定显不显示，操作区空着时收起。 */
  #observeZones(): void {
    // 环境没有 MutationObserver：不盯各段变化
    if (typeof MutationObserver !== 'function')
      return
    this.#zoneObserver?.disconnect()
    this.#zoneObserver = new MutationObserver(() => this.requestUpdate())
    // 盯每个区的各个段
    for (const parts of this.#regions.values()) {
      for (const zone of Object.values(parts.zones))
        this.#zoneObserver.observe(zone, { childList: true })
    }
  }

  /** 取面板此刻的能力（可移动、可浮出、可收起、可关闭），区没登记时为 undefined */
  #abilities(name: string): ReturnType<typeof designerPanelAbilities> | undefined {
    const region = this.#regionOf(name)
    return region === undefined ? undefined : designerPanelAbilities(region, this.layoutPolicy)
  }

  /** 盯住三栏的选项卡行与选项卡带、各操作区里此刻的作者节点：接入文档与建好三栏时各调一次。 */
  #observeDocks(): void {
    // 环境没有 ResizeObserver，还没建三栏，或没接入文档：不盯
    if (typeof ResizeObserver !== 'function' || this.#docks === undefined || !this.isConnected)
      return
    // 选项卡行、选项卡带或操作区的尺寸变了：每一栏重新核对要不要把翻开那一页的操作区换行
    this.#actionsObserver ??= new ResizeObserver(() => {
      const { pages } = this.#plan()
      for (const dock of DESIGNER_LAYOUT_DOCKS) {
        const card = this.#regions.get(pages[dock] ?? '')?.card
        // 翻开的那一页有操作钮才量
        if (card)
          fitActions(this, this.#docks![dock], card)
      }
    })
    // 三栏的选项卡行与选项卡带
    for (const dock of DESIGNER_LAYOUT_DOCKS) {
      this.#actionsObserver.observe(this.#docks[dock].bar)
      this.#actionsObserver.observe(this.#docks[dock].list)
    }
    // 各块面板的操作区
    for (const { card } of this.#regions.values()) {
      if (card)
        this.#observeActions(card)
    }
  }

  /** 盯住一块面板的操作区里此刻的作者节点，不在了的不再盯。 */
  #observeActions(card: CardParts): void {
    // 三栏还没盯上（没有 ResizeObserver 或还没建）：到时一并盯
    if (this.#actionsObserver === undefined)
      return
    let observed = this.#observedActions.get(card)
    // 这块面板第一次盯：登记
    if (observed === undefined) {
      observed = new Set()
      this.#observedActions.set(card, observed)
    }
    const children = new Set(Array.from(card.actions.children))
    // 操作区里已经不在的节点不再盯
    for (const node of observed) {
      if (!children.has(node)) {
        this.#actionsObserver.unobserve(node)
        observed.delete(node)
      }
    }
    // 新出现的节点开始盯
    for (const node of children) {
      if (!observed.has(node)) {
        this.#actionsObserver.observe(node)
        observed.add(node)
      }
    }
  }

  /** 一块面板的操作钮随区的描述、布局与文案刷新。 */
  #paintCard(region: DesignerFrameRegion, card: CardParts, t: DesignerFrameTranslations, plan: Plan): void {
    const title = tabLabelOf(region)
    const floating = !this.#narrow && Object.hasOwn(this.resolvedLayout.floating, region.name)
    const folded = this.#folded(plan)
    setText(card.subtitle, region.subtitle ?? '')
    // 选项卡行里放不下时副标题截断，悬停看得到全文
    setAttributes(card.subtitle, { title: region.subtitle ?? '' })
    card.subtitle.hidden = !region.subtitle
    card.actions.hidden = card.actions.childElementCount === 0
    this.#observeActions(card)
    setText(card.helpContent, region.help ?? '')
    card.help.hidden = !region.help
    setAttributes(card.helpTrigger, { 'aria-label': t.panelHelp(title) })
    card.minimize.hidden = floating || !this.#canMinimize(region.name)
    setAttributes(card.minimize, { 'aria-label': folded ? t.expandPanel(title) : t.minimizePanel(title), 'aria-expanded': String(!folded), 'data-state': folded ? 'closed' : 'open' })
    card.menuTrigger.hidden = floating || this.#menuItems(region.name).length === 0
    setAttributes(card.menuTrigger, { 'aria-label': t.panelMenu(title) })
    placeCard(this, card, floating)
    this.#regions.get(region.name)!.element.toggleAttribute('data-floating', floating)
  }

  /** 「更多」菜单的各项：按此刻的布局与能做的事现算。 */
  #menuItems(name: string): MenuNode[] {
    const plan = this.#plan()
    return menuItems(name, {
      abilities: this.#abilities(name),
      layout: this.resolvedLayout,
      plan,
      foldable: this.#foldable(plan),
      rtl: this.#direction() === 'rtl',
      narrow: this.#narrow,
      overflowed: overflowedActions(this.#regions.get(name)?.card?.actions),
    }, this.#translations())
  }

  /** 执行「更多」菜单里选中的一项：被收进「更多」的命令、换位置、浮出 / 停靠、收起 / 展开、隐藏 */
  #runMenuAction(name: string, value: string): void {
    // 菜单值带操作前缀的是被收进「更多」的命令：找到拥有它的命令条并激活
    if (value.startsWith(ACTION_PREFIX)) {
      const id = value.slice(ACTION_PREFIX.length)
      const actions = this.#regions.get(name)?.card?.actions
      const owner = actions ? Array.from(actions.children).map(child => panelActionsOverflow(child)).find(link => link?.overflowed().some(action => action.id === id)) : undefined
      owner?.activate(id)
      return
    }
    const layout = this.resolvedLayout
    const dock = designerPanelDock(layout, name)
    // move: 开头的是换位置：前移 / 后移在选项卡里按可见顺序换到邻居的前后，其余是换到别的停靠位
    if (value.startsWith('move:') && dock !== undefined) {
      const target = value.slice(5)
      // 前移 / 后移：邻居取可见面板里的前一块或后一块，没有邻居就不动；落点按布局里的次序（含隐藏的）算
      if (target === 'up' || target === 'down') {
        const visible = this.#plan().docks[dock].map(region => region.name)
        const at = visible.indexOf(name)
        const neighbour = visible[target === 'up' ? at - 1 : at + 1]
        if (neighbour === undefined)
          return
        const rest = layout.docks[dock].filter(id => id !== name)
        const index = rest.indexOf(neighbour) + (target === 'up' ? 0 : 1)
        this.movePanel(name, dock, index)
      }
      // 换到别的停靠位（排成那一栏的最后一枚选项卡）
      else if ((DESIGNER_LAYOUT_DOCKS as readonly string[]).includes(target)) {
        this.movePanel(name, target as DesignerLayoutDock)
      }
      return
    }
    // 其余是单项操作：浮出、停靠、最小化 / 展开、隐藏
    if (value === 'float')
      this.floatPanel(name)
    else if (value === 'dock')
      this.dockPanel(name)
    else if (value === 'minimize' || value === 'expand')
      this.setPanelMinimized(name, value === 'minimize')
    else if (value === 'hide')
      this.setPanelVisible(name, false)
  }

  /** 面板菜单里能开关的面板：能停靠的面板与画布浮动件，按登记顺序；closable 为 false 的不列。 */
  panelEntries(): readonly DesignerPanelEntry[] {
    const layout = this.resolvedLayout
    const hidden = new Set(layout.hidden)
    const plan = this.#plan()
    const entries: DesignerPanelEntry[] = []
    // 逐个区挑出能在面板菜单里开关的
    for (const region of this.#regionList()) {
      // 只列能停靠的面板与画布浮动件；不可关闭、或被宿主策略藏掉的不列
      if (!(isDesignerDockRegion(region) || region.position === 'overlay') || region.closable === false || this.layoutPolicy?.panels?.[region.name] === 'hidden')
        continue
      const dock = designerPanelDock(layout, region.name)
      const floating = Object.hasOwn(layout.floating, region.name)
      const abilities = designerPanelAbilities(region, this.layoutPolicy)
      let shown = !hidden.has(region.name)
      // 停靠着（含窄屏）的面板：是否「显示」要看它所在的栏
      if (shown && dock !== undefined && (!floating || this.#narrow)) {
        // 窄屏时左右栏看抽屉是否开在这一侧、翻开的是不是它；其余看这一栏有没有在分隔条上收起
        if (this.#narrow && dock !== 'bottom')
          shown = this.#drawer === dock && plan.pages[dock] === region.name
        else
          shown = !layout.collapsed.includes(dock)
      }
      entries.push({
        name: region.name,
        label: tabLabelOf(region),
        ...(region.icon ? { icon: region.icon } : {}),
        shown,
        ...(dock !== undefined ? { dock } : {}),
        minimized: (dock === 'bottom' || floating) && layout.minimized.includes(region.name),
        floating,
        locked: this.layoutPolicy?.locked === true || this.layoutPolicy?.panels?.[region.name] === 'locked',
        movable: abilities.movable,
        floatable: abilities.floatable,
        minimizable: this.#canMinimize(region.name),
      })
    }
    return entries
  }

  /**
   * 开关一块面板：显示着就隐藏、隐藏着就显示并翻到它那一页，派发 layout-change。
   * 所在栏在分隔条上收起着时是把那一栏放回收起前的大小；窄屏时左右两栏的面板是打开它所在那一侧的抽屉并翻到它，
   * 抽屉里正翻开着它时收起抽屉（同时只开一侧）。
   */
  togglePanel(name: string): void {
    const layout = this.resolvedLayout
    const dock = designerPanelDock(layout, name)
    const hidden = layout.hidden.includes(name)
    const floating = Object.hasOwn(layout.floating, name) && !this.#narrow
    // 面板没被隐藏、停在栏里，而那一栏在分隔条上收起着：把那一栏展开就算显示出来，不改显隐
    if (!hidden && dock !== undefined && !floating && !this.#narrow && layout.collapsed.includes(dock)) {
      this.#expand(dock)
      this.activatePanel(name)
      return
    }
    // 窄屏下左右栏的面板：开关所在一侧的抽屉，抽屉里翻开的是别的页时换到它；面板隐藏着就先显示出来
    if (this.#narrow && dock !== undefined && dock !== 'bottom') {
      const open = this.#drawer === dock && !hidden && this.#plan().pages[dock] === name
      this.#drawer = open ? undefined : dock
      // 隐藏着的面板：显示它；显示着的翻到它那一页
      if (hidden)
        this.setPanelVisible(name, true)
      else if (!open)
        this.activatePanel(name)
      this.requestUpdate()
      return
    }
    this.setPanelVisible(name, hidden)
  }

  /**
   * 翻到一块面板那一页，下栏收成一行时一并展开。面板隐藏着、浮着、没登记，或已经翻开着时什么都不做。
   * 布局锁定时照常换页，只是不派发 layout-change。
   */
  activatePanel(name: string): void {
    const layout = this.resolvedLayout
    const plan = this.#plan()
    const dock = designerPanelDock(layout, name)
    // 不在哪一栏的选项卡里
    if (dock === undefined || !plan.docks[dock].some(region => region.name === name))
      return
    const folded = dock === 'bottom' && this.#folded(plan)
    // 已经翻开着，也不用展开
    if (plan.pages[dock] === name && !folded)
      return
    this.#commit(withDesignerPanelActive(layout, name), folded ? 'minimize' : 'activate')
  }

  /** 显示或隐藏一块面板，显示时翻到它那一页。宿主锁定了它、或它不能隐藏时什么都不做。 */
  setPanelVisible(name: string, visible: boolean): void {
    const abilities = this.#abilities(name)
    // 不能隐藏，或被宿主策略藏掉：不动
    if (!abilities?.closable || (this.layoutPolicy?.panels?.[name] === 'hidden'))
      return
    const label = this.#labelOf(name)
    this.#commit(withDesignerPanelVisible(this.resolvedLayout, name, visible), 'toggle')
    // 隐藏时向读屏播报
    if (!visible)
      this.announce(this.#translations().announceHidden(label))
  }

  /** 把一块面板并进某一栏的选项卡、排在第 index 位（按布局里那一栏的先后算，含隐藏的；缺省末尾）并翻到它，浮着的一并吸回。 */
  movePanel(name: string, dock: DesignerLayoutDock, index?: number): void {
    // 不允许移动
    if (!this.#abilities(name)?.movable)
      return
    const next = withDesignerPanelMoved(this.resolvedLayout, name, dock, index)
    // 布局真的变了才播报
    if (this.#commit(next, 'move')) {
      const position = this.#plan().docks[dock].findIndex(region => region.name === name) + 1
      this.announce(this.#translations().announceMoved(this.#labelOf(name), this.#dockLabel(dock), position))
    }
  }

  /** 收起或展开：浮出的小窗收成标题栏，停在下栏的连整栏一起收成选项卡一行；停在左右两栏的不能收起。 */
  setPanelMinimized(name: string, minimized: boolean): void {
    // 此刻不能收起
    if (!this.#canMinimize(name))
      return
    if (this.#commit(withDesignerPanelMinimized(this.resolvedLayout, name, minimized), 'minimize')) {
      const t = this.#translations()
      this.announce(minimized ? t.announceMinimized(this.#labelOf(name)) : t.announceExpanded(this.#labelOf(name)))
    }
  }

  /** 浮出成小窗；rect（相对外框左上角的像素）不给时按它所在一栏此刻的大小放在画布中间。 */
  floatPanel(name: string, rect?: DesignerLayoutRect): void {
    // 不允许浮出
    if (!this.#abilities(name)?.floatable)
      return
    const dock = designerPanelDock(this.resolvedLayout, name)
    const next = withDesignerPanelFloating(this.resolvedLayout, name, clampFloat(this, rect ?? defaultFloatRect(this, dock === undefined ? undefined : this.#docks?.[dock].stack, this.#parts?.body)))
    // 布局真的变了才播报
    if (this.#commit(next, 'float'))
      this.announce(this.#translations().announceFloated(this.#labelOf(name)))
  }

  /** 把浮出的小窗吸回原来的栏，翻到它那一页。 */
  dockPanel(name: string): void {
    const layout = this.resolvedLayout
    // 面板没有浮出，或不允许浮出
    if (!Object.hasOwn(layout.floating, name) || !this.#abilities(name)?.floatable)
      return
    if (this.#commit(withDesignerPanelFloating(layout, name, undefined), 'dock')) {
      const dock = designerPanelDock(layout, name)
      // 有停靠位才播报
      if (dock !== undefined)
        this.announce(this.#translations().announceDocked(this.#labelOf(name), this.#dockLabel(dock)))
    }
  }

  /**
   * 把显示着的面板亮出来：翻到它那一页；收在窄屏抽屉里的打开抽屉，所在栏在分隔条上收起的放回，收起的下栏与小窗展开。
   * 面板隐藏着、没登记或被宿主藏掉时返回 false。引导与问题定位用。
   */
  revealPanel(name: string): boolean {
    const region = this.#regionOf(name)
    const layout = this.resolvedLayout
    // 没登记、隐藏着或被宿主策略藏掉：亮不出来
    if (!region || layout.hidden.includes(name) || this.layoutPolicy?.panels?.[name] === 'hidden')
      return false
    const dock = designerPanelDock(layout, name)
    // 没有停靠位（画布浮动件）：本来就亮着
    if (dock === undefined)
      return true
    // 窄屏下左右栏的面板：打开它所在一侧的抽屉
    if (this.#narrow && dock !== 'bottom') {
      // 抽屉没开在这一侧才去开
      if (this.#drawer !== dock) {
        this.#drawer = dock
        this.requestUpdate()
      }
    }
    // 没浮出且所在栏在分隔条上收起着：展开那一栏
    else if (!Object.hasOwn(layout.floating, name) && layout.collapsed.includes(dock)) {
      this.#expand(dock)
    }
    // 停在栏里的翻到它那一页；浮着的收成标题栏时展开
    if (this.#narrow || !Object.hasOwn(layout.floating, name))
      this.activatePanel(name)
    else if (layout.minimized.includes(name))
      this.#commit(withDesignerPanelMinimized(this.resolvedLayout, name, false), 'minimize')
    return true
  }

  /** 有面板显示着就全部隐藏，否则放回全部隐藏前的那一组（刷新以后按缺省显示）；不动工具栏与状态栏。 */
  toggleAllPanels(): void {
    // 布局锁定：不动
    if (this.layoutPolicy?.locked)
      return
    const layout = this.resolvedLayout
    const closable = this.panelEntries().filter(entry => !entry.locked).map(entry => entry.name)
    const anyShown = closable.some(name => !layout.hidden.includes(name))
    // 有面板显示着：全部隐藏，并记下此前隐藏的集合，以便恢复
    if (anyShown) {
      this.#stash = layout.hidden
      this.#commit({ ...layout, hidden: [...new Set([...layout.hidden, ...closable])] }, 'toggle')
      return
    }
    // 全都隐藏着：放回之前的集合（没记过就用缺省隐藏集）；被锁定的面板保持原状
    const back = this.#stash ?? this.#defaults().hidden
    this.#stash = undefined
    const locked = layout.hidden.filter(name => !closable.includes(name))
    this.#commit({ ...layout, hidden: [...new Set([...locked, ...back.filter(name => closable.includes(name))])] }, 'toggle')
  }

  /** 各面板的显隐回到缺省；位置与大小不动。 */
  restorePanels(): void {
    // 布局锁定：不动
    if (this.layoutPolicy?.locked)
      return
    const layout = this.resolvedLayout
    const locked = new Set(this.panelEntries().filter(entry => entry.locked).map(entry => entry.name))
    const defaults = new Set(this.#defaults().hidden)
    const hidden = [...new Set([...layout.hidden.filter(name => locked.has(name)), ...[...defaults].filter(name => !locked.has(name))])]
    this.#stash = undefined
    this.#commit({ ...layout, hidden }, 'toggle')
  }

  /** 整份布局回到缺省（宿主的 defaultLayout 或内置缺省）：显隐、停靠、先后、翻开的页、大小、收起、浮出一起复原。 */
  resetLayout(): void {
    // 布局锁定：不动
    if (this.layoutPolicy?.locked)
      return
    this.#stash = undefined
    this.#commit(this.#defaults(), 'reset', true)
  }

  /** 读屏播报一句（礼貌级），经 core 的页面级播报器。 */
  announce(message: string): void {
    announceToPage(message, { document: this.ownerDocument })
  }

  /** 缺省布局：宿主的 defaultLayout 或内置缺省 */
  #defaults(): ResolvedDesignerLayout {
    return defaultDesignerLayout(this.#regionList(), this.defaultLayout, this.layoutPolicy)
  }

  /** 面板的显示名：标题优先，其次标签，最后区名 */
  #labelOf(name: string): string {
    const region = this.#regionOf(name)
    return region === undefined ? name : tabLabelOf(region)
  }

  /** 停靠位的名字（用于读屏播报与选项卡行的名字）：底部固定，左右按书写方向换算 */
  #dockLabel(dock: DesignerLayoutDock): string {
    const t = this.#translations()
    const rtl = this.#direction() === 'rtl'
    // 底部固定；左右看方向：start 在从左往右写时是左边，从右往左写时是右边
    if (dock === 'bottom')
      return t.dockBottom
    return (dock === 'start') !== rtl ? t.dockLeft : t.dockRight
  }

  /**
   * 换成新布局：当场重排，再派发 layout-change；布局锁定时不派发（锁定时只有翻页会走到这里）。
   * 和此刻那份一样时什么都不做、返回 false；rebuild 为真时一样也重建结构（不派发）。
   */
  #commit(next: ResolvedDesignerLayout, reason: DesignerLayoutChangeReason, rebuild = false): boolean {
    const same = this.#state !== undefined && designerLayoutEquals(next, this.#state)
    // 布局没变且不要求重建：什么都不做
    if (same && !rebuild)
      return false
    this.#state = next
    this.#relayout(rebuild)
    // 布局没锁定才派发
    if (!this.layoutPolicy?.locked)
      this.#flush(reason)
    this.requestUpdate()
    return !same
  }

  /** 把还没派发的布局派发出去。 */
  #flush(reason: DesignerLayoutChangeReason): void {
    const state = this.#state
    // 已经派发过这份布局：不重复派发
    if (state === undefined || designerLayoutEquals(state, this.#emitted))
      return
    this.#emitted = state
    this.layout = state
    this.#recordInputs()
    emitEvent(this, 'layout-change', { layout: state, reason })
  }

  /** 这一轮各位置显示的区。 */
  #plan(): Plan {
    return planFrame(this.#regionList(), this.resolvedLayout, this.layoutPolicy, this.#narrow, name => this.#hasContent(name))
  }

  /** 记下分隔条报来的一栏大小：收到 0 记作收起，保留收起前的大小。 */
  #record(dock: DesignerLayoutDock, size: number, built: number): void {
    const layout = this.resolvedLayout
    const collapsed = size <= COLLAPSED_SIZE
    const kept = collapsed ? (layout.sizes[dock] ?? (built > COLLAPSED_SIZE ? built : undefined)) : size
    this.#state = withDesignerDockSize(layout, dock, kept, collapsed)
  }

  /** 把收起的栏按收起前的大小放回：重排一次；refocus 给了就把焦点放回重排后的那条分隔条。 */
  #expand(dock: DesignerLayoutDock, refocus?: FrameTriggerRef): void {
    this.#state = withDesignerDockSize(this.resolvedLayout, dock, undefined, false)
    this.#refocus = refocus
    this.#relayout(true)
    this.#flush('resize')
    this.requestUpdate()
  }

  /** 重排后把焦点放回刚才按着的那条分隔条。 */
  #restoreFocus(): void {
    const refocus = this.#refocus
    this.#refocus = undefined
    // 没有等着还回焦点的分隔条
    if (refocus === undefined)
      return
    const splitter = this.#splitters.find(item => item.element.getAttribute('orientation') === refocus.orientation)?.element
    const trigger = splitter?.querySelector<HTMLElement>(`:scope > [data-xh-part="root"] > [data-xh-part="resize-trigger"][index="${refocus.index}"]`)
    // 分隔条与触发器都找到了：等它渲染完再聚焦
    if (splitter && trigger)
      void splitter.updateComplete.then(() => trigger.focus())
  }

  /** 一栏的下限（百分比）：各页登记的（没登记的按缺省下限）与尺寸槽算出的取最大的。 */
  #minOf(dock: DesignerLayoutDock, regions: readonly DesignerFrameRegion[]): number {
    return Math.max(...regions.map(region => region.minSize ?? DEFAULT_MIN_SIZE), this.#measuredMin[dock] ?? 0)
  }

  /** 一栏的大小：布局里记着的，没有就取各页登记的最大的；夹在它的下限与 room 之间，room 是中间区留够下限后还剩的百分比。 */
  #sizeOf(dock: DesignerLayoutDock, regions: readonly DesignerFrameRegion[], room: number): number {
    const min = this.#minOf(dock, regions)
    const registered = regions.flatMap(region => region.size ?? [])
    const wanted = this.resolvedLayout.sizes[dock] ?? (registered.length > 0 ? Math.max(...registered) : DEFAULT_DOCK_SIZE)
    return Math.min(Math.max(wanted, min), Math.max(min, room))
  }

  /** 中间一列的区：一个时直接放进去，几个时上下排列并以分隔条隔开。 */
  #centerStack(regions: readonly DesignerFrameRegion[]): HTMLElement {
    const nodes = regions.map(region => this.#regions.get(region.name)!.element)
    const stack = createAuthoredElement(this.ownerDocument, 'div', { 'data-scope': SCOPE, 'data-part': 'stack', 'data-position': 'center' })
    // 只有一个：直接放进去，不加分隔条
    if (regions.length < 2) {
      stack.append(...nodes)
      return stack
    }
    const shares = this.resolvedLayout.sizes.panels ?? {}
    const min = stackMinSize(regions.length)
    const sizes = normalizeShares(regions.map(region => shares[region.name] ?? 100 / regions.length), min)
    const panels: FramePanel[] = regions.map((region, index) => ({ node: nodes[index]!, id: region.name, size: sizes[index]!, min: Math.min(min, sizes[index]!) }))
    stack.append(this.#splitter('vertical', panels, regions.slice(0, -1).map(region => region.name), (next) => {
      this.#state = withDesignerPanelShares(this.resolvedLayout, Object.fromEntries(regions.map((region, index) => [region.name, next[index]!])))
    }))
    return stack
  }

  /**
   * 两块以上面板的 <xh-splitter>：sizes 与 panels 按面板顺序，triggers 为每条分隔条名称里的区名，record 记下拖动中的大小，
   * 松手时派发 layout-change。collapsible 的面板在分隔条上双击或按 Enter 收起与展开；collapsed 的面板建出来就收着，
   * 这个分隔条不知道它收起前的大小，在它两侧双击或按 Enter 时由外框按记下的大小放回。fixed 的面板大小钉死。
   */
  #splitter(orientation: 'horizontal' | 'vertical', panels: readonly FramePanel[], triggers: readonly FrameSplitterTarget[], record: (sizes: readonly number[]) => void): HTMLElement {
    const splitter = createSplitter(this.ownerDocument, orientation, this.#direction(), panels)
    this.#splitters.push({ element: splitter, triggers })
    // 在分隔条上双击或按 Enter：把建出来就收着的那一栏展开
    const expandBuiltCollapsed = (event: Event): void => {
      // 键盘上只认 Enter；双击不限键
      if (event.type === 'keydown' && (event as KeyboardEvent).key !== 'Enter')
        return
      const trigger = (event.target as Element).closest('[data-xh-part="resize-trigger"]')
      // 不是本分隔条自己的触发器：交给原处理者
      if (!trigger || trigger.closest('xh-splitter') !== splitter)
        return
      const index = Number(trigger.getAttribute('index'))
      // 找两侧里「建出来就收着」、且布局里仍记着收起的那一栏
      const side = [panels[index], panels[index + 1]].find(panel => panel?.collapsed === true && this.resolvedLayout.collapsed.includes(panel.id as DesignerLayoutDock))
      // 两侧都不是这种栏：交给分隔条自己处理
      if (side === undefined)
        return
      event.preventDefault()
      event.stopPropagation()
      this.#expand(side.id as DesignerLayoutDock, { orientation, index })
    }
    splitter.addEventListener('dblclick', expandBuiltCollapsed, true)
    splitter.addEventListener('keydown', expandBuiltCollapsed, true)
    splitter.addEventListener('pointerdown', () => {
      this.#resizing = true
    }, true)
    splitter.addEventListener('sizes-change-end', (event) => {
      event.stopPropagation()
      // 只认本分隔条自己的事件
      if (event.target !== splitter)
        return
      this.#resizing = false
      // 布局没锁定才派发
      if (!this.layoutPolicy?.locked)
        this.#flush('resize')
    })
    splitter.addEventListener('sizes-change', (event) => {
      event.stopPropagation()
      // 只认本分隔条自己的事件
      if (event.target !== splitter)
        return
      record((event as CustomEvent<{ sizes: number[] }>).detail.sizes)
      // 指针拖动中的大小等松手再派发；方向键调的、在分隔条上收起或放回的当场派发
      const collapsed = this.#state !== undefined && this.#emitted !== undefined && this.#state.collapsed.join() !== this.#emitted.collapsed.join()
      // 指针拖动中的大小等松手再派发；方向键调整、在分隔条上收起或放回的当场派发；布局锁定时都不派发
      if ((!this.#resizing || collapsed) && !this.layoutPolicy?.locked)
        this.#flush('resize')
    })
    return splitter
  }

  /** 按计划重排整体结构：给各区标位置，铺顶部、菜单栏 / 状态栏，再铺画布与底栏，窄屏用抽屉装左右栏、宽屏用左中右三栏分隔条，最后同步浮出的小窗 */
  #build(parts: Parts, plan: Plan): void {
    this.#splitters = []
    // 菜单栏、顶部工具栏、画布、状态栏各区标上所在位置
    for (const position of ['menubar', 'top', 'center', 'status'] as const) {
      for (const region of plan[position])
        this.#regions.get(region.name)!.element.setAttribute('data-position', position)
    }
    // 三栏的各区标上所在的栏
    for (const dock of DESIGNER_LAYOUT_DOCKS) {
      for (const region of plan.docks[dock])
        this.#regions.get(region.name)!.element.setAttribute('data-position', dock)
    }
    const docks = this.#ensureDocks()
    // 三栏的页按布局增删、排好先后
    for (const dock of DESIGNER_LAYOUT_DOCKS)
      syncDock(docks[dock], plan.docks[dock], this.#regions)
    parts.top.replaceChildren(...plan.top.map(region => this.#regions.get(region.name)!.element))
    parts.top.hidden = plan.top.length === 0
    // 菜单栏与状态栏：显示的放进条带；不显示的仍留在文档里（隐藏），作者内容才能搬进段里判断有没有内容
    for (const position of ZONED_POSITIONS) {
      const strip = parts[position]
      strip.replaceChildren(...plan[position].map(region => this.#regions.get(region.name)!.element))
      strip.hidden = plan[position].length === 0
      // 不显示的分段区仍要在文档里，作者内容搬进它的段里才看得到有没有内容
      for (const region of this.#regionList().filter(item => item.position === position && !plan[position].includes(item))) {
        const element = this.#regions.get(region.name)!.element
        element.hidden = true
        strip.append(element)
      }
      for (const region of plan[position])
        this.#regions.get(region.name)!.element.hidden = false
    }
    placeOverlays(parts, plan, this.#regionList(), this.#regions)

    const height = this.#bodyHeight
    let main: HTMLElement = this.#centerStack(plan.center)
    const bottomRegions = plan.docks.bottom
    // 有底栏：画布与底栏用上下分隔条隔开；底栏收成选项卡一行时高度钉死
    if (bottomRegions.length > 0) {
      const collapsed = this.resolvedLayout.collapsed.includes('bottom')
      const folded = this.#folded(plan)
      const foldedSize = folded && height > 0 && this.#foldedHeight > 0 ? Math.min(this.#foldedHeight / height * 100, 100 - CENTER_MIN_SIZE) : 0
      const fixed = !collapsed && foldedSize > 0
      const bottom = collapsed ? 0 : fixed ? foldedSize : this.#sizeOf('bottom', bottomRegions, 100 - CENTER_MIN_SIZE)
      main = this.#splitter('vertical', [
        { node: main, id: 'center', size: 100 - bottom, min: CENTER_MIN_SIZE },
        fixed
          ? { node: docks.bottom.stack, id: 'bottom', size: bottom, min: bottom, fixed: true }
          : { node: docks.bottom.stack, id: 'bottom', size: bottom, min: this.#minOf('bottom', bottomRegions), collapsible: true, collapsed },
      ], [{ column: 'bottom' }], (next) => {
        // 收成一行时大小是钉死的，不记录
        if (!folded)
          this.#record('bottom', next[1]!, bottom)
      })
    }

    // 窄屏：中间一列占满整行，左右两栏收进抽屉
    if (this.#narrow) {
      // 窄屏：中间一列占满整行，左右两栏收进抽屉
      const drawers: HTMLElement[] = []
      // 逐侧建抽屉
      for (const position of ['start', 'end'] as const) {
        const regions = plan.docks[position]
        // 这一侧没有面板：清空抽屉内容
        if (regions.length === 0) {
          this.#drawers[position]?.body.replaceChildren()
          continue
        }
        const drawer = this.#ensureDrawer(position)
        drawer.body.replaceChildren(docks[position].stack)
        drawers.push(drawer.element)
      }
      parts.body.replaceChildren(createAuthoredElement(this.ownerDocument, 'div', { 'data-scope': SCOPE, 'data-part': 'main' }, [main]), ...drawers)
      this.#syncFloats(plan)
      return
    }

    const row: FramePanel[] = []
    const triggers: FrameSplitterTarget[] = []
    const startRegions = plan.docks.start
    const endRegions = plan.docks.end
    const startCollapsed = this.resolvedLayout.collapsed.includes('start')
    const endCollapsed = this.resolvedLayout.collapsed.includes('end')
    const start = startRegions.length > 0 && !startCollapsed ? this.#sizeOf('start', startRegions, 100 - CENTER_MIN_SIZE - (endRegions.length > 0 && !endCollapsed ? this.#minOf('end', endRegions) : 0)) : 0
    const end = endRegions.length > 0 && !endCollapsed ? this.#sizeOf('end', endRegions, 100 - CENTER_MIN_SIZE - start) : 0
    // 有左栏就放进行里，并给它一条分隔条触发器
    if (startRegions.length > 0) {
      row.push({ node: docks.start.stack, id: 'start', size: start, min: this.#minOf('start', startRegions), collapsible: true, collapsed: startCollapsed })
      triggers.push({ column: 'start' })
    }
    row.push({ node: createAuthoredElement(this.ownerDocument, 'div', { 'data-scope': SCOPE, 'data-part': 'main' }, [main]), id: 'center', size: 100 - start - end, min: CENTER_MIN_SIZE })
    // 有右栏就放进行里，并给它一条分隔条触发器
    if (endRegions.length > 0) {
      row.push({ node: docks.end.stack, id: 'end', size: end, min: this.#minOf('end', endRegions), collapsible: true, collapsed: endCollapsed })
      triggers.push({ column: 'end' })
    }
    parts.body.replaceChildren(row.length > 1
      ? this.#splitter('horizontal', row, triggers, (next) => {
          row.forEach((panel, index) => {
            // 只记左右栏的大小，画布的不记
            if (panel.id === 'start' || panel.id === 'end')
              this.#record(panel.id, next[index]!, panel.size)
          })
        })
      : row[0]!.node)
    this.#syncFloats(plan)
  }

  /** 浮出的面板：按此刻要浮着的面板建好或撤掉小窗，把面板搬进小窗。 */
  #syncFloats(plan: Plan): void {
    const parts = this.#parts!
    const wanted = new Set(plan.floating.map(region => region.name))
    // 小窗对应的面板不再浮出：撤掉
    for (const [name, float] of [...this.#floats]) {
      // 这个面板已不在浮出名单里
      if (!wanted.has(name)) {
        float.element.remove()
        this.#floats.delete(name)
      }
    }
    // 逐个浮出的面板：没有小窗就建，并把面板搬进去
    for (const region of plan.floating) {
      let float = this.#floats.get(region.name)
      // 还没有这块面板的小窗：建一个
      if (!float) {
        float = this.#createFloat(region.name)
        this.#floats.set(region.name, float)
      }
      // 小窗还没挂上：挂到小窗层里
      if (float.element.parentElement !== parts.floats)
        parts.floats.append(float.element)
      const regionParts = this.#regions.get(region.name)!
      const element = regionParts.element
      element.setAttribute('data-position', 'float')
      // 面板还没在小窗里：搬进去
      if (element.parentElement !== float.body)
        float.body.append(element)
      // 帮助钮放进小窗的标题栏，排在停靠钮前面
      if (regionParts.card && regionParts.card.help.parentElement !== float.header)
        float.header.insertBefore(regionParts.card.help, float.dock)
    }
    this.#placeFloats()
  }

  /** 一个小窗：结构由 createFloatParts 建，这里接上停靠钮、挪动与改尺、拖标题栏、收拢与关闭。 */
  #createFloat(name: string): FrameFloat {
    const float = createFloatParts(this.ownerDocument, name)
    const { element } = float
    float.dock.addEventListener('click', () => this.dockPanel(name))
    // 只认小窗自己的事件：拦住冒泡，别的小窗里的同名事件不处理
    const stop = (event: Event): boolean => {
      if (event.target !== element)
        return false
      event.stopPropagation()
      return true
    }
    element.addEventListener('position-change', (event) => {
      // 小窗被挪：换算成相对外框的坐标记进布局
      if (!stop(event))
        return
      const { position } = (event as CustomEvent<{ position: { x: number, y: number } }>).detail
      const box = this.getBoundingClientRect()
      const current = this.resolvedLayout.floating[name]
      // 这块面板已经不在浮出布局里
      if (!current)
        return
      this.#moveFloat(name, { ...current, x: position.x - box.left, y: position.y - box.top })
    })
    element.addEventListener('dimensions-change', (event) => {
      // 小窗被改尺：把新宽高记进布局
      if (!stop(event))
        return
      const { dimensions } = (event as CustomEvent<{ dimensions: { width: number, height: number } }>).detail
      const current = this.resolvedLayout.floating[name]
      // 这块面板已经不在浮出布局里
      if (!current)
        return
      this.#moveFloat(name, { ...current, width: dimensions.width, height: dimensions.height })
    })
    // 开始拖标题栏：显示停靠提示
    element.addEventListener('drag-start', (event) => {
      if (stop(event))
        this.#startFloatDrag(name, (event as CustomEvent<FloatDragPoint>).detail)
    })
    element.addEventListener('drag-end', (event) => {
      // 松开标题栏：吸回停靠处或派发新位置
      if (stop(event))
        this.#endFloatDrag(name, (event as CustomEvent<FloatDragPoint & { canceled: boolean }>).detail)
    })
    element.addEventListener('window-state-change', (event) => {
      // 小窗最小化 / 还原：同步到布局的收起状态
      if (!stop(event))
        return
      const { windowState } = (event as CustomEvent<{ windowState: string }>).detail
      this.#commit(withDesignerPanelMinimized(this.resolvedLayout, name, windowState === 'minimized'), 'minimize')
    })
    element.addEventListener('open-change', (event) => {
      // 小窗被关掉：隐藏对应的面板
      if (!stop(event))
        return
      // 只有收起（关闭）才算
      if (!(event as CustomEvent<{ open: boolean }>).detail.open)
        this.setPanelVisible(name, false)
    })
    return float
  }

  /** 小窗挪了或改了尺：夹在外框里，记进布局；拖标题栏时等松手，其余停一会儿再派发。 */
  #moveFloat(name: string, rect: DesignerLayoutRect): void {
    const clamped = clampFloat(this, rect)
    this.#state = withDesignerPanelFloating(this.resolvedLayout, name, clamped)
    this.#placeFloats()
    // 清掉上一次还没到点的派发计时
    if (this.#floatTimer !== undefined)
      clearTimeout(this.#floatTimer)
    this.#floatTimer = undefined
    // 正在拖标题栏：等松手再派发，不排计时
    if (this.#floatDrag?.name === name)
      return
    this.#floatTimer = setTimeout(() => {
      this.#floatTimer = undefined
      // 布局没锁定才派发
      if (!this.layoutPolicy?.locked)
        this.#flush('float')
    }, FLOAT_SETTLE)
  }

  /** 开始拖小窗的标题栏：能挪的面板跟着指针画停靠条与插入线。 */
  #startFloatDrag(name: string, point: FloatDragPoint): void {
    this.#floatDrag?.release()
    const rect = this.resolvedLayout.floating[name]
    // 窄屏、没有浮出矩形、或不允许移动：没有停靠提示可显示，只占个位等松手
    if (this.#narrow || !rect || !this.#abilities(name)?.movable) {
      this.#floatDrag = { name, payload: undefined, release: () => {} }
      return
    }
    const payload: PanelDragPayload = { kind: 'designer-panel', frame: this, id: name, grab: { x: 0, y: 0 }, size: { width: rect.width, height: rect.height } }
    const doc = this.ownerDocument
    const move = (event: PointerEvent): void => {
      this.#showDrop({ x: event.clientX, y: event.clientY }, payload, true)
    }
    doc.addEventListener('pointermove', move, true)
    this.#floatDrag = { name, payload, release: () => doc.removeEventListener('pointermove', move, true) }
    this.#showDrop({ x: point.clientX, y: point.clientY }, payload, true)
  }

  /** 松开小窗的标题栏：松在停靠处就吸回到那里，否则派发挪动；取消时只派发已经挪到的位置。 */
  #endFloatDrag(name: string, point: FloatDragPoint & { canceled: boolean }): void {
    const drag = this.#floatDrag
    // 不是当前这一次的拖动
    if (drag?.name !== name)
      return
    this.#floatDrag = undefined
    drag.release()
    const drop = drag.payload && !point.canceled ? this.#showDrop({ x: point.clientX, y: point.clientY }, drag.payload, true) : undefined
    this.#dragLeave()
    // 松在停靠处：吸回到那里
    if (drop?.kind === 'dock') {
      const next = withDesignerPanelMoved(this.resolvedLayout, name, drop.dock, drop.index)
      if (this.#commit(next, 'dock'))
        this.announce(this.#translations().announceDocked(this.#labelOf(name), this.#dockLabel(drop.dock)))
      return
    }
    // 其余情况按小窗此刻的位置派发
    if (!this.layoutPolicy?.locked)
      this.#flush('float')
  }

  /** 小窗按布局落位：相对外框的坐标换成视口坐标。 */
  #placeFloats(): void {
    placeFloats(this, this.resolvedLayout, this.#floats)
  }

  /** 按住选项卡（或选项卡行的空白处）开始拖：过了激活距离才算拖，松在停靠处换栏或调先后，松在画布上浮出。 */
  #startPanelDrag(event: PointerEvent, name: string, dock: DockParts): void {
    // 只认主键；窄屏不拖
    if (event.button !== 0 || this.#narrow)
      return
    const abilities = this.#abilities(name)
    const region = this.#regionOf(name)
    // 面板既不能移动也不能浮出：不开始
    if (!region || !abilities || !(abilities.movable || abilities.floatable))
      return
    const stack = dock.stack.getBoundingClientRect()
    const size = floatSize(this, dock.stack)
    const icon = createAuthoredElement(this.ownerDocument, 'xh-icon', { 'aria-hidden': 'true' }) as HTMLElement & { icon?: IconRecord }
    icon.icon = region.icon
    startDrag<PanelDragPayload>(event, {
      // 浮出时让指针落在小窗的标题栏上：横向保持按下处在这一栏里的位置，不超过小窗的一半
      payload: { kind: 'designer-panel', frame: this, id: name, grab: { x: Math.min(Math.max(event.clientX - stack.left, 0), size.width / 2), y: Math.max(event.clientY - stack.top, 0) }, size },
      source: dock.pages.get(name)?.trigger ?? dock.bar,
      preview: createAuthoredElement(this.ownerDocument, 'div', { 'data-scope': SCOPE, 'data-part': 'drag-tab' }, [...(region.icon ? [icon] : []), tabLabelOf(region)]),
      onEnd: () => this.#dragLeave(),
    })
  }

  /** 是不是本外框自己的面板拖动 */
  #isOwnPanelDrag(payload: unknown): payload is PanelDragPayload {
    return typeof payload === 'object' && payload !== null && (payload as PanelDragPayload).kind === 'designer-panel' && (payload as PanelDragPayload).frame === this
  }

  /** 拖动经过外框：只认自己的面板拖动，有可落的位置才接受 */
  #dragOver(point: { x: number, y: number }, payload: unknown): { accept: boolean } {
    // 别的外框或别的东西的拖动：不接受
    if (!this.#isOwnPanelDrag(payload))
      return { accept: false }
    return { accept: this.#showDrop(point, payload, false) !== undefined }
  }

  /**
   * 盖上落点层，按指针下的落点点亮停靠条或画出插入线、落位框，返回会改布局的落点。
   * floating 为 true 时拖的是小窗：只认停靠处，停回原处也算（吸回）。
   */
  #showDrop(point: { x: number, y: number }, payload: PanelDragPayload, floating: boolean): PanelDrop | undefined {
    this.#drop = showDrop(point, payload, floating, {
      frame: this,
      parts: this.#parts!,
      docks: this.#ensureDocks(),
      abilities: this.#abilities(payload.id),
      layout: this.resolvedLayout,
      plan: this.#plan(),
      rtl: this.#direction() === 'rtl',
    })
    return this.#drop
  }

  /** 放下：有落点就按落点浮出或换栏调序，最后清掉落点提示 */
  #dragDrop(_point: { x: number, y: number }, payload: unknown): void {
    const drop = this.#drop
    this.#dragLeave()
    // 不是自己的拖动，或没有落点：不处理
    if (!this.#isOwnPanelDrag(payload) || drop === undefined)
      return
    // 落在画布上：浮出；落在栏里：换栏或调先后
    if (drop.kind === 'float')
      this.floatPanel(payload.id, drop.rect)
    else
      this.movePanel(payload.id, drop.dock, drop.index)
  }

  /** 拖动离开或结束：清掉落点与提示线 */
  #dragLeave(): void {
    this.#drop = undefined
    this.toggleAttribute('data-panel-drag', false)
    const parts = this.#parts
    // 骨架还在才有提示线
    if (parts)
      parts.dropLine.hidden = true
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'xh-designer-frame': XhDesignerFrameElement
  }
}
