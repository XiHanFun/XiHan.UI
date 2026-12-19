/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// <xh-designer-tour>：设计器的新手引导。库内 xh-tour 包一层：designer-shell 的通用步骤（欢迎、菜单栏、工具栏、物料、画布、属性、
// 问题、状态栏、设置）加上设计器交进来的各款与扩展的步骤，按 order 排；目标是外框的面板、区、工具栏上的命令、菜单栏上的菜单或选择器，
// 目标面板隐藏或不在外框里的那一步跳过，进入一步前让外框把面板亮出来（展开收起的栏、标题条，窄屏时开抽屉）。
// 引导限在外框里：遮罩只盖外框，高亮框裁在外框里，页面别处照常可用；同一页只跑一个引导。
// 收起时派发 tour-end：走完是 complete，跳过或 Esc 是 skip，关闭钮或 stop() 是 close；焦点回到开始时持有它的元素，
// 那个元素已不在文档里时退回外框画布区里能聚焦的第一个。

import type { PropertyValues } from '@xihan-ui/web-components/authoring'
import type { XhDesignerFrameElement } from '../frame/frame-element'
import type { DesignerTourTranslations } from '../translations'
import type { DesignerTourStepView, DesignerTourTarget } from './tour'
import { getTabbables } from '@xihan-ui/core'
import { BOOLEAN_CONVERTER, createAuthoredElement, createGeneratedElement, emitEvent, setText, XhConfigController, XhReactiveElement } from '@xihan-ui/web-components/authoring'
import { defineTourElements } from '../internal/ui-elements'

/** 引导派发的事件。 */
export interface DesignerTourEventMap {
  /** 引导收起了：reason 是 complete（走完）、skip（跳过或 Esc）或 close（关闭钮或 stop()）；step 是收起时那一步的 id。 */
  'tour-end': CustomEvent<{ reason: 'complete' | 'skip' | 'close', step: string | undefined }>
}

const DEFAULT_TRANSLATIONS: DesignerTourTranslations = {
  prev: 'Back',
  next: 'Next',
  finish: 'Done',
  skip: 'Skip',
  close: 'Close tour',
  progress: (step, count) => `Step ${step} of ${count}`,
  welcomeTitle: 'Welcome',
  welcomeDescription: 'A quick look at the parts of the designer. You can take this tour again from the settings.',
  menubarTitle: 'Menu bar',
  menubarDescription: 'Common commands are grouped into menus: File has Save (Ctrl/⌘+S), Open and Settings; Edit has undo and the clipboard; View switches between design and preview and has zoom, panels and appearance; Help has the tour, keyboard shortcuts and About. Press F10 to move into and out of the menu bar.',
  toolbarTitle: 'Toolbar',
  toolbarDescription: 'Frequently used commands. You can choose which buttons to show in the settings.',
  paletteTitle: 'Palette',
  paletteDescription: 'Drag an item onto the canvas, or click it to add it.',
  canvasTitle: 'Canvas',
  canvasDescription: 'Select, move and resize what you are designing here.',
  propertiesTitle: 'Properties',
  propertiesDescription: 'Edit the selected object.',
  issuesTitle: 'Problems',
  issuesDescription: 'Problems found in the design. Select one to go to it.',
  statusTitle: 'Status bar',
  statusDescription: 'What is selected and the current zoom.',
  settingsTitle: 'Settings',
  settingsDescription: 'Settings are in the File menu (Ctrl/⌘+,): change the theme, panel layout and toolbar buttons there. To take this tour again, start it from the Help menu.',
}

const TAG = 'xh-designer-tour'
const SCOPE = 'designer-tour'

type TextKey = { [K in keyof DesignerTourTranslations]: DesignerTourTranslations[K] extends string ? K : never }[keyof DesignerTourTranslations]

/** designer-shell 的通用步骤。 */
const BUILTIN_STEPS: readonly { readonly id: string, readonly target?: DesignerTourTarget, readonly order: number, readonly title: TextKey, readonly description: TextKey }[] = [
  { id: 'shell.welcome', order: 0, title: 'welcomeTitle', description: 'welcomeDescription' },
  { id: 'shell.menubar', target: { region: 'menubar' }, order: 5, title: 'menubarTitle', description: 'menubarDescription' },
  { id: 'shell.toolbar', target: { region: 'toolbar' }, order: 10, title: 'toolbarTitle', description: 'toolbarDescription' },
  { id: 'shell.palette', target: { panel: 'palette' }, order: 20, title: 'paletteTitle', description: 'paletteDescription' },
  { id: 'shell.canvas', target: { region: 'canvas' }, order: 30, title: 'canvasTitle', description: 'canvasDescription' },
  { id: 'shell.properties', target: { panel: 'properties' }, order: 40, title: 'propertiesTitle', description: 'propertiesDescription' },
  { id: 'shell.issues', target: { panel: 'issues' }, order: 50, title: 'issuesTitle', description: 'issuesDescription' },
  { id: 'shell.status', target: { region: 'status' }, order: 60, title: 'statusTitle', description: 'statusDescription' },
  { id: 'shell.settings', target: { menubar: 'file' }, order: 900, title: 'settingsTitle', description: 'settingsDescription' },
]

