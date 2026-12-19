/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, IdGenerator, Layer, PositionEnginePort, RuntimeConfig, Service, Size, Tone } from '@xihan-ui/core'
import type { ExitGate } from '@xihan-ui/core/presence'
import type { SideNavApi, SideNavExpandedValueChangeDetails, SideNavNode, SideNavNodeProps, SideNavSchema, SideNavTranslations, SideNavValueChangeDetails, TooltipSchema } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import { createCounterIdGenerator, createRuntimeConfig, createScope } from '@xihan-ui/core'
import { createExitGate } from '@xihan-ui/core/presence'
import { connectSideNav, findSideNavRowEl, sideNavAnatomy, sideNavMachine, sideNavMeta, sideNavStructure, sideNavTooltipProps, tooltipMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { BOOLEAN_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { createOwnedText } from '../dom/owned-text'
import { MachineController } from '../runtime/machine-controller'
import { withoutHidden } from '../runtime/overlay-exit'
import { XhPortalHostElement } from '../runtime/portal-host'
import { XhIconElement } from './icon'
import { findTooltipGroup } from './tooltip'

/** 分支一系的归属容器；嵌套分支各认最近的那个。 */
const BRANCH = 'branch'
/** 分组一系的归属容器。 */
const GROUP = 'group'
/** 链接自报身份。 */
const LINK = 'link'
/** 折叠态弹出面板的定位层。 */
const POSITIONER_SELECTOR = '[data-xh-part="positioner"]'
/** 叶子行的列表项，身份取它包着的那条链接。 */
const ITEM_SELECTOR = '[data-xh-part="item"]'
/** 分组，成员是组里的链接与分支。 */
const GROUP_SELECTOR = '[data-xh-part="group"]'

/**
 * `<xh-side-nav>`：Light-DOM 行为宿主：管理后台侧栏导航。
 * 作者写 root / list 与若干 branch / link 角色节点，元素运行 side-nav 状态机并把 connect 产出接上。
 * 节点身份取自节点上的 value 属性；href 与禁用查询 `collection` 这份树数据。
 * 放一个 input 角色节点即可按标签过滤导航树，自定义匹配规则经 filter property 给。
 *
 * 不写部件（或只写 root）时元素按 collection 生成标准结构：`<nav>` 里一个列表，叶子是 item 里的一条 link，
 * 分支是 branch 里的行按钮（图标、行文字、指示符）与子层；给了 icon 的入口在行文字前生成一枚 `<xh-icon>`。
 * 折叠为图标栏后顶层分支的子层外面套一层定位层。搜索框、空态、分组与名称提示不在其中，要用时手写结构。
 *
 * @customElement xh-side-nav
 * @attr {string} value - 受控选中的叶子；未提供该属性即非受控
 * @attr {string} default-value - 非受控初始选中
 * @attr {boolean} accordion - 同层手风琴：展开一枝收起同层其余分支，默认 false
 * @attr {boolean} collapsed - 折叠为图标栏（内嵌展开整体收起、文字由皮肤隐藏；顶层分支改为浮层弹出）
 * @attr {boolean} collapsed-popout - 折叠态下顶层分支是否弹出子级面板，默认 true
 * @attr {boolean} disabled - 整个侧栏禁用
 * @attr {boolean} loop - 上下键到达首尾回绕，默认关闭
 * @attr {'ltr'|'rtl'} dir - 文字方向，只对调左右方向键的展开 / 收起语义，默认 ltr
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 语气
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @fires value-change - 选中变化；detail 为 `{ value: string | null }`
 * @fires expanded-value-change - 展开集合变化；detail 为 `{ value: string[] }`
 * @csspart root - nav 地标根容器（aria-label 由 translations.root 提供）
 * @csspart input - 搜索框，放在 list 之前：输入即按标签过滤导航树，命中入口的祖先保留并展开，其余收起；可及名由 translations.input 提供
 * @csspart list - 顶层列表容器（ul），直接子节点只能是 item、branch 与 group
 * @csspart item - 叶子行的列表项（li），包裹一个 link
 * @csspart group - 分组（li），是 list 里的一条，须自带 value 属性；里面放 group-label 与 group-list
 * @csspart group-label - 分组标题，group-list 以 aria-labelledby 指向它
 * @csspart group-list - 分组里的列表（ul），组内的 item 与 branch 挂在这里，以 group-label 命名
 * @csspart branch - 分支行容器，须自带 value 属性；它包裹自己的 branch-content
 * @csspart branch-trigger - 展开 / 收起按钮（aria-expanded / aria-controls）；落在选中路径上输出 data-in-path
 * @csspart branch-text - 行文字载体，折叠为图标栏时裁剪到不可见但仍参与播报，是按钮在图标栏中的可及名
 * @csspart branch-indicator - 展开方向指示符（aria-hidden）
 * @csspart positioner - 折叠态弹出面板的定位层，坐标写在它身上；平铺态不需渲染
 * @csspart branch-content - 内嵌子层容器，收起时隐藏
 * @csspart link - 目标链接，须自带 value 属性；选中时输出 aria-current="page" 与 data-current
 * @csspart link-text - 链接文字载体，折叠为图标栏时裁剪到不可见但仍参与播报，是链接在图标栏中的可及名
 * @csspart empty - 搜索一条都没命中时露面的占位，放在 list 之后；节点为空时填入 translations.noMatch
 * @csspart tooltip-positioner - 图标栏名称提示的定位层，放在 root 里；接线为 tooltip 的 positioner（data-scope="tooltip"），显示期间搬到浮层落点
 * @csspart tooltip - 图标栏名称提示本体，放在 tooltip-positioner 里；接线为 tooltip 的 content，文字由元素填成对着那一行的标签，对读屏隐藏。延时、接替窗口与提示组随 Tooltip，就近的 xh-tooltip-provider 同样生效
 */
export class XhSideNavElement extends XhPortalHostElement {
  /** 本实例的 Portal 容器；显式解析失败不回退配置默认。 */
  declare portalContainer?: () => Element | null

  // tooltip-positioner / tooltip 接的是库内 tooltip 的 positioner 与 content：两个作者名归 tooltip 那套 scope 管，不在本元素的解剖里
  static override partContract = {
    anatomy: sideNavAnatomy,
    meta: sideNavMeta,
    delegates: [{ name: 'tooltip', parts: ['tooltip-positioner', 'tooltip'] }],
  }

  static override structure: ElementStructure<XhSideNavElement> = {
    rootTag: 'nav',
    build: host => host.ctrl.service ? sideNavStructure(connectSideNav(host.ctrl.service, wcNormalize)) : undefined,
  }

  // 结构里给了 icon 的入口生成 <xh-icon>
  static override dependencies = { 'xh-icon': XhIconElement }

  // dir 只占属性名、字段改叫 direction：同名声明会盖掉 HTMLElement 原生反射。
  static override properties = {
    value: { converter: STRING_CONVERTER },
    defaultValue: { converter: STRING_CONVERTER, attribute: 'default-value' },
    accordion: { converter: BOOLEAN_CONVERTER },
    collapsed: { converter: BOOLEAN_CONVERTER },
    collapsedPopout: { converter: BOOLEAN_CONVERTER, attribute: 'collapsed-popout' },
    disabled: { converter: BOOLEAN_CONVERTER },
    loop: { converter: BOOLEAN_CONVERTER },
    direction: { converter: STRING_CONVERTER, attribute: 'dir' },
    tone: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    // 数组与对象进不了属性，只作为 property 暴露
    collection: { attribute: false },
    expandedValue: { attribute: false },
    defaultExpandedValue: { attribute: false },
    translations: { attribute: false },
    filter: { attribute: false },
  }

  declare value?: string
  declare defaultValue?: string
  declare accordion?: boolean
  declare collapsed?: boolean
  declare collapsedPopout?: boolean
  declare disabled?: boolean
  declare loop?: boolean
  declare direction?: SideNavSchema['props']['dir']
  declare tone?: Tone
  declare size?: Size
  /** 入口树，href/禁用/层级的唯一事实源，须与标记同源。 */
  declare collection?: SideNavNode[]
  declare expandedValue?: string[]
  declare defaultExpandedValue?: string[]
  declare translations?: Partial<SideNavTranslations>
  /** 搜索框的匹配规则；缺省为标签（缺省退回 value）大小写不敏感包含。只能作为 property 设置。 */
  declare filter?: SideNavSchema['props']['filter']

  private readonly notifyValue = (details: SideNavValueChangeDetails): void => {
    emitEvent(this, 'value-change', details)
  }

  private readonly notifyExpanded = (details: SideNavExpandedValueChangeDetails): void => {
    emitEvent(this, 'expanded-value-change', details)
  }

  private readonly idGen: IdGenerator = createCounterIdGenerator()
  private readonly navScope = createScope(() => this, this.idGen)
  private readonly positionEngine: PositionEnginePort = createDeferredPositionEngine()
  private config: RuntimeConfig | null = null
  /** 每个弹出面板的定位层一份退场闸门：退场动画播完才真收。 */
  private readonly exits = new Map<HTMLElement, { value: string, gate: ExitGate }>()

  /**
   * 折叠态全部顶层分支的定位层共用一份租约：任一面板可见时整排搬到落点，逻辑来源是侧栏根。
   * 与 Vue / React 相同——那两端把每张 positioner 都经 Portal 搬到落点、视觉环境取自根，
   * 文档序始终是作者写的那一排；若只搬展开的那一张，它会排到还留在原位的兄弟之后，
   * 部件序与 aria-controls 的配对随之乱掉。
   */
  private readonly portal = this.createPortalLeaseController({
    name: 'SideNav popout',
    config: () => this.config,
    source: () => this.getPart('root'),
    roots: () => this.getParts('positioner'),
    onChange: () => this.requestUpdate(),
  })

  private readonly ctrl = new MachineController<SideNavSchema>(
    this,
    sideNavMachine,
    () => this.machineProps(),
    { scope: this.navScope, onBuilt: svc => this.injectRefs(svc) },
  )

  /**
   * 图标栏的名称提示：一台内嵌的 Tooltip 机器，props 从侧栏现读（开合受控于侧栏）。
   * 排在侧栏机器之后登记，建机器时侧栏那台已经在了；作者没放 tooltip 部件时照建不误，只是不接进连接层。
   */
  private readonly hintCtrl = new MachineController<TooltipSchema>(
    this,
    tooltipMachine,
    () => sideNavTooltipProps(this.ctrl.service),
    { scope: this.navScope, onBuilt: svc => this.injectHintRefs(svc) },
  )

  private readonly hintEngine: PositionEnginePort = createDeferredPositionEngine()
  /** 名称提示的退场闸门：收起从跟着 open 走改成跟着 presence 走，退场动画播完才真收。 */
  private hintExit: ExitGate | null = null
  /** 名称提示的定位层显示期间搬到浮层落点，视觉环境取自它对着的那一行。 */
  private readonly hintPortal = this.createAnchoredPortalController({
    name: 'SideNav tooltip',
    config: () => this.config,
    source: () => findSideNavRowEl(this.ctrl.service, this.ctrl.service.context.get('tooltipValue')),
    root: () => this.getPart('tooltip-positioner'),
    onChange: () => this.requestUpdate(),
  })

  /** 汇总元素上的属性，算出交给机器的 props */
  private machineProps(): Partial<SideNavSchema['props']> {
    return {
      collection: this.collection,
      value: this.value,
      defaultValue: this.defaultValue,
      expandedValue: this.expandedValue,
      defaultExpandedValue: this.defaultExpandedValue,
      accordion: this.accordion,
      collapsed: this.collapsed,
      collapsedPopout: this.collapsedPopout,
      disabled: this.disabled,
      loop: this.loop,
      dir: this.direction,
      tone: this.tone,
      size: this.size,
      translations: this.translations,
      filter: this.filter,
      onValueChange: this.notifyValue,
      onExpandedValueChange: this.notifyExpanded,
    }
  }

  /** 保证运行时配置已建好；重连后会重建 */
  private ensureConfig(): void {
    // 已经建好：不重复
    if (this.config)
      return
    this.config = createRuntimeConfig({ scope: this.navScope, idGenerator: this.idGen })
  }

  /** 连接层的这一帧；状态机尚未建立时为 null。 */
  private api(): SideNavApi | null {
    const service = this.ctrl.service as Service<SideNavSchema> | undefined
    return service ? connectSideNav(service, wcNormalize) : null
  }

  /** 搜索框里的检索词；状态机尚未建立时为空串。 */
  get inputValue(): string {
    return this.api()?.inputValue ?? ''
  }

  /** 正处于搜索视图：检索词非空且排布没有落成图标栏；状态机尚未建立时为 false。 */
  get searching(): boolean {
    return this.api()?.searching ?? false
  }

  /** 改写检索词，与在搜索框里输入同一语义；状态机尚未建立时不做任何事。 */
  setInputValue(next: string): void {
    this.api()?.setInputValue(next)
  }

  /** 搬进 Portal 的弹出面板与名称提示根，也归本实例所有 */
  protected override externalPartRoots(): readonly HTMLElement[] {
    return [...this.portal.roots, ...this.hintPortal.roots]
  }

  // 名称提示只参与 Escape 仲裁与栈顶判定：不陷焦点、不锁滚动、没有遮罩；对着的那一行记为本层分支
  private readonly registerHintLayer = (): { layer: Layer, dispose: Cleanup } => {
    this.ensureConfig()
    return this.config!.layerRegistry.register({
      kind: 'inline',
      node: () => this.getPart('tooltip'),
      branches: () => [findSideNavRowEl(this.ctrl.service, this.ctrl.service.context.get('tooltipValue'))].filter(Boolean) as Element[],
      isModal: () => false,
      surfaces: () => [],
    })
  }

  // 每次（重）建机器后都要重注：refs 属于机器实例
  private injectHintRefs(svc: Service<TooltipSchema>): void {
    this.ensureConfig()
    this.hintExit ??= createExitGate({ open: false, onExitComplete: () => this.requestUpdate() })
    svc.refs.set('config', this.config)
    svc.refs.set('registerLayer', this.registerHintLayer)
    svc.refs.set('presence', this.hintExit.presence)
    svc.refs.set('position', this.hintEngine)
    svc.refs.set('getAnchorEl', () => findSideNavRowEl(this.ctrl.service, this.ctrl.service.context.get('tooltipValue')))
    svc.refs.set('getFloatingEl', () => this.getPart('tooltip-positioner'))
    svc.refs.set('group', findTooltipGroup(this))
  }

  /** 挪进或挪出 xh-tooltip-provider 都要改认所在的那一组：机器没重建时 onBuilt 不会再跑。 */
  override connectedCallback(): void {
    super.connectedCallback()
    this.hintCtrl.service.refs.set('group', findTooltipGroup(this))
  }

  /** 当前弹出分支名下的角色节点：按归属分支的 value 现查。 */
  private findPopoutPart(value: string, name: string): HTMLElement | null {
    // 按角色名找到的节点里，归属分支就是给定 value 的那一个
    for (const el of this.getParts(name)) {
      // 归属分支吻合：就是它
      if (this.nodeOf(el, BRANCH).value === value)
        return el
    }
    return null
  }

  // 只交注册函数、不在连接期注册：层的入栈出栈跟着弹出态走（机器的 trackPopoutLayer 效应负责）
  private readonly registerLayer = (value: string): { layer: Layer, dispose: Cleanup } => {
    this.ensureConfig()
    return this.config!.layerRegistry.register({
      kind: 'popover',
      node: () => this.findPopoutPart(value, 'branch-content'),
      // 触发按钮记为本层分支，点它算层内交互
      branches: () => [this.findPopoutPart(value, 'branch-trigger')].filter(Boolean) as Element[],
      isModal: () => false,
      surfaces: () => [],
      // 图标栏里悬停一枝就弹出，压在别的层上面不代表开在里面：只护着它开在其内容里的层
      opensOnHover: true,
    })
  }

  // onBuilt 在机器构建那一刻回调，service 由参数传入
  private injectRefs(svc: Service<SideNavSchema>): void {
    this.ensureConfig()
    svc.refs.set('config', this.config)
    svc.refs.set('registerLayer', this.registerLayer)
    svc.refs.set('position', this.positionEngine)
    svc.refs.set('getPopoutAnchorEl', value => this.findPopoutPart(value, 'branch-trigger'))
    svc.refs.set('getPopoutContentEl', value => this.findPopoutPart(value, 'branch-content'))
    svc.refs.set('getPopoutPositionerEl', value => this.findPopoutPart(value, 'positioner'))
  }

  /** 空态节点首次见到时是空的才归元素填字；作者写了内容就一直归作者。 */
  private readonly ownsEmptyText = createOwnedText()

  /** WC 只报告真实面板 Presence 的接入与离场，资源会话由 Headless 按 value 记账。 */
  private setPresence(value: string, presence: ExitGate['presence'], connected: boolean): void {
    // 机器已停机：不上报
    if (this.ctrl.service.getStatus() !== 'Started')
      return
    this.ctrl.service.send({ type: 'PRESENCE.SET', value, presence, connected })
  }

  /** 弹出面板离场结清：向机器撤销登记、销毁闸门、收起节点并清掉记录 */
  private releaseExit(el: HTMLElement, entry: { value: string, gate: ExitGate }): void {
    this.setPresence(entry.value, entry.gate.presence, false)
    entry.gate.dispose()
    this.setPartHidden(el, true)
    this.exits.delete(el)
  }

  /** 部件节点被移出时：有退场闸门记录的先结清，避免闸门悬空 */
  protected override onPartsReleased(nodes: readonly HTMLElement[]): void {
    // 逐个移除的节点
    for (const el of nodes) {
      const entry = this.exits.get(el)
      // 该节点有登记的退场闸门：结清
      if (entry)
        this.releaseExit(el, entry)
    }
  }

  /**
   * 节点归属的分支 / 分组 / 链接身份：先按最近的归属容器认，它得是本宿主登记的角色节点
   * （留在宿主里的，或随租约搬到落点的面板里的都算）。顶层分支的定位层与面板搬到落点后
   * 上溯找不到那颗 branch，归属分支按闸门记账的 value 认；面板里的链接与嵌套分支各有
   * 自己的归属容器，不沾顶层分支的身份。
   */
  private nodeOf(el: HTMLElement, part: typeof BRANCH | typeof GROUP | typeof LINK): SideNavNodeProps {
    const owner = el.closest<HTMLElement>(`[data-xh-part="${part}"]`)
    // 最近的归属容器是本宿主登记的角色节点：直接取它的 value
    if (owner && this.getParts(part).includes(owner))
      return { value: owner.getAttribute('value') ?? '' }
    const positioner = el.matches(POSITIONER_SELECTOR) ? el : el.closest<HTMLElement>(POSITIONER_SELECTOR)
    const portaled = positioner ? this.exits.get(positioner) : undefined
    // 在已搬到落点的弹出面板里：归属分支按闸门记账的 value 认
    if (portaled)
      return { value: portaled.value }
    return { value: el.getAttribute('value') ?? '' }
  }

  /** 元素离开文档：撤 Portal，结清所有未播完的退场，收起提示，并丢弃运行时配置 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    // 退场没播完就离场：立刻归位、结清并收起
    this.portal.dispose()
    // 逐个结清还没播完的弹出面板
    for (const [el, entry] of this.exits) {
      entry.gate.dispose()
      this.setPartHidden(el, true)
    }
    this.exits.clear()
    this.hintPortal.dispose()
    this.hintExit?.dispose()
    this.hintExit = null
    this.setPartHidden(this.getPart('tooltip'), true)
    // 层由弹出态的效应自己入栈出栈，断开时机器停机会一并撤掉，这里无需再管
    this.config = null // 重连时 ensureConfig 重建
  }

  /** 把机器状态按部件逐个写到作者节点上；提示的两个节点齐了才接内嵌提示机器 */
  protected wire(): void {
    // 作者放了名称提示的两个节点才把内嵌提示机接进连接层：不放就没有提示，行上也不转发事件
    const hintPositioner = this.getPart('tooltip-positioner')
    const hintContent = this.getPart('tooltip')
    const hint = hintPositioner && hintContent ? this.hintCtrl.service : undefined
    const api = connectSideNav(this.ctrl.service, wcNormalize, hint)

    this.put('root', api.getRootProps())
    this.put('input', api.getInputProps())
    this.put('list', api.getListProps())
    const empty = this.getPart('empty')
    // 作者写了空态节点才接线，并填上 translations.noMatch 的文字
    if (empty) {
      this.spreader.spread(empty, api.getEmptyProps())
      this.ownsEmptyText.fill(empty, api.translations.noMatch)
    }
    // 列表项的身份取它包着的那条链接：搜索时没命中就整行收起
    const links = this.getParts(LINK)
    // 列表项逐个接线：身份取它包着的那条链接
    for (const el of this.getParts('item')) {
      const link = links.find(node => node.closest(ITEM_SELECTOR) === el)
      this.spreader.spread(el, api.getItemProps({ value: link?.getAttribute('value') ?? undefined }))
    }

    // 集合类 part 逐个 spread：身份由节点自报，不依赖下标，节点增删无需记账
    const putAll = (name: string, owner: typeof BRANCH | typeof GROUP | typeof LINK, get: (node: SideNavNodeProps) => unknown): void => {
      // 逐个节点按自己所属的分支 / 分组 / 链接身份接线
      for (const el of this.getParts(name))
        this.spreader.spread(el, get(this.nodeOf(el, owner)) as Record<string, unknown>)
    }
    // 分组的成员是组里的链接与分支：搜索时一个成员都没命中就整组收起
    const groupMembers = [...links, ...this.getParts(BRANCH)]
    // 分组逐个接线：成员取组内的链接与分支
    for (const el of this.getParts(GROUP)) {
      const members = groupMembers
        .filter(node => node.closest(GROUP_SELECTOR) === el)
        .map(node => node.getAttribute('value') ?? '')
      this.spreader.spread(el, api.getGroupProps({ ...this.nodeOf(el, GROUP), members }))
    }
    putAll('group-label', GROUP, node => api.getGroupLabelProps(node))
    putAll('group-list', GROUP, node => api.getGroupListProps(node))
    putAll('branch', BRANCH, node => api.getBranchProps(node))
    putAll('branch-trigger', BRANCH, node => api.getBranchTriggerProps(node))
    putAll('branch-indicator', BRANCH, node => api.getBranchIndicatorProps(node))
    // 分支文字逐个接线
    for (const el of this.getParts('branch-text'))
      this.spreader.spread(el, api.getBranchTextProps())
    // 链接文字逐个接线
    for (const el of this.getParts('link-text'))
      this.spreader.spread(el, api.getLinkTextProps())
    putAll('branch-content', BRANCH, node => api.getBranchContentProps(node))
    // 弹出面板的定位层常挂，退场动画挂在面板上：收起从跟着 open 走改成跟着 presence 走。
    // 一个定位层一份闸门。必须排在两处 spread 之后——data-state 得先落进 DOM，探测器才读得到
    const popoutVisible = new Map<HTMLElement, boolean>()
    // 弹出面板的定位层逐个处理：每个定位层一份退场闸门，并向机器登记面板的接入
    for (const el of this.getParts('positioner')) {
      const value = this.nodeOf(el, BRANCH).value
      const props = api.getPopoutPositionerProps({ value })
      this.spreader.spread(el, props)
      const open = props.hidden !== true
      let entry = this.exits.get(el)
      // 第一次见到这个定位层：建闸门并向机器登记接入
      if (!entry) {
        this.ensureConfig()
        const gate = createExitGate({
          open,
          onExitComplete: () => this.requestUpdate(),
        })
        entry = { value, gate }
        this.exits.set(el, entry)
        this.setPresence(value, gate.presence, true)
      }
      else if (entry.value !== value) {
        // 归属分支换了：撤掉旧分支的登记，换新分支登记
        this.setPresence(entry.value, entry.gate.presence, false)
        entry.value = value
        this.setPresence(value, entry.gate.presence, true)
      }
      const panel = el.querySelector<HTMLElement>('[data-xh-part="branch-content"]')
      // spread 已按逻辑态给定位层与面板写上 hidden；Presence 必须在真实盒子仍存在时采样退出动画。
      // 当前仍可见的关闭帧先撤掉 hidden/display，再驱动 update(false)。
      if (open || entry.gate.visible) {
        el.removeAttribute('hidden')
        this.setPartHidden(el, false)
        panel?.removeAttribute('hidden')
        this.setPartHidden(panel, false)
      }
      entry.gate.track(panel)
      entry.gate.update(open)
      el.toggleAttribute('hidden', !entry.gate.visible)
      this.setPartHidden(el, !entry.gate.visible)
      popoutVisible.set(el, entry.gate.visible)
    }
    // 任一面板仍可见（含退场中）就持有租约、整排定位层都在落点；全部收起才精确归位
    this.portal.sync([...popoutVisible.values()].some(Boolean))
    putAll('link', LINK, node => api.getLinkProps(node))

    // Light DOM 子层常驻，WC 自管可见性：收起时隐藏 branch-content；
    // 弹出面板的收起跟着它定位层的闸门走
    for (const el of this.getParts('branch-content')) {
      const positioner = el.closest<HTMLElement>('[data-xh-part="positioner"]')
      const gated = positioner ? popoutVisible.get(positioner) : undefined
      const hidden = gated === undefined ? el.hasAttribute('hidden') : !gated
      // 在弹出定位层里的内容：显隐跟着定位层的闸门；平铺分支内容的显隐已由前面的接线决定
      if (gated !== undefined)
        el.toggleAttribute('hidden', hidden)
      this.setPartHidden(el, hidden)
    }

    // 名称提示：两个节点接的是 tooltip 的 positioner 与 content，文字由元素填成对着那一行的标签。
    // 退场动画播完之前先别收：必须排在 spread 之后——data-state 得先落进 DOM，探测器才读得到退场那支动画
    if (hint && hintPositioner && hintContent) {
      this.spreader.spread(hintPositioner, api.getTooltipPositionerProps())
      this.spreader.spread(hintContent, withoutHidden(api.getTooltipContentProps()))
      // 文字变了才写，避免无谓改动
      if (hintContent.textContent !== api.tooltipText)
        hintContent.textContent = api.tooltipText
      this.ensureConfig()
      this.hintExit ??= createExitGate({ open: false, onExitComplete: () => this.requestUpdate() })
      const open = hint.state.matches('visible')
      this.hintExit.track(hintContent)
      this.hintExit.update(open)
      this.setPartHidden(hintContent, !this.hintExit.visible, { attribute: true })
      this.hintPortal.sync(this.hintExit.visible)
    }
  }
}
