/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, IdGenerator, Placement, PositionEnginePort, Service, Size, Tone } from '@xihan-ui/core'
import type { ContextMenuAnyItemProps, ContextMenuCheckboxValueChangeDetails, ContextMenuItemSelectDetails, ContextMenuNode, ContextMenuOpenChangeDetails, ContextMenuRadioValue, ContextMenuRadioValueChangeDetails, ContextMenuSchema } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import type { MenuSubmenuChild, MenuSubmenuOwner, MenuSubmenuRegistration } from '../runtime/menu-submenu-owner'
import { createCounterIdGenerator, createScope, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { connectContextMenu, contextMenuAnatomy, contextMenuMachine, contextMenuMeta, contextMenuStructure, createMenuTreeNode } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { BOOLEAN_CONVERTER, NUMBER_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { createDisabledDeclarations } from '../dom/declared-disabled'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { LazyContent } from '../runtime/lazy-content'
import { MachineController } from '../runtime/machine-controller'
import { reportSubmenuTriggerLost, setMenuSubmenuOwner } from '../runtime/menu-submenu-owner'
import { OverlayController } from '../runtime/overlay-controller'
import { withoutHidden } from '../runtime/overlay-exit'
import { OverlayScrollbarsController } from '../runtime/overlay-scrollbars-controller'
import { XhPortalHostElement } from '../runtime/portal-host'
import { XhIconElement } from './icon'
import { XhMenuElement } from './menu'

/**
 * `<xh-context-menu>`：Light-DOM 行为宿主：作者写 root / trigger / positioner / content 与若干
 * item / group / separator 角色节点，元素运行 context-menu 状态机并把 connect 产出接上。
 *
 * 与 `<xh-menu>` 的差别只在入口与锚点：这里由触发区上的右键（触摸端长按 700ms、
 * 键盘 ContextMenu / Shift+F10）打开，浮层固定在光标坐标上：锚点是虚拟的一点，
 * 不是某个元素，因此没有 getAnchorEl。展开期间再次右键只移动坐标，不先关闭再打开。
 *
 * 条目身份取作者写在 item 上的 value 属性，禁用由部件声明（aria-disabled）。
 *
 * 不写部件（或只写 root）时元素按标准结构生成：触发区（宿主直接子节点 `slot="trigger"` 的搬进去），
 * 定位层里的 content 按 collection 铺条目、分组与分隔线；条目文字、行首、行尾可用 `slot="item:<值>"`、
 * `slot="item-prefix:<值>"`、`slot="item-suffix:<值>"` 给出。带 children 的条目生成一个嵌套的 `<xh-menu submenu>`，
 * 它的触发条目写着 value、文字取 label，子菜单那一层按数据铺。
 *
 * @customElement xh-context-menu
 * @attr {boolean} open - 受控开合；未提供该属性即非受控
 * @attr {boolean} default-open - 非受控初始为展开
 * @attr {string} placement - 相对光标的首选放置位，默认 bottom-start；避让后的实际位置写在 data-placement 上
 * @attr {number} offset - 浮层与光标的间距（px），默认 0
 * @attr {boolean} loop - 方向键到达末尾回绕，默认 true；写 loop="false" 关闭
 * @attr {boolean} typeahead - 连打检索，默认开启；写 typeahead="false" 关闭
 * @attr {boolean} lazy-mount - 第一次展开时才挂载条目：按数据铺的条目第一次展开才生成；手写的条目写进 content 里的一个 `<template>`，第一次展开才克隆、之后常驻。没写模板的手写条目始终常驻
 * @attr {boolean} unmount-on-exit - 收起动画播完后撤走条目（按数据铺的与 `<template>` 克隆出的），下次展开重新铺，默认 false
 * @attr {'ltr'|'rtl'} dir - 文字方向，默认 ltr
 * @attr {number} long-press-delay - 触摸端长按触发时长（ms），默认 700
 * @attr {boolean} disabled - 整张菜单禁用：不再展开，浏览器自己的右键菜单照常出现，条目全部禁用
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 语气
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @fires open-change - open 状态变化；detail 为 `{ open: boolean }`
 * @fires item-select - 条目被选中（菜单随之关闭）；detail 为 `{ value: string }`
 * @fires checkbox-value-change - checkbox 选中集合变化
 * @fires radio-value-change - RadioGroup 选中映射变化
 * @csspart root - 组件根容器（承载 data-state）
 * @csspart trigger - 右键触发区（aria-haspopup / aria-controls 所在）；里面的内容没有 Tab 位时自带一个供键盘打开，有就不再另占
 * @csspart positioner - 浮层定位容器，坐标由引擎写为内联样式
 * @csspart content - role=menu 容器（焦点域与消解层的根节点，键盘在此收口），收起时带 hidden
 * @csspart item - role=menuitem 条目，须自带 value 属性标识身份；禁用写 aria-disabled="true"
 * @csspart item-text - 条目文本（连打检索的取字来源）
 * @csspart item-indicator - 勾选与单选条目的对号，排在条目最后；aria-hidden
 * @csspart item-description - 条目副文本，排在文字下一行
 * @csspart item-icon - 条目文字之前的图标格（aria-hidden，读屏从条目文字取意）；按数据铺时里面是一枚 xh-icon，slot="item-prefix:<值>" 的内容也落这里
 * @csspart item-shortcut - 条目中的快捷键提示（aria-hidden，读屏从条目文字取意）
 * @csspart item-suffix - 条目行尾的作者内容（计数、徽标、次级图标）
 * @csspart separator - 分隔线（role=separator，不进入方向键导航）
 * @csspart group - role=group 分组容器，须自带 value 属性标识身份
 * @csspart group-label - 分组标题（本组 aria-labelledby 的目标）
 * @csspart arrow - 指向锚点的箭头（aria-hidden，data-placement 随实际放置位翻转）
 */
export class XhContextMenuElement extends XhPortalHostElement {
  /** 本实例的 Portal 容器；显式解析失败不回退配置默认。 */
  declare portalContainer?: () => Element | null

  static override partContract = { anatomy: contextMenuAnatomy, meta: contextMenuMeta }

  /** 结构里带 children 的条目生成嵌套的子菜单。 */
  static override dependencies = { 'xh-menu': XhMenuElement, 'xh-icon': XhIconElement }

  static override structure: ElementStructure<XhContextMenuElement> = {
    build: host => host.ctrl.service
      ? contextMenuStructure(connectContextMenu(host.ctrl.service, wcNormalize), {
          slotted: (name, key) => host.slotted(name, key),
          // 结构排在 wire() 之前，闸门这一轮还没跟上 open：展开中或退场没播完都算在场，退场播完由闸门叫的那一轮撤掉条目
          contentMounted: host.contentMounted(),
        })
      : undefined,
  }

  // dir 只占属性名、字段改叫 direction：HTMLElement 原生 dir 是 string 访问器，
  // 同名响应式字段会与基类类型打架。属性仍进 observedAttributes，改 dir 照样触发重算。
  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    // 数组只走 property，属性表达不了；给了它条目的禁用即以数据为准
    collection: { attribute: false },
    checkboxValue: { attribute: false },
    defaultCheckboxValue: { attribute: false },
    radioValue: { attribute: false },
    defaultRadioValue: { attribute: false },
    open: { converter: BOOLEAN_CONVERTER },
    defaultOpen: { converter: BOOLEAN_CONVERTER, attribute: 'default-open' },
    placement: { converter: STRING_CONVERTER },
    offset: { converter: NUMBER_CONVERTER },
    loop: { converter: BOOLEAN_CONVERTER },
    typeahead: { converter: BOOLEAN_CONVERTER },
    lazyMount: { converter: BOOLEAN_CONVERTER, attribute: 'lazy-mount' },
    unmountOnExit: { converter: BOOLEAN_CONVERTER, attribute: 'unmount-on-exit' },
    translations: { attribute: false },
    direction: { converter: STRING_CONVERTER, attribute: 'dir' },
    longPressDelay: { converter: NUMBER_CONVERTER, attribute: 'long-press-delay' },
    disabled: { converter: BOOLEAN_CONVERTER },
    tone: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
  }

  declare collection?: ContextMenuNode[]
  declare checkboxValue?: string[]
  declare defaultCheckboxValue?: string[]
  declare radioValue?: ContextMenuRadioValue
  declare defaultRadioValue?: ContextMenuRadioValue
  declare open?: boolean
  declare defaultOpen?: boolean
  declare placement?: Placement
  declare offset?: number
  declare loop?: boolean
  declare typeahead?: boolean
  declare lazyMount?: boolean
  declare unmountOnExit?: boolean
  /** 读屏文案（菜单名称）；对象无法表达为属性，只作为 property 暴露。 */
  declare translations?: ContextMenuSchema['props']['translations']
  declare direction?: Direction
  declare longPressDelay?: number
  declare disabled?: boolean
  declare tone?: Tone
  declare size?: Size

  /** 当前勾选的条目 value 集合；机器未启动时为空数组。 */
  get currentCheckboxValue(): string[] {
    return this.ctrl.service ? [...connectContextMenu(this.ctrl.service, wcNormalize).checkboxValue] : []
  }

  /** 当前各单选分组选中的 value；机器未启动时为空对象。 */
  get currentRadioValue(): ContextMenuRadioValue {
    return this.ctrl.service ? { ...connectContextMenu(this.ctrl.service, wcNormalize).radioValue } : {}
  }

  /** 命令式写入勾选集合；机器未启动时忽略。 */
  setCheckboxValue(next: string[]): void {
    // 机器还没启动：忽略
    if (this.ctrl.service)
      connectContextMenu(this.ctrl.service, wcNormalize).setCheckboxValue(next)
  }

  /** 命令式写入各单选分组的选中值；机器未启动时忽略。 */
  setRadioValue(next: ContextMenuRadioValue): void {
    // 机器还没启动：忽略
    if (this.ctrl.service)
      connectContextMenu(this.ctrl.service, wcNormalize).setRadioValue(next)
  }

  private readonly idGen: IdGenerator = createCounterIdGenerator()
  private readonly menuScope = createScope(this, this.idGen)
  private readonly positionEngine: PositionEnginePort = createDeferredPositionEngine()
  /** 子菜单 trigger 的 WC 属性铺设桥；逻辑树由 headless 节点维护。 */
  private readonly submenuBridges = new Map<HTMLElement, MenuSubmenuChild>()

  private readonly menuTree = createMenuTreeNode({
    getPositioner: () => this.getPart('positioner'),
    isOpen: () => this.ctrl.service.state.get() === 'open',
    close: () => this.ctrl.service.send({ type: 'CLOSE' }),
    isRoot: () => true,
    onRootSelect: details => this.notifyItemSelect(details),
  })

  private readonly submenuOwner: MenuSubmenuOwner = {
    tree: this.menuTree,
    registerSubmenu: child => this.registerSubmenu(child),
    submenuTriggerLost: (lost, next) => {
      const { service } = this.ctrl
      reportSubmenuTriggerLost(service, { content: service.refs.get('getContentEl')(), anchor: service.context.get('focusedValue') }, lost, next)
    },
  }

  private readonly portal = this.createAnchoredPortalController({
    name: 'ContextMenu',
    config: () => this.overlay.currentConfig,
    source: () => this.getPart('trigger'),
    root: () => this.getPart('positioner'),
    onShellReady: (shell) => {
      setMenuSubmenuOwner(shell, this.submenuOwner)
      return () => setMenuSubmenuOwner(shell, null)
    },
    onChange: () => this.requestUpdate(),
  })

  private readonly notifyOpen = (details: ContextMenuOpenChangeDetails): void => {
    emitEvent(this, 'open-change', details)
  }

  private readonly notifyItemSelect = (details: ContextMenuItemSelectDetails): void => {
    emitEvent(this, 'item-select', details)
  }

  private readonly notifyCheckboxValue = (details: ContextMenuCheckboxValueChangeDetails): void => {
    emitEvent(this, 'checkbox-value-change', details)
  }

  private readonly notifyRadioValue = (details: ContextMenuRadioValueChangeDetails): void => {
    emitEvent(this, 'radio-value-change', details)
  }

  /** 把子菜单的触发条目接成父层的一个条目：身份取 value 属性，禁用取子菜单的声明。 */
  private wireSubmenuChild(child: MenuSubmenuChild): void {
    const api = connectContextMenu(this.ctrl.service, wcNormalize)
    this.spreader.spread(child.trigger, api.getItemProps({
      value: child.trigger.getAttribute('value') ?? '',
      disabled: child.getDisabled(),
    }))
  }

  /** 登记一个子菜单：挂进父层菜单树并接好触发条目，返回同步与释放句柄；同一个 trigger 只能登记一次。 */
  private registerSubmenu(child: MenuSubmenuChild): MenuSubmenuRegistration {
    // 重复登记会让两份子层争同一个触发条目：直接报错
    if (this.submenuBridges.has(child.trigger))
      throw new Error('[xh] 同一 ContextMenu 的同一子菜单 trigger 只能登记一次')
    const releaseTree = this.menuTree.registerChild(child.tree)
    this.submenuBridges.set(child.trigger, child)
    // 接线失败要回滚已做的登记，免得留下半登记状态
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
    // 句柄失效（已释放或被别的登记取代）后再用属于误用：报错
    const assertCurrent = (): void => {
      // 已释放，或这个 trigger 现在登记的已经不是它
      if (!active || this.submenuBridges.get(child.trigger) !== child)
        throw new Error('[xh] ContextMenu 子菜单逻辑所有权已经释放')
    }
    return {
      sync: () => {
        assertCurrent()
        this.wireSubmenuChild(child)
      },
      // 释放登记：撤出菜单树、清掉触发条目的属性并请求刷新
      dispose: () => {
        // 已释放过：重复释放无害，直接返回
        if (!active)
          return
        active = false
        releaseTree()
        // 这个 trigger 已被别的子菜单取代：不动别人的登记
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
    scope: this.menuScope,
    idGenerator: this.idGen,
    layer: () => ({
      kind: 'popover',
      node: () => this.getPart('content'),
      // 触发区记为本层分支：展开着再右键要能就地换坐标，先被判成层外交互关一次就白闪了。
      // 代价是"左键点在触发区内也该关"落不到消解层头上，那条由 connect 在 pointerdown 上自己收口。
      // 浮层壳一并记上：条目列表之外还浮着自绘滚动条，按住它拖动不该把菜单消解掉
      branches: () => [this.getPart('trigger'), this.getPart('positioner')].filter(Boolean) as Element[],
      isModal: () => false,
    }),
  })

  private readonly ctrl = new MachineController<ContextMenuSchema>(
    this,
    contextMenuMachine,
    () => this.machineProps(),
    { scope: this.menuScope, onBuilt: svc => this.injectRefs(svc) },
  )

  /** 条目列表的自绘条：与 content 同级挂在已经 fixed 的 positioner 上 */
  private readonly bars = new OverlayScrollbarsController(this, {
    present: () => this.overlay.visible,
    shell: () => this.getPart('positioner'),
    scrollable: () => this.getPart('content'),
    // 浮层里的条子走 4px 档
    props: () => ({ size: 'sm' }),
  })

  /** 条目的禁用声明：connect 每帧把 aria-disabled 写回条目，回读时跳过这些写回值，只认作者写的；没写为 undefined。 */
  private readonly declaredDisabled = createDisabledDeclarations()

  /** content 里 `<template>` 写的条目按 headless 的挂卸判定克隆进来或撤走；没写模板的作者节点照旧常驻 */
  private readonly lazyContent = new LazyContent({ stash: false })

  /** 生成结构时 content 里铺不铺条目。 */
  private contentMounted(): boolean {
    const api = connectContextMenu(this.ctrl.service, wcNormalize)
    return api.isContentMounted(api.open || this.overlay.visible)
  }

  /** 条目的禁用：给了 collection 时作者没写为 undefined，交给数据定夺。 */
  private itemDisabled(el: HTMLElement): boolean | undefined {
    const declared = this.declaredDisabled.read(el)
    return this.collection ? declared : declared ?? false
  }

  /** 把元素属性与回调汇成机器 props；defaultOpen 缺省为 false。 */
  private machineProps(): Partial<ContextMenuSchema['props']> {
    return {
      collection: this.collection,
      checkboxValue: this.checkboxValue,
      defaultCheckboxValue: this.defaultCheckboxValue,
      radioValue: this.radioValue,
      defaultRadioValue: this.defaultRadioValue,
      open: this.open,
      defaultOpen: this.defaultOpen ?? false,
      placement: this.placement,
      offset: this.offset,
      loop: this.loop,
      typeahead: this.typeahead,
      lazyMount: this.lazyMount,
      unmountOnExit: this.unmountOnExit,
      translations: this.translations,
      dir: this.direction,
      longPressDelay: this.longPressDelay,
      disabled: this.disabled,
      tone: this.tone,
      size: this.size,
      onOpenChange: this.notifyOpen,
      onItemSelect: this.notifyItemSelect,
      onCheckboxValueChange: this.notifyCheckboxValue,
      onRadioValueChange: this.notifyRadioValue,
    }
  }

  /** 浮层被搬到 portal 落点后，那里的节点也要算作本元素的部件。 */
  protected override externalPartRoots(): readonly HTMLElement[] {
    return this.portal.roots
  }

  // onBuilt 在 ctrl 构造期就跑（此刻 this.ctrl 尚未赋值），故 service 由参数传入。
  private injectRefs(svc: Service<ContextMenuSchema>): void {
    this.overlay.inject(svc.refs, (this.open ?? this.defaultOpen) ?? false)
    svc.refs.set('position', this.positionEngine)
    svc.refs.set('getFloatingEl', () => this.getPart('positioner'))
    // 触发区兼作两用：收起时焦点归还它，没有光标坐标时它的起始角就是锚点
    svc.refs.set('getTriggerEl', () => this.getPart('trigger'))
    svc.refs.set('getContentEl', () => this.getPart('content'))
  }

  /**
   * 角色节点提前发现一次：default-open 时状态机在 hostConnected 当场进入展开态，
   * 进入时的 entry 同步查询 content 中的条目选择焦点锚点：而常规发现要等首次 updated，
   * 此时 partMap 仍为空，锚点会留空，于是没有条目认领 tabindex=0，键盘无法进入菜单。
   * 定位由 flush 推迟（届时 partMap 已就位），这里只为锚点补上时机。
   */
  override connectedCallback(): void {
    setMenuSubmenuOwner(this, this.submenuOwner)
    this.refreshParts()
    super.connectedCallback()
  }

  /**
   * 承载焦点的条目被移出 DOM 时浏览器不派发 focusout，锚点会停在一个已消失的值上：
   * 没有条目认领 tabindex=0、方向键也失去起点。这里替 DOM 把焦点离场如实上报，
   * 状态机就地按当前活动条目重新选择锚点。
   */
  protected override onPartsReleased(nodes: readonly HTMLElement[]): void {
    const { context, getStatus, send } = this.ctrl.service
    // 宿主断开时机器已停机，此刻无焦点可言（送事件还会在 dev 下抛）
    if (getStatus() !== 'Started')
      return
    const focusedValue = context.get('focusedValue')
    // 当前没有焦点条目：无需上报
    if (focusedValue == null)
      return
    // data-value 只写在 item 上，分隔线与条目内的文本离场不会误判
    if (nodes.some(el => el.getAttribute(ITEM_VALUE_ATTR) === focusedValue))
      send({ type: 'ITEM.LOST' })
  }

  /** 把 connect 的属性打到各部件上，并同步展开 / 收起的可见性；每次更新都重新跑一遍。 */
  protected wire(): void {
    const api = connectContextMenu(this.ctrl.service, wcNormalize)

    this.put('root', api.getRootProps())
    this.put('trigger', api.getTriggerProps())
    // positioner 的 style 是对象（position/insetInlineStart/insetBlockStart），
    // spreader 见对象 style 会逐条写内联样式，直接 spread 即可。
    this.put('positioner', api.getPositionerProps())
    this.put('content', withoutHidden(api.getContentProps()))
    this.put('arrow', api.getArrowProps())

    // 分组：标了 kind="radio" 或 collection 里有单选条目属于它的，按单选组打属性
    for (const el of this.getParts('group')) {
      const group = { value: el.getAttribute('value') ?? '' }
      const isRadio = el.getAttribute('kind') === 'radio'
        || api.collection.some(node => node.kind === 'radio' && node.group === group.value)
      this.spreader.spread(el, (isRadio ? api.getRadioGroupProps(group) : api.getGroupProps(group)))
      // 分组内的标题部件跟着同一份分组声明
      for (const label of this.partsIn(el, 'group-label'))
        this.spreader.spread(label, api.getGroupLabelProps(group))
    }

    // 条目是多实例 part，逐个打：身份取作者写的 value，禁用取作者在条目上的声明
    // （集合条目一律 aria-disabled，原生 disabled 不可聚焦、也不派 click）。
    // 打上去的 data-scope/data-part/data-value 正是方向键与连打检索在事件那一刻查 DOM 的依据，
    // 所以 wire 必须先于事件跑过——updated() 已保证。
    for (const el of this.getParts('item')) {
      const value = el.getAttribute('value') ?? ''
      const meta = api.collection.find(node => node.value === value)
      const kind = (meta?.kind ?? el.getAttribute('kind') ?? 'item') as ContextMenuAnyItemProps['kind']
      const closeAttr = el.getAttribute('close-on-select')
      const closeOnSelect = meta?.closeOnSelect ?? (closeAttr == null ? undefined : closeAttr !== 'false')
      const disabled = this.itemDisabled(el)
      const item: ContextMenuAnyItemProps = kind === 'radio'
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
      // 条目内的文本与标记位跟着同一份声明走，样式层各处状态一致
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
    // 子菜单的触发条目也要随每次 wire 重新接线
    for (const child of this.submenuBridges.values())
      this.wireSubmenuChild(child)

    // 分隔线也是多实例 part，但不带身份、不入导航，属性对每个都一样
    for (const el of this.getParts('separator'))
      this.spreader.spread(el, api.getSeparatorProps())

    // Light DOM content 常驻，WC 自管可见性：作者层给 content 设了 display（本仓样式是 flex）
    // 就会盖过 UA 的 [hidden]{display:none}，只有内联 style.display 压得住。
    // 展开时还回作者原本写的内联值，不把他自己的 style="display:grid" 抹掉。
    const content = this.getPart('content')
    // 退场动画播完之前先别收：presence 读 content 的 animationName 决定要不要多留一会儿。
    // 必须排在 this.put('content') 之后——data-state 得先落进 DOM，探测器才读得到退场那支动画
    const visible = this.overlay.sync(api.open, content)
    this.setPartHidden(content, !visible, { attribute: true })
    // 手写在 content 里 <template> 中的条目按 headless 的判定克隆或撤走；新挂上的部件由部件观察器补一轮 wire 接上属性
    this.lazyContent.sync(content, api.isContentMounted(visible))

    this.bars.wire()
    this.portal.sync(visible)
  }

  /** 断开连接：释放 portal 与浮层状态，保证 content 不带着残留的展开态留在页面上。 */
  override disconnectedCallback(): void {
    setMenuSubmenuOwner(this, null)
    this.portal.dispose()
    super.disconnectedCallback()
    // 退场没播完就离场：立刻结清并收起，否则作者的节点会带着已被撤掉的 data-state 留在页面上
    this.overlay.dispose()
    // 逻辑上已经收起：把 content 也藏起来
    if (this.ctrl.service.state.get() !== 'open')
      this.setPartHidden(this.getPart('content'), true, { attribute: true })
    // 层由展开态的效应自己入栈出栈，断开时机器停机会一并撤掉，这里无需再管
  }
}