/** 每个文档里此刻开着的引导：同一页只跑一个。 */
const RUNNING = new WeakMap<Document, XhDesignerTourElement>()

const REGION_SELECTOR = '[data-part="region"][data-region]'
/** 菜单栏上一张菜单的入口，value 是菜单 id。 */
const MENU_TRIGGER_SELECTOR = '[data-scope="menubar"][data-part="trigger"][value]'
/** 窄屏时菜单栏收成的那颗「菜单」钮。 */
const COMPACT_TRIGGER_SELECTOR = '[data-scope="designer-menubar"][data-part="menu-trigger"]'

/** root 下按 selector 找到、attribute 等于 value 的第一个节点；值不拼进选择器，名字里有什么字符都行。 */
function byAttribute<T extends Element>(root: ParentNode | null | undefined, selector: string, attribute: string, value: string): T | null {
  // 在候选节点里找属性值恰好相等的第一个，找不到返回 null
  for (const node of root?.querySelectorAll<T>(selector) ?? []) {
    if (node.getAttribute(attribute) === value)
      return node
  }
  return null
}

type TourHost = HTMLElement & { steps?: unknown[], open?: boolean, value?: number, boundary?: () => HTMLElement | null, translations?: Record<string, unknown>, remeasure?: () => void, updateComplete?: Promise<boolean> }

interface Parts {
  readonly tour: TourHost
  readonly dots: HTMLElement
  readonly prev: HTMLElement
  readonly next: HTMLElement
  readonly skip: HTMLElement
  readonly close: HTMLElement
}

export class XhDesignerTourElement extends XhReactiveElement {
  static override properties = {
    frame: { attribute: false },
    steps: { attribute: false },
    builtin: { converter: BOOLEAN_CONVERTER },
    translations: { attribute: false },
  }

  /** 设计器的外框：解析目标、判断面板显隐、进入一步前把面板亮出来。 */
  declare frame: XhDesignerFrameElement | undefined
  /** 各款与扩展的步骤（resolveTourSteps 取好的），与通用步骤一起按 order 排。 */
  declare steps: readonly DesignerTourStepView[] | undefined
  /** 带上 designer-shell 的通用步骤，缺省 true；同名 attribute 写 "false" 不带。 */
  declare builtin: boolean | undefined
  /** 元素自己的文案，压在全局配置之上。 */
  declare translations: Partial<DesignerTourTranslations> | undefined

  /** 注册引导用到的库内元素。 */
  static defineDependencies(): void {
    defineTourElements()
  }

  readonly #config = new XhConfigController(this)
  #parts: Parts | undefined
  /** 这一次引导的各步，start() 时排好。 */
  #run: readonly DesignerTourStepView[] = []
  #running = false
  /** 收起时的起因：complete、skip 事件先到，open-change 收起时才派发 tour-end。 */
  #reason: 'complete' | 'skip' | undefined
  /** 开始引导时外框窄屏抽屉的开合：引导打开的抽屉在不需要时、以及收起时还原成它。 */
  #drawer: 'start' | 'end' | undefined
  /** 开始引导时持有焦点的元素。 */
  #returnTo: Element | null = null

  /** 引导此刻开着。 */
  get running(): boolean {
    return this.#running
  }

