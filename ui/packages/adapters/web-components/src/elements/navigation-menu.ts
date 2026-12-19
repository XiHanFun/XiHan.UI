/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, IdGenerator, Orientation, Service, Size, Tone } from '@xihan-ui/core'
import type { ExitGate } from '@xihan-ui/core/presence'
import type { NavigationMenuNode, NavigationMenuSchema, NavigationMenuTranslations, NavigationMenuValueChangeDetails } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import { createCounterIdGenerator, createScope } from '@xihan-ui/core'
import { createExitGate } from '@xihan-ui/core/presence'
import { connectNavigationMenu, navigationMenuAnatomy, navigationMenuMachine, navigationMenuMeta, navigationMenuStructure } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { BOOLEAN_CONVERTER, NUMBER_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { createDisabledDeclarations } from '../dom/declared-disabled'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'
import { MachineController } from '../runtime/machine-controller'
import { OverlayController } from '../runtime/overlay-controller'
import { withoutHidden } from '../runtime/overlay-exit'

/**
 * 作者写在角色节点上的布尔声明，三态读法：属性缺席 = false，="false" = false，其余 = true。
 */
function authorFlag(el: HTMLElement, name: string): boolean {
  const raw = el.getAttribute(name)
  return raw != null && raw !== 'false'
}

/**
 * `<xh-navigation-menu>`：Light-DOM 行为宿主：作者写
 * root / list / item / trigger / content / branch-trigger / branch-content / link / indicator / viewport 角色节点，
 * 元素运行 navigation-menu 状态机并把 connect 产出接上。
 *
 * 与 `<xh-menu>` 的差别：这里的条目是链接不是命令，因此不做 roving tabindex：
 * 每个 trigger 都保留在 Tab 序列中，面板紧跟在 trigger 之后，Tab 才能进入。
 *
 * 标签由作者编写，且必须正确：root 是 `<nav>`（地标语义只能由标签提供），list 是 `<ul>`，
 * item 与 indicator 都是 `<li>`（`<ul>` 中只能放置 `<li>`），trigger 与 branch-trigger 是 `<button>`，
 * link 是 `<a>`。面板（content）写在同一个 item 中、紧跟 trigger 之后；面板里的一枝子级
 * （branch-content）同样紧跟自己的 branch-trigger 之后。
 *
 * 不写部件（或只写 root）时元素按标准结构生成：`<nav>` 里一个列表，按 collection 一项一个 li，带 href 的入口是
 * 直达链接，其余是入口按钮加面板，面板按 children 铺链接与子级；列表末尾是指示条。某个入口的整块面板内容可用
 * 宿主直接子节点 `slot="panel:<值>"` 给出。
 *
 * @customElement xh-navigation-menu
 * @attr {string} value - 受控展开项；未提供该属性即非受控
 * @attr {string} default-value - 非受控的初始展开项
 * @attr {'horizontal'|'vertical'} orientation - 方向键轴向，默认 horizontal
 * @attr {boolean} branch-popout - 子级侧向弹出（横向，悬停即开）；缺省原地展开在开关之后（竖向）。两种都可以多级嵌套
 * @attr {number} open-delay - 悬停 / 聚焦到展开的等待毫秒，默认 200
 * @attr {number} close-delay - 指针离开整套导航到收起的等待毫秒，默认 300；期间回到入口或面板里即撤销
 * @attr {number} skip-delay - 收起之后的静默毫秒，默认 300；窗口内再次触及 trigger 直接展开
 * @attr {'ltr'|'rtl'} dir - 文字方向，只影响水平轴上 ArrowLeft / ArrowRight 的前后语义
 * @attr {boolean} loop - 方向键到达末尾回绕，默认开启；写 loop="false" 关闭
 * @attr {boolean} disabled - 整套导航禁用：入口全部为 aria-disabled，面板不再展开
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 语气
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @fires value-change - 展开项变化；detail 为 `{ value: string | null }`
 * @csspart root - nav 地标，承载 aria-label；指针离开 / 焦点离场 / Escape 三条收起出口都在这里
 * @csspart list - ul 容器，同时是指示条定位的参照系
 * @csspart item - li 条目，一项一个
 * @csspart trigger - 展开面板的按钮，须自带 value 属性标识身份；禁用写 aria-disabled="true"
 * @csspart trigger-indicator - 入口中的方向标记，须自带 value 属性与所在 trigger 配对；对读屏隐藏
 * @csspart content - 面板，须自带 value 属性与 trigger 配对；收起时 hidden
 * @csspart branch-trigger - 面板里一枝子级的开关，须自带 value 属性标识身份；禁用写 aria-disabled="true"
 * @csspart branch-indicator - 子级开关里的展开方向标记，须自带 value 属性与所在的开关配对；对读屏隐藏
 * @csspart branch-content - 一枝子级的容器，须自带 value 属性与开关配对，紧跟在开关之后；里面可以再写一枝。原地展开时收着即 hidden，侧向弹出时是贴着开关落位的浮面
 * @csspart link - 面板中的链接；指向当前页面的条目写 current 属性，得到 aria-current="page"
 * @csspart indicator - 指示条，须写为 `<li>` 并位于 list 中；对读屏隐藏，位置由状态机测量后写为内联样式
 * @csspart viewport - 可选的共享面板外壳，放在 root 中；全部收起时 hidden
 */
export class XhNavigationMenuElement extends XhElement {
  /** 逐个 content 一份退场闸门：一个菜单一份，它们各开各的。 */
  private readonly exits = new Map<HTMLElement, { value: string, gate: ExitGate }>()
  /**
   * 条目的禁用声明：connect 写回的 aria-disabled 不算作者的声明。整套禁用时每个入口都被写成 true，
   * 直接回读的话解禁后入口就再也解不开。
   */
  private readonly declaredDisabled = createDisabledDeclarations()

  static override partContract = { anatomy: navigationMenuAnatomy, meta: navigationMenuMeta }

  static override structure: ElementStructure<XhNavigationMenuElement> = {
    rootTag: 'nav',
    build: host => host.ctrl.service
      ? navigationMenuStructure(connectNavigationMenu(host.ctrl.service, wcNormalize), { slotted: (name, key) => host.slotted(name, key) })
      : undefined,
  }

  // dir 只占属性名、字段改叫 direction：HTMLElement 原生 dir 是 string 访问器，
  // 同名响应式字段会与基类类型打架。属性仍进 observedAttributes，改 dir 照样触发重算。
  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    // 数组只走 property，属性表达不了；给了它入口的文本与禁用即以数据为准
    collection: { attribute: false },
    value: { converter: STRING_CONVERTER },
    defaultValue: { converter: STRING_CONVERTER, attribute: 'default-value' },
    orientation: { converter: STRING_CONVERTER },
    branchPopout: { converter: BOOLEAN_CONVERTER, attribute: 'branch-popout' },
    openDelay: { converter: NUMBER_CONVERTER, attribute: 'open-delay' },
    closeDelay: { converter: NUMBER_CONVERTER, attribute: 'close-delay' },
    skipDelay: { converter: NUMBER_CONVERTER, attribute: 'skip-delay' },
    direction: { converter: STRING_CONVERTER, attribute: 'dir' },
    loop: { converter: BOOLEAN_CONVERTER },
    disabled: { converter: BOOLEAN_CONVERTER },
    tone: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    // 文案是对象，走不了属性；只作为 property 暴露，与 Vue 侧的 translations prop 对齐
    translations: { attribute: false },
  }

  declare collection?: NavigationMenuNode[]
  declare value?: string
  declare defaultValue?: string
  declare orientation?: Orientation
  declare branchPopout?: boolean
  declare openDelay?: number
  declare closeDelay?: number
  declare skipDelay?: number
  declare direction?: Direction
  declare loop?: boolean
  declare disabled?: boolean
  declare tone?: Tone
  declare size?: Size
  declare translations?: Partial<NavigationMenuTranslations>

  private readonly idGen: IdGenerator = createCounterIdGenerator()

  /** 链接身份：按压通道按它记按住的那一条。作者节点没有 value 这一说，升级后按节点分配一次、随节点存活。 */
  private readonly linkValues = new WeakMap<HTMLElement, string>()
  private linkSeq = 0

  /** 取链接节点的身份：第一次见到时分配 link-N，之后同一节点始终返回同一个。 */
  private linkValueOf(el: HTMLElement): string {
    let value = this.linkValues.get(el)
    // 这个节点还没分配过身份
    if (value === undefined) {
      value = `link-${++this.linkSeq}`
      this.linkValues.set(el, value)
    }
    return value
  }

  // trigger 与 content 要按 value 逐对互指（aria-controls / aria-labelledby），
  // 那些 id 由 scope 派生，因此这里必须自己建一个
  private readonly menuScope = createScope(null, this.idGen)

  private readonly notify = (details: NavigationMenuValueChangeDetails): void => {
    emitEvent(this, 'value-change', details)
  }

  /** 配置、消隐层与退场闸门：收起从跟着 open 走改成跟着 presence 走，退场动画播完才真收。 */
  private readonly overlay = new OverlayController(this, {
    scope: this.menuScope,
    idGenerator: this.idGen,
    layer: () => ({
      // 导航只参与 Escape 仲裁与栈顶判定：面板就在文档流里，不陷焦点、不锁滚动、没有遮罩
      kind: 'inline',
      // 整个 nav 都算层内：trigger 与面板都住在里面
      node: () => this.getPart('root'),
      branches: () => [],
      isModal: () => false,
    }),
  })

  private readonly ctrl = new MachineController<NavigationMenuSchema>(
    this,
    navigationMenuMachine,
    () => this.machineProps(),
    { scope: this.menuScope, onBuilt: svc => this.injectRefs(svc) },
  )

  /** 汇总当前的元素属性，作为机器的 props 来源；每次属性变化都会重新取。 */
  private machineProps(): Partial<NavigationMenuSchema['props']> {
    return {
      collection: this.collection,
      value: this.value,
      defaultValue: this.defaultValue,
      orientation: this.orientation,
      branchPopout: this.branchPopout,
      openDelay: this.openDelay,
      closeDelay: this.closeDelay,
      skipDelay: this.skipDelay,
      dir: this.direction,
      // 布尔属性缺席即 undefined，把缺省交回 connect（回绕默认开）
      loop: this.loop,
      disabled: this.disabled,
      tone: this.tone,
      size: this.size,
      translations: this.translations,
      onValueChange: this.notify,
    }
  }

  // onBuilt 在 ctrl 构造期就跑（此刻 this.ctrl 尚未赋值），故 service 由参数传入。
  // 惰性 getter：量测推迟到 DOM 就位之后才调它。
  private injectRefs(svc: Service<NavigationMenuSchema>): void {
    svc.refs.set('getListEl', () => this.getPart('list'))
    // 侧向弹出的子级经定位引擎贴着开关落位
    svc.refs.set('position', createDeferredPositionEngine())
    this.overlay.injectLayer(svc.refs)
  }

  /** Presence 的身份与生命周期由 Headless 记账；WC 只报告真实 content 的接入与离场。 */
  private setPresence(value: string, presence: ExitGate['presence'], connected: boolean): void {
    // 根机器没在运行：不报
    if (this.ctrl.service.getStatus() !== 'Started')
      return
    this.ctrl.service.send({
      type: 'PRESENCE.SET',
      value,
      presence,
      connected,
    })
  }

  /** 释放一个面板的退场闸门：先报离场、销毁闸门并直接收起，再从登记表里摘掉。 */
  private releaseExit(el: HTMLElement, entry: { value: string, gate: ExitGate }): void {
    this.setPresence(entry.value, entry.gate.presence, false)
    entry.gate.dispose()
    this.setPartHidden(el, true)
    this.exits.delete(el)
  }

  /** 部件节点被摘掉时：已建退场闸门的面板立刻结清，不再等动画。 */
  protected override onPartsReleased(nodes: readonly HTMLElement[]): void {
    // 只有 content 面板有闸门，其余节点没有登记
    for (const el of nodes) {
      const entry = this.exits.get(el)
      if (entry)
        this.releaseExit(el, entry)
    }
  }

  /**
   * 读条目的禁用声明，顺手把作者写的原生 disabled 摘掉。
   *
   * 集合条目的禁用一律由 aria-disabled 表达：原生禁用的按钮不可聚焦、也收不到 click，
   * 「禁用项仍是方向键起点、仍挡得住点击」这两条在原生 disabled 下根本无从成立
   * （连点击都到不了处理器，挡住的是浏览器不是组件）。
   * 摘掉之后禁用态由 connect 产出的 aria-disabled 承接；写完要 commitItem，下一轮才认得出哪些是自己写的。
   */
  private itemDisabled(el: HTMLElement): boolean {
    const disabled = this.declaredDisabled.read(el) ?? false
    // 作者写了原生 disabled：摘掉，禁用态改由 aria-disabled 承接
    if (el.hasAttribute('disabled'))
      el.removeAttribute('disabled')
    return disabled
  }

  /** 把 connect 的产出写上条目，并记下这一帧写回的禁用。 */
  private spreadItem(el: HTMLElement, props: Record<string, unknown>): void {
    this.spreader.spread(el, props)
    this.declaredDisabled.commit(el)
  }

  /** 把 connect 的属性写到各角色节点上；每次属性或机器状态变化后都会重跑。 */
  protected wire(): void {
    const api = connectNavigationMenu(this.ctrl.service, wcNormalize)

    this.put('root', api.getRootProps())
    this.put('list', api.getListProps())

    // 列表项可有多个：逐个打属性
    for (const el of this.getParts('item'))
      this.spreader.spread(el, api.getItemProps())

    // 条目是多实例 part，逐个打：身份取作者写的 value，禁用经 itemDisabled 归一到 aria-disabled。
    // 打上去的 data-scope/data-part/data-value 正是方向键在事件那一刻查 DOM 的依据，
    // 所以 wire 必须先于事件跑过——updated() 已保证。
    for (const el of this.getParts('trigger')) {
      const props = api.getTriggerProps({
        value: el.getAttribute('value') ?? '',
        disabled: this.itemDisabled(el),
      })
      this.spreadItem(el, props)
    }

    // 方向标记与所在 trigger 同一份声明，身份取节点自报的 value
    for (const el of this.getParts('trigger-indicator')) {
      this.spreadItem(el, api.getTriggerIndicatorProps({
        value: el.getAttribute('value') ?? '',
        disabled: this.itemDisabled(el),
      }))
    }

    // 面板常挂，未展开的由 connect 输出 hidden；styles 给 content 设了 display，
    // 那条声明会盖过 UA 的 [hidden]{display:none}，得用内联 style.display 压住。
    // 判据直接取 connect 这一帧的产出，不另起一套：两边各判一次迟早会说岔。
    for (const el of this.getParts('content')) {
      const value = el.getAttribute('value') ?? ''
      const props = api.getContentProps({ value })
      this.spreader.spread(el, withoutHidden(props))
      // 退场动画播完之前先别收。一个菜单一份闸门：它们各开各的、动画各跑各的，
      // 一份闸门管不过来。必须排在 spread 之后——data-state 得先落进 DOM，探测器才读得到
      const open = api.isOpen(value)
      let entry = this.exits.get(el)
      if (!entry) {
        // 这个面板第一次见：建退场闸门，并向机器登记接入
        const gate = createExitGate({
          open,
          onExitComplete: () => this.requestUpdate(),
        })
        entry = { value, gate }
        this.exits.set(el, entry)
        this.setPresence(value, gate.presence, true)
      }
      else if (entry.value !== value) {
        // 同一节点换了 value：旧 value 报离场，新 value 报接入
        this.setPresence(entry.value, entry.gate.presence, false)
        entry.value = value
        this.setPresence(value, entry.gate.presence, true)
      }
      entry.gate.track(el)
      entry.gate.update(open)
      this.setPartHidden(el, !entry.gate.visible, { attribute: true })
    }

    // 面板里的子级：开关与方向标记的身份取节点自报的 value，开关的禁用经 itemDisabled 归一到 aria-disabled
    for (const el of this.getParts('branch-trigger')) {
      this.spreadItem(el, api.getBranchTriggerProps({
        value: el.getAttribute('value') ?? '',
        disabled: this.itemDisabled(el),
      }))
    }
    for (const el of this.getParts('branch-indicator'))
      this.spreader.spread(el, api.getBranchIndicatorProps({ value: el.getAttribute('value') ?? '' }))
    // 子级容器收着时 hidden；皮肤给它设了 display，同 content 一样用内联 display 压住
    for (const el of this.getParts('branch-content')) {
      const props = api.getBranchContentProps({ value: el.getAttribute('value') ?? '' })
      this.spreader.spread(el, props)
      this.setPartHidden(el, props.hidden === true)
    }

    // 链接也是多实例：身份按节点分配，current 取作者写的标记
    for (const el of this.getParts('link'))
      this.spreader.spread(el, api.getLinkProps({ value: this.linkValueOf(el), current: authorFlag(el, 'current') }))

    const indicator = this.getPart('indicator')
    // 作者写了指示条节点才接线；落点没量到时 connect 会带 hidden
    if (indicator) {
      const props = api.getIndicatorProps()
      this.spreader.spread(indicator, props)
      this.setPartHidden(indicator, props.hidden === true)
    }

    const viewport = this.getPart('viewport')
    // 作者写了共享面板外壳才接线；没有展开项时收起
    if (viewport) {
      const props = api.getViewportProps()
      this.spreader.spread(viewport, props)
      this.setPartHidden(viewport, props.hidden === true)
    }
  }

  /** 节点离开文档：未播完的退场立刻结清，再交给基类收尾。 */
  override disconnectedCallback(): void {
    // 退场没播完就离场：立刻结清并收起
    for (const [el, entry] of this.exits)
      this.releaseExit(el, entry)
    super.disconnectedCallback()
  }
}
