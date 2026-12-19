/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, IdGenerator, Orientation, Placement, PositionEnginePort, Service, Size, Tone } from '@xihan-ui/core'
import type { ExitGate } from '@xihan-ui/core/presence'
import type { MenubarAnyItemProps, MenubarCheckboxValueChangeDetails, MenubarItemSelectDetails, MenubarNode, MenubarRadioValue, MenubarRadioValueChangeDetails, MenubarSchema, MenubarTranslations, MenubarValueChangeDetails } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import type { MenuSubmenuChild, MenuSubmenuOwner, MenuSubmenuRegistration } from '../runtime/menu-submenu-owner'
import { createCounterIdGenerator, createScope, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { createExitGate } from '@xihan-ui/core/presence'
import { connectMenubar, createMenuTreeNode, menubarAnatomy, menubarMachine, menubarMeta, menubarStructure } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { BOOLEAN_CONVERTER, NUMBER_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { createDisabledDeclarations } from '../dom/declared-disabled'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { MachineController } from '../runtime/machine-controller'
import { reportSubmenuTriggerLost, setMenuSubmenuOwner } from '../runtime/menu-submenu-owner'
import { OverlayController } from '../runtime/overlay-controller'
import { withoutHidden } from '../runtime/overlay-exit'
import { OverlayScrollbarsController } from '../runtime/overlay-scrollbars-controller'
import { XhPortalHostElement } from '../runtime/portal-host'
import { XhIconElement } from './icon'
import { XhMenuElement } from './menu'

/**
 * `<xh-menubar>`：Light-DOM 行为宿主：作者写
 * root / trigger / positioner / content / item / item-text / item-indicator / separator / group / group-label 角色节点，
 * 元素运行 menubar 状态机并把 connect 产出接上。
 *
 * 一排菜单同时只展开一张：已展开时指针掠过其他 trigger 直接切换，未展开时掠过不响应。
 * 整条菜单栏只有一个 Tab 位（roving tabindex），进入之后依靠方向键在 trigger 之间移动。
 *
 * 标签由作者编写：trigger 必须是 `<button>`。
 * trigger / positioner / content 三者依靠各自的 value 属性配对，同一项写同一个值。
 *
 * 不写部件（或只写 root）时元素按标准结构生成：一排入口按钮（文字取入口的 label），其后是各自菜单的定位层，
 * 里面的 content 按这张菜单的 items 铺条目、分组与分隔线；条目文字、行首、行尾可用 `slot="item:<值>"`、
 * `slot="item-prefix:<值>"`、`slot="item-suffix:<值>"` 给出。带 children 的条目生成一个嵌套的 `<xh-menu submenu>`，
 * 它的触发条目写着 value、文字取 label，子菜单那一层按数据铺。
 *
 * @customElement xh-menubar
 * @attr {string} value - 受控展开项；未提供该属性即非受控
 * @attr {string} default-value - 非受控的初始展开项
 * @attr {'horizontal'|'vertical'} orientation - 菜单栏排布轴，默认 horizontal；决定方向键在 trigger 之间使用哪一对键
 * @attr {boolean} loop - 方向键到达末尾回绕，默认 true；写 loop="false" 关闭
 * @attr {'ltr'|'rtl'} dir - 文字方向，只影响水平轴上 ArrowLeft / ArrowRight 的前后语义
 * @attr {boolean} disabled - 整条菜单栏禁用
 * @attr {boolean} typeahead - 菜单内的连打检索，默认开启；写 typeahead="false" 关闭
 * @attr {string} placement - 首选放置位，默认 bottom-start；避让后的实际位置写在 data-placement 上
 * @attr {number} offset - 浮层与锚点的间距（px）
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 语气
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @fires value-change - 展开项变化；detail 为 `{ value: string | null }`
 * @fires item-select - 条目被选中（菜单随之收起）；detail 为 `{ menu: string, value: string }`
 * @fires checkbox-value-change - checkbox 选中集合变化
 * @fires radio-value-change - RadioGroup 选中映射变化
 * @csspart root - role=menubar 容器，承载 roving tabindex 的兜底 Tab 位与焦点离场
 * @csspart trigger - role=menuitem 的展开按钮，须自带 value 属性标识身份；禁用写 aria-disabled="true"
 * @csspart positioner - 浮层定位容器，须自带 value 与同项 trigger 配对；坐标由引擎写为内联样式
 * @csspart content - role=menu 容器，须自带 value 与同项 trigger 配对；收起时带 hidden
 * @csspart item - role=menuitem 条目，须自带 value 属性；禁用写 aria-disabled="true"
 * @csspart item-text - 条目文本（连打检索取自它），对读屏透明
 * @csspart item-indicator - 勾选与单选条目的对号，排在条目最后；aria-hidden
 * @csspart item-description - 条目副文本，排在文字下一行
 * @csspart item-icon - 条目文字之前的图标格（aria-hidden，读屏从条目文字取意）；按数据铺时里面是一枚 xh-icon，slot="item-prefix:<值>" 的内容也落这里
 * @csspart item-shortcut - 条目中的快捷键提示（aria-hidden，读屏从条目文字取意）
 * @csspart item-suffix - 条目行尾的作者内容（计数、徽标、次级图标）
 * @csspart separator - 分隔线（role=separator，不进入方向键导航）
 * @csspart group - 一组条目（role=group），须自带 value 属性
 * @csspart group-label - 分组标题，依靠 id 被同组 group 的 aria-labelledby 指向
 * @csspart arrow - 指向锚点的箭头（aria-hidden），须写在同一张菜单的 positioner 中
 */
export class XhMenubarElement extends XhPortalHostElement {
  /** 本实例的 Portal 容器；显式解析失败不回退配置默认。 */
  declare portalContainer?: () => Element | null

  /** 逐个 content 一份退场闸门：一个菜单一份，它们各开各的。 */
  private readonly exits = new Map<HTMLElement, { value: string, gate: ExitGate }>()

  /**
   * 整排菜单的定位层共用一份租约：任一张可见时全部搬到落点，逻辑来源是菜单栏根。
   * 与 Vue / React 相同——那两端把每张 positioner 都经 Portal 搬到落点、视觉环境取自根，
   * 文档序始终是作者写的那一排；若只搬展开的那一张，它会排到还留在原位的兄弟之后，
   * 部件序与 aria-controls 的配对随之乱掉。
   */
  private readonly portal = this.createPortalLeaseController({
    name: 'Menubar',
    config: () => this.overlay.currentConfig,
    source: () => this.getPart('root'),
    roots: () => this.getParts('positioner'),
    onShellReady: (shell) => {
      setMenuSubmenuOwner(shell, this.submenuOwner)
      return () => setMenuSubmenuOwner(shell, null)
    },
    onChange: () => this.requestUpdate(),
  })

  /**
   * 最近展开过的那张菜单。一次只开一张，自绘条只配给它；收起后仍指向它——
   * 壳与滚动层不落空，条子的机器不必为找不到容器投诊断，下次开的若是别张，壳换了整套重建。
   */
  private currentMenu: string | null = null

  /** 条目列表的自绘条：壳是当前那张菜单已经 fixed 的 positioner，滚动层是它的 content；浮层里的条子走 4px 档 */
  private readonly bars = new OverlayScrollbarsController(this, {
    present: () => [...this.exits.values()].some(entry => entry.gate.visible),
    shell: () => this.partFor('positioner', this.currentMenu),
    scrollable: () => this.partFor('content', this.currentMenu),
    props: () => ({ size: 'sm' }),
  })

  static override partContract = { anatomy: menubarAnatomy, meta: menubarMeta }

  /** 结构里带 children 的条目生成嵌套的子菜单。 */
  static override dependencies = { 'xh-menu': XhMenuElement, 'xh-icon': XhIconElement }

  static override structure: ElementStructure<XhMenubarElement> = {
    build: host => host.ctrl.service
      ? menubarStructure(connectMenubar(host.ctrl.service, wcNormalize), { slotted: (name, key) => host.slotted(name, key) })
      : undefined,
  }

  // dir 只占属性名、字段改叫 direction，避开 HTMLElement 原生 dir 访问器。
  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    // 数组只走 property，属性表达不了；给了它入口与条目的文本与禁用即以数据为准
    collection: { attribute: false },
    checkboxValue: { attribute: false },
    defaultCheckboxValue: { attribute: false },
    radioValue: { attribute: false },
    defaultRadioValue: { attribute: false },
    value: { converter: STRING_CONVERTER },
    defaultValue: { converter: STRING_CONVERTER, attribute: 'default-value' },
    orientation: { converter: STRING_CONVERTER },
    loop: { converter: BOOLEAN_CONVERTER },
    direction: { converter: STRING_CONVERTER, attribute: 'dir' },
    disabled: { converter: BOOLEAN_CONVERTER },
    typeahead: { converter: BOOLEAN_CONVERTER },
    placement: { converter: STRING_CONVERTER },
    offset: { converter: NUMBER_CONVERTER },
    tone: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    // 文案是对象，只走 property
    translations: { attribute: false },
  }

  declare collection?: MenubarNode[]
  declare checkboxValue?: string[]
  declare defaultCheckboxValue?: string[]
  declare radioValue?: MenubarRadioValue
  declare defaultRadioValue?: MenubarRadioValue
  declare value?: string
  declare defaultValue?: string
  declare orientation?: Orientation
  declare loop?: boolean
  declare direction?: Direction
  declare disabled?: boolean
  declare typeahead?: boolean
  declare placement?: Placement
  declare offset?: number
  declare tone?: Tone
  declare size?: Size
  declare translations?: Partial<MenubarTranslations>

  /** 当前勾选值的副本；机器没建好时为空数组。 */
  get currentCheckboxValue(): string[] {
    return this.ctrl.service ? [...connectMenubar(this.ctrl.service, wcNormalize).checkboxValue] : []
  }

  /** 当前单选值的副本；机器没建好时为空对象。 */
  get currentRadioValue(): MenubarRadioValue {
    return this.ctrl.service ? { ...connectMenubar(this.ctrl.service, wcNormalize).radioValue } : {}
  }

  /** 命令式写入勾选值；元素还没连接、机器没建好时忽略。 */
  setCheckboxValue(next: string[]): void {
    // 机器已建好才写
    if (this.ctrl.service)
      connectMenubar(this.ctrl.service, wcNormalize).setCheckboxValue(next)
  }

  /** 命令式写入单选值；元素还没连接、机器没建好时忽略。 */
  setRadioValue(next: MenubarRadioValue): void {
    // 机器已建好才写
    if (this.ctrl.service)
      connectMenubar(this.ctrl.service, wcNormalize).setRadioValue(next)
  }

  /** 入口与条目的禁用声明：connect 每帧把 aria-disabled 写回去，回读时跳过这些写回值，只认作者写的；没写为 undefined。 */
  private readonly declaredDisabled = createDisabledDeclarations()

  /**
   * 读入口或条目的禁用声明：给了 collection 时没写即 undefined，交给数据定夺；没给时没写即不禁用。
   * 作者写的原生 disabled 摘掉，禁用态归一到 aria-disabled：原生禁用的按钮不可聚焦，禁用项就当不了方向键的起点。
   */
  private authorDisabled(el: HTMLElement): boolean | undefined {
    const declared = this.declaredDisabled.read(el)
    // 摘掉原生 disabled，禁用态归一到 aria-disabled
    if (el.hasAttribute('disabled'))
      el.removeAttribute('disabled')
    return this.collection ? declared : declared ?? false
  }

  private readonly idGen: IdGenerator = createCounterIdGenerator()
  // trigger 与 content 按 value 逐对互指的 id 由 scope 派生
  private readonly barScope = createScope(this, this.idGen)
  private readonly positionEngine: PositionEnginePort = createDeferredPositionEngine()
  /** 子菜单 trigger 的 WC 属性铺设桥；逻辑树由 headless 节点维护。 */
  private readonly submenuBridges = new Map<HTMLElement, MenuSubmenuChild>()

  private readonly menuTree = createMenuTreeNode({
    getPositioner: () => this.partFor('positioner', this.openValue()),
    isOpen: () => this.ctrl.service.state.get() === 'open',
    close: () => this.ctrl.service.send({ type: 'CLOSE' }),
    isRoot: () => true,
    // 子菜单的选中冒泡到根时通知：附上当前展开的那张菜单
    onRootSelect: (details) => {
      const menu = this.openValue()
      // 当前没有展开的菜单：无从归属，不通知
      if (menu != null)
        this.notifyItemSelect({ menu, value: details.value })
    },
  })

  private readonly submenuOwner: MenuSubmenuOwner = {
    tree: this.menuTree,
    registerSubmenu: child => this.registerSubmenu(child),
    submenuTriggerLost: (lost, next) => {
      const { service } = this.ctrl
      reportSubmenuTriggerLost(service, { content: service.refs.get('getContentEl')(), anchor: service.context.get('focusedItem') }, lost, next)
    },
    // 菜单栏的子菜单与下拉同一种上限：只按可用高度封顶
    fitAvailableHeight: () => true,
  }

  private readonly notifyValue = (details: MenubarValueChangeDetails): void => {
    emitEvent(this, 'value-change', details)
  }

  private readonly notifyItemSelect = (details: MenubarItemSelectDetails): void => {
    emitEvent(this, 'item-select', details)
  }

  private readonly notifyCheckboxValue = (details: MenubarCheckboxValueChangeDetails): void => {
    emitEvent(this, 'checkbox-value-change', details)
  }

  private readonly notifyRadioValue = (details: MenubarRadioValueChangeDetails): void => {
    emitEvent(this, 'radio-value-change', details)
  }

  /** 把子菜单触发条目当作所属菜单里的一条 item 打属性，身份取 trigger 上的 value。 */
  private wireSubmenuChild(child: MenuSubmenuChild): void {
    const api = connectMenubar(this.ctrl.service, wcNormalize)
    this.spreader.spread(child.trigger, api.getItemProps({
      value: child.trigger.getAttribute('value') ?? '',
      disabled: child.getDisabled(),
    }))
  }

  /** 找触发条目所在的带 value 的 content，即它属于哪张菜单；找不到就报错。 */
  private submenuOwnerValue(trigger: HTMLElement): string {
    const content = trigger.closest<HTMLElement>('[data-xh-part="content"][value]')
    const value = content?.getAttribute('value')
    // 不在带 value 的 content 里：结构错误
    if (!value)
      throw new Error('[xh] Menubar 子菜单 trigger 必须位于带 value 的所属 content 内')
    return value
  }

  /** 子菜单元素向菜单栏登记：把子层逻辑树挂到栏的逻辑树下并立刻给触发条目接线；返回同步与释放的句柄。接线失败时回滚登记。 */
  private registerSubmenu(child: MenuSubmenuChild): MenuSubmenuRegistration {
    // 同一个触发条目已经登记过：报错
    if (this.submenuBridges.has(child.trigger))
      throw new Error('[xh] 同一 Menubar 的同一子菜单 trigger 只能登记一次')
    // 创建期即验证所属菜单身份，不把结构错误拖到第一次选择。
    this.submenuOwnerValue(child.trigger)
    const releaseTree = this.menuTree.registerChild(child.tree)
    this.submenuBridges.set(child.trigger, child)
    // 接线失败：撤销登记再抛，不留半截状态
    try {
      this.wireSubmenuChild(child)
    }
    catch (error) {
      this.submenuBridges.delete(child.trigger)
      releaseTree()
      throw error
    }
    this.requestUpdate()
    let active = true
    // 校验这份登记还是当前有效的那一份
    const assertCurrent = (): void => {
      // 句柄已释放，或同一个触发条目的登记已被别的子菜单取代：报错，免得旧句柄改动现状
      if (!active || this.submenuBridges.get(child.trigger) !== child)
        throw new Error('[xh] Menubar 子菜单逻辑所有权已经释放')
    }
    return {
      sync: () => {
        assertCurrent()
        this.wireSubmenuChild(child)
      },
      // 释放登记：摘掉逻辑树上的子节点；登记仍属于自己时再撤掉触发条目的属性并重绘
      dispose: () => {
        // 已经释放过：不重复
        if (!active)
          return
        active = false
        releaseTree()
        // 这个触发条目已被别的子菜单取代：不动它现在的接线
        if (this.submenuBridges.get(child.trigger) !== child)
          return
        this.submenuBridges.delete(child.trigger)
        this.spreader.release(child.trigger)
        this.requestUpdate()
      },
    }
  }

  /** 配置、消隐层与退场闸门：收起从跟着 open 走改成跟着 presence 走，退场动画播完才真收。 */
  private readonly overlay = new OverlayController(this, {
    scope: this.barScope,
    idGenerator: this.idGen,
    layer: () => ({
      kind: 'popover',
      node: () => this.partFor('content', this.openValue()),
      // 整条菜单栏记为本层分支：点 trigger、在 trigger 之间走、掠过换菜单都算层内交互，
      // 开合归菜单栏自己切换；当前那张的定位层一并记上：条目列表之外还浮着自绘滚动条，
      // 按住它拖动不该把菜单消解掉
      branches: () => [this.getPart('root'), this.partFor('positioner', this.openValue())].filter(Boolean) as Element[],
      isModal: () => false,
    }),
  })

  private readonly ctrl = new MachineController<MenubarSchema>(
    this,
    menubarMachine,
    () => this.machineProps(),
    { scope: this.barScope, onBuilt: svc => this.injectRefs(svc) },
  )

  /** 把元素属性汇总成机器的 props：布尔缺席即 undefined，缺省交回机器与 connect。 */
  private machineProps(): Partial<MenubarSchema['props']> {
    return {
      collection: this.collection,
      checkboxValue: this.checkboxValue,
      defaultCheckboxValue: this.defaultCheckboxValue,
      radioValue: this.radioValue,
      defaultRadioValue: this.defaultRadioValue,
      value: this.value,
      defaultValue: this.defaultValue,
      orientation: this.orientation,
      // 布尔缺席即 undefined，缺省交回 connect
      loop: this.loop,
      dir: this.direction,
      disabled: this.disabled,
      typeahead: this.typeahead,
      placement: this.placement,
      offset: this.offset,
      tone: this.tone,
      size: this.size,
      translations: this.translations,
      onValueChange: this.notifyValue,
      onItemSelect: this.notifyItemSelect,
      onCheckboxValueChange: this.notifyCheckboxValue,
      onRadioValueChange: this.notifyRadioValue,
    }
  }

  /** 按作者写的 value 取某一项的角色节点。 */
  private partFor(name: string, value: string | null): HTMLElement | null {
    // 没有展开的菜单：没有对应节点
    if (value == null)
      return null
    return this.getParts(name).find(el => el.getAttribute('value') === value) ?? null
  }

  /** 当前展开的那张菜单的 value；都收起时为 null。 */
  private openValue(): string | null {
    return this.ctrl.service.context.get('value') ?? null
  }

  /** 被搬到 portal 落点的部件根，部件查询把它们也算进来。 */
  protected override externalPartRoots(): readonly HTMLElement[] {
    return this.portal.roots
  }

  // onBuilt 在 ctrl 构造期就跑，service 由参数传入。
  private injectRefs(svc: Service<MenubarSchema>): void {
    this.overlay.injectLayer(svc.refs)
    svc.refs.set('position', this.positionEngine)
    svc.refs.set('getAnchorEl', () => this.partFor('trigger', this.openValue()))
    svc.refs.set('getFloatingEl', () => this.partFor('positioner', this.openValue()))
    svc.refs.set('getContentEl', () => this.partFor('content', this.openValue()))
    svc.refs.set('getRootEl', () => this.getPart('root'))
  }

  /** 提前发现一次角色节点：default-value 时状态机在 hostConnected 当场要到 content 中选择焦点锚点。 */
  override connectedCallback(): void {
    setMenuSubmenuOwner(this, this.submenuOwner)
    this.refreshParts()
    super.connectedCallback()
  }

  /**
   * 承载焦点的条目被移出 DOM 时上报 ITEM.LOST，让状态机按当前数据重新选择焦点锚点；
   * 承载焦点的入口被移出 DOM 时上报 MENUBAR.BLUR：焦点落回 body，等于离开整条菜单栏，
   * roving 锚点随之清掉，根节点重新留在 Tab 序列里。与 Vue、React 卸载入口时上报的是同一件事。
   */
  protected override onPartsReleased(nodes: readonly HTMLElement[]): void {
    const { context, getStatus, scope, send } = this.ctrl.service
    // 机器已停机则跳过
    if (getStatus() !== 'Started')
      return
    const released = (part: string, value: string | null): boolean =>
      value != null && nodes.some(el => el.dataset.xhPart === part && el.getAttribute(ITEM_VALUE_ATTR) === value)
    // 只认 item，trigger 与 content 也带 data-value
    if (released('item', context.get('focusedItem')))
      send({ type: 'ITEM.LOST' })
    // 节点已经摘下，认不出它当时是否持有焦点：焦点落回 body 就是它带走的
    const active = scope.getActiveElement()
    // 被移除的是锚点入口，且焦点已落回 body：等于离开整条菜单栏
    if (released('trigger', context.get('focusedValue')) && (active == null || active === scope.getDoc().body))
      send({ type: 'MENUBAR.BLUR' })
  }

  /** 把机器的产出写到作者的节点上：根、入口、定位层、内容（含退场闸门与 portal）、分组、条目、箭头与分隔线。 */
  protected wire(): void {
    const api = connectMenubar(this.ctrl.service, wcNormalize)
    const open = this.openValue()
    // 记下最近展开的那张菜单：收起后自绘滚动条仍按它找节点
    if (open != null)
      this.currentMenu = open

    const root = this.getPart('root')
    // 有 root 部件才铺根属性
    if (root)
      this.spreader.spread(root, api.getRootProps())

    // trigger 逐个打：身份取作者写的 value，禁用经 authorDisabled 归一到 aria-disabled。
    // wire 跑在事件之前，按键时 data-scope/data-part/data-value 已在 DOM 上供方向键现查。
    for (const el of this.getParts('trigger')) {
      const props = api.getTriggerProps({
        value: el.getAttribute('value') ?? '',
        disabled: this.authorDisabled(el),
      })
      this.spreader.spread(el, props)
      this.declaredDisabled.commit(el)
    }

    // positioner 的 style 是对象，spreader 会逐条写成内联样式
    for (const el of this.getParts('positioner'))
      this.spreader.spread(el, api.getPositionerProps({ value: el.getAttribute('value') ?? '' }))

    // 菜单常挂，按本帧产出的 hidden 用内联 display 收起
    const contents = this.getParts('content')
    const liveContents = new Set(contents)
    // 每张菜单的 content 各配一份退场闸门
    for (const el of contents) {
      const value = el.getAttribute('value') ?? ''
      const props = api.getContentProps({ value })
      this.spreader.spread(el, withoutHidden(props))
      // 退场动画播完之前先别收。一个菜单一份闸门：它们各开各的、动画各跑各的，
      // 一份闸门管不过来。必须排在 spread 之后——data-state 得先落进 DOM，探测器才读得到
      const open = props.hidden !== true
      let entry = this.exits.get(el)
      // 这个 content 节点换了菜单身份：先注销旧身份的登记并拆掉旧闸门，下面重建
      if (entry && entry.value !== value) {
        this.ctrl.service.send({ type: 'PRESENCE.SET', value: entry.value, presence: entry.gate.presence, connected: false })
        entry.gate.dispose()
        this.exits.delete(el)
        entry = undefined
      }
      // 首次见到这个 content：建闸门并向机器登记呈现句柄
      if (!entry) {
        const gate = createExitGate({
          open,
          onExitComplete: () => this.requestUpdate(),
        })
        entry = { value, gate }
        this.exits.set(el, entry)
        this.ctrl.service.send({ type: 'PRESENCE.SET', value, presence: gate.presence, connected: true })
      }
      const { gate } = entry
      gate.track(el)
      gate.update(open)
      this.setPartHidden(el, !gate.visible, { attribute: true })
    }
    // 任一张菜单仍可见（含退场中）就持有租约；全部收起才精确归位
    this.portal.sync([...this.exits.values()].some(entry => entry.gate.visible))
    // 作者运行期移除 content 时精确注销；若它正是退场 owner，Headless 会立即释放行为资源。
    for (const [el, entry] of this.exits) {
      // 节点还在：保留它的闸门
      if (liveContents.has(el))
        continue
      this.ctrl.service.send({ type: 'PRESENCE.SET', value: entry.value, presence: entry.gate.presence, connected: false })
      entry.gate.dispose()
      this.exits.delete(el)
    }

    // 分组与它的标题靠同一个 value 互相认领；数据里有单选条目的组按单选组铺
    for (const el of this.getParts('group')) {
      const group = { value: el.getAttribute('value') ?? '' }
      const isRadio = el.getAttribute('kind') === 'radio'
        || api.collection.some(menu => menu.items.some(node => node.kind === 'radio' && node.group === group.value))
      this.spreader.spread(el, (isRadio ? api.getRadioGroupProps(group) : api.getGroupProps(group)))
      // 分组里的标题格用同一份组标识
      for (const label of this.partsIn(el, 'group-label'))
        this.spreader.spread(label, api.getGroupLabelProps(group))
    }

    // 条目：数据里有的以 collection 为准，没有的读节点上的 kind、close-on-select 与禁用声明，子部件跟着同一份声明走
    for (const el of this.getParts('item')) {
      const value = el.getAttribute('value') ?? ''
      const meta = api.collection.flatMap(menu => menu.items).find(node => node.value === value)
      const kind = (meta?.kind ?? el.getAttribute('kind') ?? 'item') as MenubarAnyItemProps['kind']
      const closeAttr = el.getAttribute('close-on-select')
      const closeOnSelect = meta?.closeOnSelect ?? (closeAttr == null ? undefined : closeAttr !== 'false')
      const disabled = this.authorDisabled(el)
      const item: MenubarAnyItemProps = kind === 'radio'
        ? { value, disabled, closeOnSelect, kind, group: meta?.group ?? el.closest<HTMLElement>('[data-xh-part="group"]')?.getAttribute('value') ?? '' }
        : kind === 'checkbox'
          ? { value, disabled, closeOnSelect, kind }
          : { value, disabled, kind }
      const itemProps = item.kind === 'checkbox'
        ? api.getCheckboxItemProps(item)
        : item.kind === 'radio'
          ? api.getRadioItemProps(item)
          : api.getItemProps(item)
      this.spreader.spread(el, itemProps)
      this.declaredDisabled.commit(el)
      // 条目内的文本与标记位跟着同一份声明走
      for (const icon of this.partsIn(el, 'item-icon'))
        this.spreader.spread(icon, api.getItemIconProps(item))
      for (const text of this.partsIn(el, 'item-text'))
        this.spreader.spread(text, api.getItemTextProps(item))
      for (const indicator of this.partsIn(el, 'item-indicator'))
        this.spreader.spread(indicator, api.getItemIndicatorProps(item))
      for (const description of this.partsIn(el, 'item-description'))
        this.spreader.spread(description, api.getItemDescriptionProps(item))
      for (const shortcut of this.partsIn(el, 'item-shortcut'))
        this.spreader.spread(shortcut, api.getItemShortcutProps(item))
      for (const suffix of this.partsIn(el, 'item-suffix'))
        this.spreader.spread(suffix, api.getItemSuffixProps(item))
    }
    // 子菜单触发条目重新打一遍属性，跟上本帧的数据
    for (const child of this.submenuBridges.values())
      this.wireSubmenuChild(child)

    // 箭头跟着它所在那张菜单的 positioner 走，身份取 positioner 自报的 value
    for (const el of this.getParts('positioner')) {
      const menu = { value: el.getAttribute('value') ?? '' }
      // 箭头落在这张菜单的 positioner 里：身份取 positioner 自报的 value
      for (const arrow of this.partsIn(el, 'arrow'))
        this.spreader.spread(arrow, api.getArrowProps(menu))
    }

    // 分隔线不带身份，属性对每个都一样
    for (const el of this.getParts('separator'))
      this.spreader.spread(el, api.getSeparatorProps())

    this.bars.wire()
  }

  /** 元素断开：撤掉子菜单所有者、释放 portal，再拆各张菜单的退场闸门；退场没播完的内容立刻藏起。 */
  override disconnectedCallback(): void {
    setMenuSubmenuOwner(this, null)
    super.disconnectedCallback()
    // 退场没播完就离场：立刻结清并收起
    this.portal.dispose()
    // 逐张菜单拆掉退场闸门并把 content 藏起
    for (const [el, entry] of this.exits) {
      entry.gate.dispose()
      this.setPartHidden(el, true)
    }
    this.exits.clear()
    // 层随机器停机一并撤掉，此处不再管；配置在重连时按新的 Document 重建
    this.overlay.dispose()
  }
}