  /** 此刻会走的各步：通用步骤（builtin 不为 false 时）与交进来的步骤按 order 排，去掉目标面板隐藏或不在外框里的。 */
  plannedSteps(): readonly DesignerTourStepView[] {
    const t = this.#translations()
    const builtin: DesignerTourStepView[] = this.builtin === false
      ? []
      : BUILTIN_STEPS.map(step => ({ id: step.id, ...(step.target ? { target: step.target } : {}), title: t[step.title], description: t[step.description], order: step.order }))
    return [...builtin, ...this.steps ?? []]
      .map((step, index) => ({ step, index }))
      .sort((a, b) => (a.step.order ?? 0) - (b.step.order ?? 0) || a.index - b.index)
      .map(({ step }) => step)
      .filter(step => this.#available(step.target))
  }

  /**
   * 开始引导，从第一步起；没有能走的步骤时返回 false。同一页里已有别的引导开着时：缺省不开始、返回 false
   * （自动开始用这个），force 为 true 时先收起那一个（用户手动开始用这个）。
   */
  start(options: { readonly force?: boolean } = {}): boolean {
    const other = RUNNING.get(this.ownerDocument)
    // 同一页里另有别的引导开着：缺省不抢（自动开始用）；force 时先把那个收起
    if (other !== undefined && other !== this && other.running) {
      // 不强制：不开始
      if (!options.force)
        return false
      other.stop()
    }
    const steps = this.plannedSteps()
    // 没有能走的步骤
    if (steps.length === 0)
      return false
    const parts = this.#ensureParts()
    // 首次开始（不是中途重启）：记下外框抽屉原状与焦点原处，结束时还原
    if (!this.#running) {
      this.#drawer = this.frame?.openDrawer
      this.#returnTo = (this.getRootNode() as Document | ShadowRoot).activeElement
    }
    this.#run = steps
    this.#reason = undefined
    // 交给引导元素的步骤：目标是函数，每次用到时才去外框里找节点（目标可能后出现）
    parts.tour.steps = steps.map(step => ({
      id: step.id,
      target: step.target === undefined ? null : () => this.#resolve(step.target!),
      title: step.title,
      description: step.description,
      ...(step.placement ? { placement: step.placement } : {}),
    }))
    parts.dots.replaceChildren(...steps.map((_, index) => createAuthoredElement(this.ownerDocument, 'div', { 'data-xh-part': 'progress-dot', 'index': index })))
    // 先亮出第一步的目标，再打开引导，并登记为本页正在跑的那一个
    this.#reveal(0)
    parts.tour.value = 0
    parts.tour.open = true
    this.#running = true
    RUNNING.set(this.ownerDocument, this)
    this.#paint()
    return true
  }

  /** 收起引导；派发 tour-end，reason 为 close。 */
  stop(): void {
    // 引导在跑才收，原因记为 close
    if (this.#running && this.#parts)
      this.#finish('close')
  }

  /** 断开时收起正在跑的引导。 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.stop()
  }

  /** 渲染：确保结构已建好，再刷新按钮文案。 */
  protected override update(changed: PropertyValues): void {
    super.update(changed)
    this.#ensureParts()
    this.#paint()
  }

  /** 当前语言的文案：缺省文案，再压配置与 translations。 */
  #translations(): DesignerTourTranslations {
    return this.#config.translations<DesignerTourTranslations>(TAG, DEFAULT_TRANSLATIONS, this.translations)
  }

  /** 内部结构已建好且还挂在本元素下就复用，否则建出 xh-tour 及其按钮，并接上步骤切换、完成、跳过与开合事件。 */
  #ensureParts(): Parts {
    if (this.#parts?.tour.parentElement === this)
      return this.#parts
    const doc = this.ownerDocument
    const prev = createAuthoredElement(doc, 'button', { 'data-xh-part': 'prev-trigger', 'type': 'button' })
    const next = createAuthoredElement(doc, 'button', { 'data-xh-part': 'next-trigger', 'type': 'button' })
    const skip = createAuthoredElement(doc, 'button', { 'data-xh-part': 'skip-trigger', 'type': 'button' })
    const close = createAuthoredElement(doc, 'button', { 'data-xh-part': 'close-trigger', 'type': 'button' })
    const dots = createAuthoredElement(doc, 'div', { 'data-xh-part': 'progress-indicator' })
    const tour: TourHost = createGeneratedElement(doc, 'xh-tour', { 'data-scope': SCOPE, 'data-part': 'tour' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'backdrop' }),
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'spotlight' }),
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [
          createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' }, [
            createAuthoredElement(doc, 'div', { 'data-xh-part': 'title' }),
            createAuthoredElement(doc, 'div', { 'data-xh-part': 'description' }),
            createAuthoredElement(doc, 'div', { 'data-xh-part': 'progress-text' }),
            dots,
            createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'actions' }, [skip, prev, next]),
            close,
            createAuthoredElement(doc, 'div', { 'data-xh-part': 'arrow' }),
          ]),
        ]),
      ]),
    ])
    tour.open = false
    tour.boundary = () => this.frame ?? null
    // 切到另一步：亮出这一步的目标、记下序号并刷新按钮文案；只认引导自己的事件，里层冒上来的不算
    tour.addEventListener('value-change', (event) => {
      if (event.target !== tour)
        return
      event.stopPropagation()
      const { value } = (event as CustomEvent<{ value: number }>).detail
      this.#reveal(value)
      tour.value = value
      this.#paint()
    })
    // 走完最后一步：先记下收起原因，随后引导收起时带给 tour-end
    tour.addEventListener('complete', (event) => {
      if (event.target === tour)
        this.#reason = 'complete'
    })
    // 点了跳过：同样先记下原因
    tour.addEventListener('skip', (event) => {
      if (event.target === tour)
        this.#reason = 'skip'
    })
    // 引导收起（用户关闭、走完或跳过）：按记下的原因收尾，没有记下就当作 close
    tour.addEventListener('open-change', (event) => {
      if (event.target !== tour)
        return
      event.stopPropagation()
      if (!(event as CustomEvent<{ open: boolean }>).detail.open)
        this.#finish(this.#reason ?? 'close')
    })
    this.append(tour)
    this.#parts = { tour, dots, prev, next, skip, close }
    return this.#parts
  }

  /** 收尾：关掉引导，还原抽屉与焦点，派发 tour-end（带原因与收起时所在的步骤）；已经收尾过就不重复。 */
  #finish(reason: 'complete' | 'skip' | 'close'): void {
    const parts = this.#parts!
    const step = this.#run[parts.tour.value ?? 0]?.id
    parts.tour.open = false
    // 已经收尾过：不重复派发
    if (!this.#running)
      return
    this.#running = false
    this.#reason = undefined
    // 登记的正是自己才注销
    if (RUNNING.get(this.ownerDocument) === this)
      RUNNING.delete(this.ownerDocument)
    this.#restoreDrawer()
    const back = this.#returnTo
    this.#returnTo = null
    // 焦点原处没了（或本来就没有）：交给外框里能聚焦的第一个
    if (back === null || !back.isConnected)
      void this.#focusFrame()
    emitEvent(this, 'tour-end', { reason, step })
  }

  /** 引导收起、焦点没处可回（落在页面上）时，交给外框画布区里能聚焦的第一个，画布区没有就取外框里的第一个。 */
  async #focusFrame(): Promise<void> {
    await this.#parts?.tour.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
    const frame = this.frame
    const active = (this.getRootNode() as Document | ShadowRoot).activeElement
    // 引导又开始了、外框没了，或焦点已落在某个元素上（不是页面本身）：不抢焦点
    if (this.#running || !frame?.isConnected || (active !== null && active !== this.ownerDocument.body))
      return
    const center = frame.querySelector<HTMLElement>('[data-scope="designer-frame"][data-part="region"][data-position="center"]')
    const target = (center ? getTabbables(center)[0] : undefined) ?? getTabbables(frame)[0]
    target?.focus({ preventScroll: true })
  }

  /** 外框窄屏抽屉还原成开始引导时的样子。 */
  #restoreDrawer(): void {
    const frame = this.frame
    // 抽屉状态与开始引导时不同才还原
    if (frame && frame.openDrawer !== this.#drawer)
      frame.openDrawer = this.#drawer
  }

  /** 刷新文案：引导自带的几个词，以及上一步、下一步、跳过钮；最后一步时「下一步」写成「完成」。 */
  #paint(): void {
    const parts = this.#parts
    // 结构还没建好
    if (!parts)
      return
    const t = this.#translations()
    parts.tour.translations = { close: t.close, progress: t.progress, next: t.next, finish: t.finish }
    const last = (parts.tour.value ?? 0) >= this.#run.length - 1
    setText(parts.prev, t.prev)
    setText(parts.next, last ? t.finish : t.next)
    setText(parts.skip, t.skip)
  }

  /**
   * 进入一步前：目标是面板就让外框把它亮出来，外框排好、抽屉滑进来之后再量一次高亮框；
   * 目标不在窄屏抽屉里（不是面板、或面板在下栏）时，引导打开的抽屉收回去，免得盖住这一步的目标。
   */
  #reveal(index: number): void {
    const target = this.#run[index]?.target
    // 目标不是面板（命令、菜单等）：把引导打开的抽屉收回去，面板目标才让外框亮出它
    if (!target || !('panel' in target)) {
      this.#restoreDrawer()
      return
    }
    this.frame?.revealPanel(target.panel)
    // 面板不在抽屉里：收回引导打开的抽屉
    if (!this.#inDrawer(target.panel))
      this.#restoreDrawer()
    void this.#remeasure(index)
  }

  /** 面板此刻收在窄屏的左右抽屉里。 */
  #inDrawer(panel: string): boolean {
    const frame = this.frame
    const dock = frame?.panelEntries().find(entry => entry.name === panel)?.dock
    return frame?.narrow === true && (dock === 'start' || dock === 'end')
  }

  /** 外框排好以后量一次高亮框与浮层；目标所在的祖先还在播动画（抽屉滑进来）时，播完再量一次。还停在这一步才量。 */
  async #remeasure(index: number): Promise<void> {
    const tour = this.#parts?.tour
    await this.frame?.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
    const current = (): boolean => this.#running && tour !== undefined && (tour.value ?? 0) === index
    const target = this.#run[index]?.target
    const node = target ? this.#resolve(target) : null
    // 已经离开这一步，或找不到目标节点：不量
    if (!current() || node === null)
      return
    tour!.remeasure?.()
    const moving = node.ownerDocument.getAnimations().filter((animation) => {
      const effect = animation.effect
      const owner = effect instanceof KeyframeEffect ? effect.target : null
      return owner !== null && owner.contains(node) && effect!.getComputedTiming().endTime !== Infinity
    })
    // 没有还在播的动画：量一次就够
    if (moving.length === 0)
      return
    await Promise.all(moving.map(animation => animation.finished.catch(() => {})))
    // 动画播完后仍停在这一步才再量一次
    if (current())
      tour!.remeasure?.()
  }

  /** 这一步此刻能不能走：面板与区要在外框里且显示着，命令要有它的按钮，菜单要在显示着的菜单栏上。 */
  #available(target: DesignerTourTarget | undefined): boolean {
    // 没有目标（居中的说明）：总能走
    if (target === undefined)
      return true
    const frame = this.frame
    // 面板：外框里显示着才算
    if ('panel' in target)
      return frame?.showsPanel(target.panel) ?? false
    // 区：同面板
    if ('region' in target)
      return frame?.showsPanel(target.region) ?? false
    // 命令：工具栏上有它的按钮
    if ('command' in target)
      return this.#commandButton(target.command) !== null
    // 菜单：菜单栏显示着，且上面有这个菜单的触发钮
    if ('menubar' in target)
      return (frame?.showsPanel('menubar') ?? false) && this.#menuTrigger(target.menubar) !== null
    return true
  }

  /** 外框里的菜单栏区。 */
  #menubarRegion(): HTMLElement | null {
    return byAttribute<HTMLElement>(this.frame, REGION_SELECTOR, 'data-region', 'menubar')
  }

  /** 菜单栏里某个菜单的触发钮。 */
  #menuTrigger(menu: string): HTMLElement | null {
    return byAttribute<HTMLElement>(this.#menubarRegion(), MENU_TRIGGER_SELECTOR, 'value', menu)
  }

  /** 工具栏里某条命令的按钮（被收进「更多」而隐藏的也算）。 */
  #commandButton(command: string): HTMLButtonElement | null {
    return byAttribute<HTMLButtonElement>(this.frame ?? this.parentElement, 'xh-toolbar button[value]', 'value', command)
  }

  /** 目标此刻的节点：工具栏上收进「更多」的命令指向「更多」钮，窄屏时菜单栏上的菜单指向「菜单」钮。 */
  #resolve(target: DesignerTourTarget): HTMLElement | null {
    const frame = this.frame
    // 面板：取面板所在的区，指定了部件再往里找那个部件
    if ('panel' in target) {
      const region = byAttribute<HTMLElement>(frame, REGION_SELECTOR, 'data-region', target.panel)
      return target.part === undefined ? region : byAttribute<HTMLElement>(region, '[data-part]', 'data-part', target.part)
    }
    // 区：直接取区
    if ('region' in target)
      return byAttribute<HTMLElement>(frame, REGION_SELECTOR, 'data-region', target.region)
    // 命令：工具栏上的按钮；按钮被收进「更多」（隐藏）时指向「更多」钮
    if ('command' in target) {
      const button = this.#commandButton(target.command)
      // 按钮被收进「更多」
      if (button?.hidden)
        return button.closest('xh-toolbar')?.querySelector<HTMLElement>('[data-part="overflow-trigger"], [data-xh-part="overflow-trigger"]') ?? null
      return button
    }
    // 菜单：窄屏时菜单栏收成「菜单」钮，指向它；否则指向那个菜单的触发钮
    if ('menubar' in target) {
      const compact = frame?.narrow ? this.#menubarRegion()?.querySelector<HTMLElement>(COMPACT_TRIGGER_SELECTOR) : null
      return compact ?? this.#menuTrigger(target.menubar)
    }
    // 自定义选择器：在引导的父元素（没有则整份文档）里找
    return (this.parentElement ?? this.ownerDocument).querySelector<HTMLElement>(target.selector)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'xh-designer-tour': XhDesignerTourElement
  }
}
