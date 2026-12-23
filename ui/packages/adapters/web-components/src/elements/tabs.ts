/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Service, Size, Tone } from '@xihan-ui/core'
import type { TabsActivationMode, TabsNode, TabsSchema, TabsTranslations, TabsValueChangeDetails, TabsVariant } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import { ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { connectTabs, tabsAnatomy, tabsMachine, tabsMeta, tabsOverflowMenuProps, tabsStructure } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { createDisabledDeclarations } from '../dom/declared-disabled'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { MachineController } from '../runtime/machine-controller'
import { OverflowMenuController } from '../runtime/overflow-menu-controller'
import { XhPortalHostElement } from '../runtime/portal-host'
import { XhIconElement } from './icon'

/** 换位事件的 detail：从状态机 props 上的回调取，不在适配器中另抄一份类型。 */
type TabsMoveDetails = Parameters<NonNullable<TabsSchema['props']['onTabMove']>>[0]
type TabsCloseDetails = Parameters<NonNullable<TabsSchema['props']['onTabClose']>>[0]

/** 标签一系的归属容器：标签内的把手向上找最近的那个 trigger。 */
const TRIGGER_SELECTOR = '[data-xh-part="trigger"]'

/**
 * `<xh-tabs>`：Light-DOM 行为宿主，运行 tabs 状态机并把 connect 产出接到 root / list / trigger / content
 * 角色节点上。条目身份取作者写在 trigger / content 上的 value 属性，trigger 的禁用由部件声明。
 *
 * 不写部件时元素按标准结构生成：标签带里每条一个标签（文字取 label，给了 icon 时图标排在文字之前，是一枚 xh-icon），
 * 能关的标签后面紧跟它的关闭钮，addable 时标签带之后是新增钮，再是每条一块面板；
 * 只写 root 时生成在它里面。某一块面板的内容用宿主直接子节点 `slot="panel:<值>"` 接管，
 * 要按 lazy-mount / unmount-on-exit 挂卸时写成 `<template slot="panel:<值>">`。
 *
 * 读屏文案 `translations` 是对象，属性无法表达，只能通过 property 设置（`el.translations = {...}`）。
 *
 * 开启 reorderable 后标签可以拖动换位：整个标签都是拖动源。拖动中被拖的标签原地不动，
 * 只写 data-dragging；落点绘制在参照标签上，data-drop 为 before / after 即插在该标签前后。触屏路径经 tab-drag-trigger 把手。
 * 键盘使用 Alt + 主轴方向键（横向是左右、纵向是上下，横向 rtl 下左右对调），按一次即一次完整提交。
 * 顺序不由元素保管：换位只发出 tab-move，标签序由使用方写回自己的数据源。
 *
 * 标签带放不下时，root 里紧跟 list 之后的 overflow-trigger 露面，弹出的下拉列出可见区外的标签。
 * 下拉的定位层、列表与条目由元素自己建（与工具条的「更多」菜单同一套）：作者只写一颗空的 overflow-trigger，
 * 建出来的节点归 menu 的 scope，不写 data-xh-part。
 *
 * @customElement xh-tabs
 * @attr {string} value - 受控选中值；未提供该属性即非受控
 * @attr {string} default-value - 非受控的初始选中值
 * @attr {'horizontal'|'vertical'} orientation - 方向键轴向，默认 horizontal
 * @attr {'start'|'end'} placement - 标签带落在面板的哪一侧，默认 start；轴向仍由 orientation 定（横排上 / 下，竖排行首侧 / 行尾侧），只换版面、不改 DOM 序
 * @attr {boolean} full-width - 横排的标签按标签带的宽度平分，默认关闭；segmented 本就平分，竖排不受影响
 * @attr {'ltr'|'rtl'} dir - 文字方向，只影响水平轴上 ArrowLeft / ArrowRight 的前后语义，默认 ltr
 * @attr {'automatic'|'manual'} activation-mode - 方向键移动焦点是否同时切换选中，默认 automatic
 * @attr {boolean} loop - 方向键到达末尾回绕，默认开启
 * @attr {'line'|'card'|'segmented'} variant - 形态，默认 line
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 语气
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @attr {boolean} reorderable - 标签可以拖动换位，默认关闭
 * @attr {boolean} closable - 标签可关闭：点 close-trigger，或焦点在标签上按 Delete / Backspace，发 tab-close；默认关闭。这是整组的缺省，collection 的条目可以逐条覆盖
 * @attr {boolean} addable - 标签带之后露出新增钮：点 add-trigger 即发 tab-add，库不建标签、不挪焦点；默认关闭
 * @attr {boolean} lazy-mount - 面板内容等到对应标签第一次被选中才渲染；面板内容须写在面板里的 `<template>` 中，默认关闭
 * @attr {boolean} unmount-on-exit - 标签被选走后卸掉面板内容；面板内容须写在面板里的 `<template>` 中，默认关闭
 * @fires value-change - 选中值变化；detail 为 `{ value: string | null }`
 * @fires tab-move - 标签换位；detail 为 `{ value, from, to, values }`，values 是重排后的整份标签序
 * @fires tab-close - 标签被关闭；detail 为 `{ value, values }`，values 是关闭该标签之后剩余的标签序
 * @fires tab-add - 新增钮被按下；没有 detail，新标签由使用方追加进自己的数据源
 * @csspart root - 组件根容器（承载 data-orientation）
 * @csspart list - role=tablist 容器（方向键与 Tab 序列在此收口）
 * @csspart live-region - 视觉隐藏的播报区，拖动过程的读屏文案写在这里；写在 root 中、与 list 部件平级（root 自身不带角色，无法进入 role=tablist 的子节点集合）
 * @csspart indicator - 选中标签下的滑条，须位于 list 中；对读屏隐藏，位置由状态机测量后写为内联样式
 * @csspart separator - 标签之间的细分隔线，对读屏隐藏
 * @csspart prev-trigger - 标签带放不下时的往前翻页钮，须位于 list 中；对读屏隐藏、不占 Tab 位，放得下时 hidden
 * @csspart next-trigger - 标签带放不下时的往后翻页钮，与 prev-trigger 成对
 * @csspart overflow-trigger - 标签带放不下时的「更多」钮，写一个空 `<button>` 放在 root 里、紧跟 list 之后（不放进 list）；弹出的下拉列出可见区外的标签，选中一项即选中并挪进可见区；自占一个 Tab 位，放得下时 hidden
 * @csspart add-trigger - 新增钮，写一个空 `<button>` 放在 root 里、排在 list 之后（不放进 list）；自占一个 Tab 位，点按发 tab-add，addable 关闭时 hidden
 * @csspart trigger - role=tab 的标签按钮，须自带 value 属性标识身份
 * @csspart close-trigger - 标签的关闭钮，紧跟在所属 trigger 之后、与它平级，须自带与它相同的 value 属性；对读屏隐藏、不占 Tab 位，这一条不能关时 hidden
 * @csspart content - role=tabpanel 的面板，须自带 value 属性与 trigger 配对；未选中时 hidden
 * @csspart tab-drag-trigger - 标签拖拽把手，触屏路径的入口（自带 touch-action: none，按下即拖动）；对读屏隐藏且不占 Tab 位，键盘路径由标签带上的 Alt + 方向键承担
 */
export class XhTabsElement extends XhPortalHostElement {
  /** 本实例的 Portal 容器（「更多」下拉浮层的落点）；显式解析失败不回退配置默认。 */
  declare portalContainer?: () => Element | null

  static override partContract = { anatomy: tabsAnatomy, meta: tabsMeta }

  // 标准结构里带图标的标签放一枚 xh-icon
  static override dependencies = { 'xh-icon': XhIconElement }

  static override structure: ElementStructure<XhTabsElement> = {
    build: host => host.ctrl.service
      ? tabsStructure(connectTabs(host.ctrl.service, wcNormalize), {
          closable: host.closable ?? false,
          addable: host.addable ?? false,
          slotted: (name, key) => host.slotted(name, key),
        })
      : undefined,
  }

  // dir 只占属性名、字段改叫 direction，避开 HTMLElement 原生 dir 访问器。
  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    // 数组只走 property，属性表达不了；给了它条目的文本与禁用即以数据为准
    collection: { attribute: false },
    value: { converter: STRING_CONVERTER },
    defaultValue: { converter: STRING_CONVERTER, attribute: 'default-value' },
    orientation: { converter: STRING_CONVERTER },
    placement: { converter: STRING_CONVERTER },
    fullWidth: { converter: BOOLEAN_CONVERTER, attribute: 'full-width' },
    direction: { converter: STRING_CONVERTER, attribute: 'dir' },
    activationMode: { converter: STRING_CONVERTER, attribute: 'activation-mode' },
    loop: { converter: BOOLEAN_CONVERTER },
    variant: { converter: STRING_CONVERTER },
    tone: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    // 缺席即关，没有第二种来路，用 Lit 自带的 Boolean 转换器就够；
    // 三态转换器只留给缺省为真的开关（如 loop），那种开关摘属性会落回默认值、写 "false" 才关得掉
    reorderable: { converter: BOOLEAN_CONVERTER },
    closable: { converter: BOOLEAN_CONVERTER },
    addable: { converter: BOOLEAN_CONVERTER },
    lazyMount: { converter: BOOLEAN_CONVERTER, attribute: 'lazy-mount' },
    unmountOnExit: { converter: BOOLEAN_CONVERTER, attribute: 'unmount-on-exit' },
    // 对象走不了属性，只作为 property 暴露
    translations: { attribute: false },
  }

  declare collection?: TabsNode[]
  declare value?: string
  declare defaultValue?: string
  declare orientation?: Orientation
  declare placement?: TabsSchema['props']['placement']
  declare fullWidth?: boolean
  declare direction?: Direction
  declare activationMode?: TabsActivationMode
  declare loop?: boolean
  declare variant?: TabsVariant
  declare tone?: Tone
  declare size?: Size
  declare reorderable?: boolean
  declare closable?: boolean
  declare addable?: boolean
  declare lazyMount?: boolean
  declare unmountOnExit?: boolean
  declare translations?: Partial<TabsTranslations>

  private readonly notify = (details: TabsValueChangeDetails): void => {
    emitEvent(this, 'value-change', details)
  }

  private readonly notifyTabMove = (details: TabsMoveDetails): void => {
    emitEvent(this, 'tab-move', details)
  }

  private readonly notifyTabClose = (details: TabsCloseDetails): void => {
    emitEvent(this, 'tab-close', details)
  }

  private readonly notifyTabAdd = (): void => {
    emitEvent(this, 'tab-add')
  }

  private readonly ctrl = new MachineController<TabsSchema>(
    this,
    tabsMachine,
    () => this.machineProps(),
    // 指示条量测在机器的 action 里跑，DOM 侧的取值口经 refs 交进去
    { onBuilt: svc => svc.refs.set('getListEl', () => this.getPart('list')) },
  )

  /** 「更多」下拉：菜单机器的 props 从标签页的机器现读，故必须排在 ctrl 之后建。 */
  private readonly overflowMenu = new OverflowMenuController(this, {
    name: 'Tabs overflow menu',
    spreader: this.spreader,
    trigger: () => this.getPart('overflow-trigger'),
    props: () => tabsOverflowMenuProps(this.ctrl.service as Service<TabsSchema>),
    createPortal: options => this.createAnchoredPortalController(options),
  })

  /** 条目的禁用声明：connect 每帧把 aria-disabled 写回条目，回读时跳过这些写回值，只认作者写的；没写为 undefined。 */
  private readonly declaredDisabled = createDisabledDeclarations()

  /** 把元素上的属性收成机器的 props：布尔项缺省落 false，回调接到各个 notify。 */
  private machineProps(): Partial<TabsSchema['props']> {
    return {
      // 直接放在 root 里的钮才算，包在作者自己的盒子里的由那个盒子排版
      trailing: ['overflow-trigger', 'add-trigger'].some(part => this.getParts(part).some(el => el.parentElement === this.getPart('root'))),
      collection: this.collection,
      value: this.value,
      defaultValue: this.defaultValue,
      orientation: this.orientation,
      placement: this.placement,
      fullWidth: this.fullWidth ?? false,
      dir: this.direction,
      activationMode: this.activationMode,
      loop: this.loop,
      variant: this.variant,
      tone: this.tone,
      size: this.size,
      reorderable: this.reorderable ?? false,
      closable: this.closable ?? false,
      addable: this.addable ?? false,
      lazyMount: this.lazyMount ?? false,
      unmountOnExit: this.unmountOnExit ?? false,
      translations: this.translations,
      onValueChange: this.notify,
      onTabMove: this.notifyTabMove,
      onTabClose: this.notifyTabClose,
      onTabAdd: this.notifyTabAdd,
    }
  }

  /** 承载焦点的条目被移出 DOM 时浏览器不派 focusout，这里替 DOM 上报焦点离场。 */
  protected override onPartsReleased(nodes: readonly HTMLElement[]): void {
    const { context, getStatus, send } = this.ctrl.service
    // 机器已停机则跳过
    if (getStatus() !== 'Started')
      return
    const focusedValue = context.get('focusedValue')
    // 当前没有焦点标签：无需上报
    if (focusedValue == null)
      return
    // 只在持有焦点的那个条目离场时上报
    if (nodes.some(el => el.getAttribute(ITEM_VALUE_ATTR) === focusedValue))
      send({ type: 'LIST.BLUR' })
  }

  /**
   * 把手所属的那个 trigger 节点：向上查找本宿主内最近的 trigger，没有包裹层时退回把手自身。
   * 越出本宿主的 trigger 不计：嵌套 xh-tabs 的内层把手不会识别外层的标签。
   */
  private triggerElOf(el: HTMLElement): HTMLElement {
    const owner = el.closest<HTMLElement>(TRIGGER_SELECTOR)
    return owner && owner !== this && this.contains(owner) ? owner : el
  }

  /** 从面板里 <template> 克隆出来、此刻挂在面板上的节点；没挂着就不在表里。 */
  private readonly stamped = new WeakMap<HTMLElement, Node[]>()

  /**
   * 面板内容写在面板里的 <template> 中时，该渲染就把模板克隆进面板（排在模板之后），该卸掉就把克隆出来的节点撤走。
   * 作者直接写在面板里的内容本就在 DOM 上，不经这里：Light DOM 的作者节点不归元素增删。
   */
  private syncTemplateContent(panel: HTMLElement, mounted: boolean): void {
    const template = Array.from(panel.children).find((child): child is HTMLTemplateElement => child instanceof HTMLTemplateElement)
    const current = this.stamped.get(panel)
    // 该渲染且还没克隆过：把模板内容克隆进面板
    if (mounted && !current && template) {
      const nodes = Array.from((template.content.cloneNode(true) as DocumentFragment).childNodes)
      template.after(...nodes)
      this.stamped.set(panel, nodes)
    }
    else if (!mounted && current) {
      // 该卸掉且之前克隆过：撤走克隆出来的节点
      for (const node of current)
        node.parentNode?.removeChild(node)
      this.stamped.delete(panel)
    }
  }

  /** 把机器状态按部件铺到作者写的节点上：根、标签带、指示条、标签、关闭钮、面板、新增钮与「更多」钮。 */
  protected wire(): void {
    const api = connectTabs(this.ctrl.service, wcNormalize)

    this.put('root', api.getRootProps())
    this.put('list', api.getListProps())

    // 播报区收作者写的那个节点：root 自己不带角色，作者把它放在 root 里、与 list 部件平级即可，
    // 不必由元素代建。没写就是不要读屏播报，跳过。
    const live = this.getPart('live-region')
    // 作者写了播报区才处理
    if (live) {
      this.spreader.spread(live, api.getLiveRegionProps())
      // 播报文案由元素写，不经属性铺开：它是文本内容不是属性
      live.textContent = this.ctrl.service.context.get('announcement')
    }

    // 指示条的 style 是对象（主轴的落点与长度），spreader 会逐条写成内联样式
    const indicator = this.getPart('indicator')
    // 作者写了指示条才处理
    if (indicator) {
      const props = api.getIndicatorProps()
      this.spreader.spread(indicator, props)
      // 按本帧产出的 hidden 用内联 display 收起
      this.setPartHidden(indicator, props.hidden === true)
    }

    // 分隔线可以有多条，各自铺同一份属性
    for (const el of this.getParts('separator'))
      this.spreader.spread(el, api.getSeparatorProps())

    // 翻页钮：放得下时 hidden，按本帧产出的 hidden 用内联 display 收起（与 indicator 同一路）
    const prevProps = api.getPrevTriggerProps()
    // 翻页钮可以有多只，各自铺同一份属性
    for (const prev of this.getParts('prev-trigger')) {
      this.spreader.spread(prev, prevProps)
      this.setPartHidden(prev, prevProps.hidden === true)
    }
    const nextProps = api.getNextTriggerProps()
    // 翻页钮可以有多只，各自铺同一份属性
    for (const next of this.getParts('next-trigger')) {
      this.spreader.spread(next, nextProps)
      this.setPartHidden(next, nextProps.hidden === true)
    }

    // 条目是多实例 part，逐个打：身份取作者写的 value，禁用取作者在条目上的声明
    for (const el of this.getParts('trigger')) {
      const props = api.getTriggerProps({
        value: el.getAttribute('value') ?? '',
        disabled: this.collection ? this.declaredDisabled.read(el) : this.declaredDisabled.read(el) ?? false,
      })
      this.spreader.spread(el, props)
      this.declaredDisabled.commit(el)
    }

    // 关闭钮与标签平级，身份取作者写在它身上的 value；禁用与 trigger 同一套来路：给了 collection 以数据为准，
    // 否则读钮自己身上的声明（与 Vue / React 在钮上传 disabled 一致）
    for (const close of this.getParts('close-trigger')) {
      const props = api.getCloseTriggerProps({
        value: close.getAttribute('value') ?? '',
        disabled: this.collection ? this.declaredDisabled.read(close) : this.declaredDisabled.read(close) ?? false,
      })
      this.spreader.spread(close, props)
      this.declaredDisabled.commit(close)
      this.setPartHidden(close, props.hidden === true)
    }

    // 把手长在标签里，身份跟着所在的那个 trigger 走
    for (const el of this.getParts('tab-drag-trigger')) {
      // 禁用与 trigger 走同一条来路：没给 collection 时禁用写在标记上，
      // 只传 value 的话标签禁着而把手仍判可拖
      const trigger = this.triggerElOf(el)
      const props = api.getTabDragTriggerProps({
        value: trigger.getAttribute('value') ?? '',
        disabled: this.collection ? this.declaredDisabled.read(trigger) : this.declaredDisabled.read(trigger) ?? false,
      })
      this.spreader.spread(el, props)
    }

    // 面板常挂，未选中的由 connect 输出的 hidden 收起；写在面板里 <template> 中的内容按 isContentMounted 克隆进来或撤走
    for (const el of this.getParts('content')) {
      const value = el.getAttribute('value') ?? ''
      const props = api.getContentProps({ value })
      this.spreader.spread(el, props)
      this.syncTemplateContent(el, api.isContentMounted(value))
    }

    // 新增钮：root 里、标签带之后的一颗钮，addable 关闭时按本帧产出的 hidden 用内联 display 收起（与关闭钮同一路）
    const add = this.getPart('add-trigger')
    // 作者写了新增钮才处理
    if (add) {
      const props = api.getAddTriggerProps()
      this.spreader.spread(add, props)
      this.setPartHidden(add, props.hidden === true)
    }

    // 「更多」钮与它弹出的下拉：钮是作者写的标签页部件，下拉那一套由共用的控制器自建
    this.overflowMenu.wire(api.getOverflowTriggerProps())
  }

  /** 元素移出文档：先收掉「更多」菜单的浮层，再走基类清理，最后结清未播完的退场。 */
  override disconnectedCallback(): void {
    this.overflowMenu.disposePortal()
    super.disconnectedCallback()
    // 退场没播完就离场：立刻结清并收起；重连时按需重建
    this.overflowMenu.release()
  }
}
